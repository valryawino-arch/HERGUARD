
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/api";

const emptyContact = {
  name: "",
  relationship: "",
  phone: "",
};

function formatDate(dateValue) {
  if (!dateValue) return "Date unavailable";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return dateValue;

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getErrorMessage(error, fallback) {
  const data = error.response?.data;

  if (data) {
    return Object.values(data)
      .flat()
      .filter(Boolean)
      .join(" ");
  }

  return fallback;
}

function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Your browser does not support GPS location."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position),
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          reject(
            new Error(
              "Location permission was denied. Allow location access in your browser to start your journey."
            )
          );
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          reject(
            new Error("Your current location could not be determined.")
          );
        } else {
          reject(
            new Error("GPS took too long. Please try again.")
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  });
}

function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [reports, setReports] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [activeJourney, setActiveJourney] = useState(null);
  const [destination, setDestination] = useState("");
  const [selectedContact, setSelectedContact] = useState("");
  const [journeyError, setJourneyError] = useState("");
  const [journeyLoading, setJourneyLoading] = useState(false);

  const [showContactForm, setShowContactForm] = useState(false);
  const [newContact, setNewContact] = useState(emptyContact);
  const [contactError, setContactError] = useState("");
  const [contactLoading, setContactLoading] = useState(false);

  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  // LOAD DASHBOARD DATA
  useEffect(() => {
    const loadDashboard = async () => {
      const token = localStorage.getItem("access");

      if (!token) {
        navigate("/login");
        return;
      }

      try {
        const results = await Promise.allSettled([
          api.get("profile/"),
          api.get("incidents/"),
          api.get("contacts/"),
          api.get("notifications/"),
          api.get("journeys/"),
        ]);

        const unauthorized = results.some(
          (result) =>
            result.status === "rejected" &&
            result.reason.response?.status === 401
        );

        if (unauthorized) {
          localStorage.removeItem("access");
          localStorage.removeItem("refresh");
          navigate("/login");
          return;
        }

        const [
          profileResult,
          reportsResult,
          contactsResult,
          notificationsResult,
          journeysResult,
        ] = results;

        if (profileResult.status === "fulfilled") {
          setUser(profileResult.value.data);
        } else {
          setPageError(
            "Could not load your profile. Please try logging in again."
          );
        }

        if (reportsResult.status === "fulfilled") {
          setReports(reportsResult.value.data);
        }

        if (contactsResult.status === "fulfilled") {
          setContacts(contactsResult.value.data);
        }

        if (notificationsResult.status === "fulfilled") {
          setNotifications(notificationsResult.value.data);
        }

        if (journeysResult.status === "fulfilled") {
          const journeyList = journeysResult.value.data;

          const currentJourney = journeyList.find(
            (journey) => journey.status === "ACTIVE"
          );

          if (currentJourney) {
            setActiveJourney(currentJourney);
            setDestination(currentJourney.destination);
          }
        }
      } catch (error) {
        setPageError("Unable to load your dashboard.");
      } finally {
        setPageLoading(false);
      }
    };

    loadDashboard();
  }, [navigate]);

  const firstName = user?.full_name?.split(" ")[0] || "there";

  // START A GPS-BASED JOURNEY
  const handleStartJourney = async (e) => {
    e.preventDefault();
    setJourneyError("");

    if (!destination.trim() || !selectedContact) {
      setJourneyError(
        "Please enter your destination and choose a trusted contact."
      );
      return;
    }

    if (activeJourney) {
      setJourneyError("You already have an active journey.");
      return;
    }

    setJourneyLoading(true);

    try {
      const position = await getCurrentPosition();

const latitude = Number(position.coords.latitude.toFixed(6));
const longitude = Number(position.coords.longitude.toFixed(6));

     const response = await api.post("journeys/", {
      trusted_contact: Number(selectedContact),
      start_location: "Current location",
      destination: destination.trim(),
     start_latitude: latitude,
      start_longitude: longitude,
  });

      setActiveJourney(response.data.journey);
    } catch (error) {
      setJourneyError(
        error.message?.includes("GPS") ||
        error.message?.includes("Location") ||
        error.message?.includes("browser")
          ? error.message
          : getErrorMessage(
              error,
              "Could not start your journey. Please try again."
            )
      );
    } finally {
      setJourneyLoading(false);
    }
  };

  // END THE ACTIVE JOURNEY
  const handleEndJourney = async () => {
    if (!activeJourney) return;

    setJourneyError("");
    setJourneyLoading(true);

    try {
      await api.patch(`journeys/${activeJourney.id}/`, {
        status: "COMPLETED",
      });

      setActiveJourney(null);
      setDestination("");
      setSelectedContact("");
    } catch (error) {
      setJourneyError(
        getErrorMessage(
          error,
          "Could not end your journey. Please try again."
        )
      );
    } finally {
      setJourneyLoading(false);
    }
  };


  // MARK A NOTIFICATION AS READ
const handleMarkAsRead = async (notificationId) => {
  try {
    await api.patch(`notifications/${notificationId}/`);

    setNotifications((previous) =>
      previous.map((note) =>
        note.id === notificationId
          ? { ...note, is_read: true }
          : note
      )
    );
  } catch (error) {
    setPageError(
      "Could not mark the notification as read. Please try again."
    );
  }
};

  // HANDLE NEW CONTACT INPUTS
  const handleContactChange = (e) => {
    const { name, value } = e.target;

    setNewContact((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // SAVE A TRUSTED CONTACT
  const handleAddContact = async (e) => {
    e.preventDefault();
    setContactError("");
    setContactLoading(true);

    try {
      const response = await api.post("contacts/", {
        name: newContact.name.trim(),
        relationship: newContact.relationship.trim(),
        phone: newContact.phone.trim(),
      });

      const savedContact = response.data.contact || response.data;

      setContacts((previous) => [
        ...previous,
        savedContact,
      ]);

      setNewContact(emptyContact);
      setShowContactForm(false);
    } catch (error) {
      setContactError(
        getErrorMessage(
          error,
          "Could not save this contact. Please try again."
        )
      );
    } finally {
      setContactLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <main className="dashboard">
        <p>Loading your HERGUARD dashboard...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="dashboard">
        <p>{pageError || "Your account could not be loaded."}</p>
        <Link to="/login">Return to login</Link>
      </main>
    );
  }

  return (
    <main className="dashboard">
      {/* DASHBOARD HEADER */}
      <header className="dashboard-header">
        <div>
          <span className="section-label">YOUR DASHBOARD</span>
          <h1>Karibu, {firstName}.</h1>
          <p>Plan your journey, stay connected and find support.</p>
        </div>
      </header>

      {pageError && (
        <p className="journey-error" role="alert">
          {pageError}
        </p>
      )}

      {/* WALK WITH ME */}
      <section
        className={`journey-card ${activeJourney ? "journey-running" : ""}`}
      >
        <div className="journey-content">
          <span className="journey-label">WALK WITH ME</span>

          <h2>
            {activeJourney
              ? "Your journey is in progress"
              : "Let's make your journey safer."}
          </h2>

          <p>
            {activeJourney
              ? `Your destination is ${activeJourney.destination}. Your starting point was recorded using GPS.`
              : "Enter your destination and choose someone you trust before starting your journey."}
          </p>

          {activeJourney ? (
            <div className="journey-status" aria-live="polite">
              <span className="journey-status-dot"></span>
              Journey active
            </div>
          ) : (
            <form className="journey-form" onSubmit={handleStartJourney}>
              <div className="journey-input">
                <label htmlFor="destination">Where are you going?</label>
                <input
                  id="destination"
                  type="text"
                  placeholder="e.g. Kenyatta University"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  required
                />
              </div>

              <div className="journey-input">
                <label htmlFor="journey-contact">
                  Choose a trusted contact
                </label>

                <select
                  id="journey-contact"
                  value={selectedContact}
                  onChange={(e) => setSelectedContact(e.target.value)}
                  required
                >
                  <option value="">Select a contact</option>

                  {contacts.map((contact) => (
                    <option key={contact.id} value={contact.id}>
                      {contact.name}
                    </option>
                  ))}
                </select>
              </div>

              {contacts.length === 0 && (
                <p className="journey-error">
                  Add a trusted contact before starting your journey.
                </p>
              )}

              {journeyError && (
                <p className="journey-error" role="alert">
                  {journeyError}
                </p>
              )}

              <button
                type="submit"
                className="journey-btn"
                disabled={journeyLoading || contacts.length === 0}
              >
                {journeyLoading
                  ? "Getting your location..."
                  : "Start my journey"}
              </button>
            </form>
          )}

          {activeJourney && (
            <>
              {journeyError && (
                <p className="journey-error" role="alert">
                  {journeyError}
                </p>
              )}

              <button
                type="button"
                className="journey-end-btn"
                onClick={handleEndJourney}
                disabled={journeyLoading}
              >
                {journeyLoading ? "Ending journey..." : "End journey"}
              </button>
            </>
          )}
        </div>

        <div className="journey-decoration" aria-hidden="true">
          <span>✦</span>
          <div className="journey-circle">♡</div>
          <span>✧</span>
        </div>
      </section>

      {/* QUICK ACTIONS */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="section-label">YOUR SHORTCUTS</span>
            <h2>Quick actions</h2>
          </div>
        </div>

        <div className="quick-actions">
          <Link to="/#safety-map" className="quick-card">
            <span className="quick-icon">📍</span>
            <strong>Safety map</strong>
            <span>Explore your area and support points</span>
          </Link>

          <Link to="/#report-incident" className="quick-card">
            <span className="quick-icon">📝</span>
            <strong>Report an incident</strong>
            <span>Share a concern with the community</span>
          </Link>

          <Link to="/#resources" className="quick-card">
            <span className="quick-icon">💜</span>
            <strong>Support points</strong>
            <span>Explore support and assistance</span>
          </Link>

          <a href="#trusted-contacts" className="quick-card">
            <span className="quick-icon">🤝</span>
            <strong>Trusted contacts</strong>
            <span>Manage your trusted people</span>
          </a>
        </div>
      </section>

      {/* REPORTS AND CONTACTS */}
      <div className="dashboard-grid">
        {/* INCIDENT REPORTS */}
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="section-label">YOUR ACTIVITY</span>
              <h2>My incident reports</h2>
            </div>

            <span className="panel-count">{reports.length}</span>
          </div>

          {reports.length > 0 ? (
            <ul className="report-list">
              {reports.map((report) => (
                <li key={report.id}>
                  <div>
                    <strong>{report.category}</strong>
                    <span>
                      {report.location} · {formatDate(report.date)}
                    </span>
                  </div>

                  <span className="status-badge">Submitted</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-note">
              You haven't submitted any reports yet.
            </p>
          )}

          <p className="panel-note">
            Your submitted reports are linked to your account.
          </p>
        </section>

        {/* TRUSTED CONTACTS */}
        <section className="dashboard-panel" id="trusted-contacts">
          <div className="panel-heading">
            <div>
              <span className="section-label">YOUR SUPPORT CIRCLE</span>
              <h2>Trusted contacts</h2>
            </div>

            <span className="panel-count">{contacts.length}</span>
          </div>

          {contacts.length > 0 ? (
            <ul className="contact-list">
              {contacts.map((contact) => (
                <li key={contact.id}>
                  <div className="contact-avatar">
                    {contact.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="contact-info">
                    <strong>{contact.name}</strong>
                    <span>
                      {contact.relationship} · {contact.phone}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-note">
              You haven't added any trusted contacts yet.
            </p>
          )}

          {showContactForm && (
            <form className="contact-form" onSubmit={handleAddContact}>
              <div className="auth-field">
                <label htmlFor="contact-name">Contact name</label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  value={newContact.name}
                  onChange={handleContactChange}
                  placeholder="Enter their name"
                  minLength={2}
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="contact-relationship">Relationship</label>
                <input
                  id="contact-relationship"
                  name="relationship"
                  type="text"
                  value={newContact.relationship}
                  onChange={handleContactChange}
                  placeholder="e.g. Friend, Family"
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="contact-phone">Phone number</label>
                <input
                  id="contact-phone"
                  name="phone"
                  type="tel"
                  value={newContact.phone}
                  onChange={handleContactChange}
                  placeholder="e.g. 0712345678"
                  pattern="^(?:\\+254|254|0)?[17][0-9]{8}$"
                  title="Enter a valid Kenyan mobile number."
                  required
                />
              </div>

              {contactError && (
                <p className="journey-error" role="alert">
                  {contactError}
                </p>
              )}

              <button
                type="submit"
                className="panel-btn"
                disabled={contactLoading}
              >
                {contactLoading ? "Saving..." : "Save contact"}
              </button>

              <button
                type="button"
                className="cancel-contact-btn"
                onClick={() => {
                  setShowContactForm(false);
                  setNewContact(emptyContact);
                  setContactError("");
                }}
              >
                Cancel
              </button>
            </form>
          )}

          {!showContactForm && (
            <button
              type="button"
              className="panel-btn"
              onClick={() => setShowContactForm(true)}
            >
              + Add a contact
            </button>
          )}

          <p className="panel-note">
            Your trusted contacts are saved to your account.
          </p>
        </section>

    {/* NOTIFICATIONS */}
<section className="dashboard-panel">
  <div className="panel-heading">
    <div>
      <span className="section-label">STAY INFORMED</span>
      <h2>Notifications</h2>
    </div>

    <span className="panel-count">
      {notifications.filter((note) => !note.is_read).length}
    </span>
  </div>

  {notifications.length > 0 ? (
    <ul className="notification-list">
      {notifications.map((note) => (
        <li key={note.id}>
          <span
            className="notification-dot"
            style={{
              opacity: note.is_read ? 0.35 : 1,
            }}
          ></span>

          <div className="notification-content">
            <strong>{note.title}</strong>
            <p>{note.message}</p>

            {!note.is_read && (
              <button
                type="button"
                className="notification-read-btn"
                onClick={() => handleMarkAsRead(note.id)}
              >
                Mark as read
              </button>
            )}

            {note.is_read && (
              <span className="notification-read-label">
                Read
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  ) : (
    <p className="panel-note">
      You have no notifications yet.
    </p>
  )}
</section>

        {/* ACCOUNT DETAILS */}
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="section-label">YOUR INFORMATION</span>
              <h2>Account details</h2>
            </div>

            <span className="account-avatar">
              {firstName.charAt(0).toUpperCase()}
            </span>
          </div>

          <dl className="account-details">
            <div>
              <dt>Name</dt>
              <dd>{user.full_name}</dd>
            </div>

            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>

            <div>
              <dt>Phone</dt>
              <dd>{user.phone}</dd>
            </div>

            <div>
              <dt>County</dt>
              <dd>{user.county}</dd>
            </div>
          </dl>

          <p className="panel-note">
            These details are retrieved from your HERGUARD account.
          </p>
        </section>
      </div>

      {/* DASHBOARD FOOTER */}
      <footer className="dashboard-footer">
        <p>HERGUARD · Your journey matters. Your safety matters.</p>
        <Link to="/">Back to home ↑</Link>
      </footer>
    </main>
  );
}

export default Dashboard;
