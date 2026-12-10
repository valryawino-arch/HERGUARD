
import { useState } from "react";
import "../styles/EmergencySOS.css";
import api from "../api/api";

function EmergencySOS() {
  const [active, setActive] = useState(false);
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [contact, setContact] = useState("");
  const [error, setError] = useState("");
  const [alertSaved, setAlertSaved] = useState(false);
  const [alertId, setAlertId] = useState(null);

  const getLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported."));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        () => reject(new Error("Location permission denied or unavailable.")),
        { enableHighAccuracy: true, timeout: 15000 }
      );
    });
  };

  const activateSOS = async () => {
    setActive(true);
    setLoading(true);
    setLocation(null);
    setError("");
    setAlertSaved(false);
    setAlertId(null);

    try {
      const coordinates = await getLocation();
      setLocation(coordinates);

      const token = localStorage.getItem("access");

      if (!token) {
        setError("Please log in to save your emergency alert.");
        return;
      }

      const response = await api.post("emergency/", {
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        location_description: "Emergency alert triggered from HERGUARD",
      });

      setAlertId(response.data.alert.id);
      setAlertSaved(true);
    } catch (error) {
      setError(
        error.response?.data
          ? Object.values(error.response.data).flat().join(" ")
          : error.message || "Could not activate the emergency alert."
      );
    } finally {
      setLoading(false);
    }
  };

  const shareWhatsApp = () => {
    setError("");

    if (!contact.trim()) {
      setError("Enter your trusted contact's WhatsApp number.");
      return;
    }

    if (!location) {
      setError("Your location is not available yet.");
      return;
    }

    let phone = contact.replace(/\D/g, "");

    // Convert Kenyan local numbers into international format.
    if (phone.startsWith("0") && phone.length === 10) {
      phone = "254" + phone.substring(1);
    } else if (
      (phone.startsWith("7") || phone.startsWith("1")) &&
      phone.length === 9
    ) {
      phone = "254" + phone;
    }

    // Validate the Kenyan mobile number.
    if (!/^254[17]\d{8}$/.test(phone)) {
      setError(
        "Enter a valid Kenyan mobile number, e.g. 0712345678 or 254712345678."
      );
      return;
    }

    const message =
      `EMERGENCY ALERT! I may be in danger. Please contact me immediately. ` +
      `My current location is: ` +
      `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;

    const whatsappURL =
      `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

    window.open(whatsappURL, "_blank");
  };

  const cancelSOS = async () => {
    setError("");
    setLoading(true);

    try {
      if (alertId) {
        await api.patch(`emergency/${alertId}/`, {
          status: "CANCELLED",
        });
      }

      setActive(false);
      setLocation(null);
      setAlertSaved(false);
      setAlertId(null);
    } catch (error) {
      setError(
        error.response?.data
          ? Object.values(error.response.data).flat().join(" ")
          : "Could not cancel the emergency alert."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="sos-section" id="emergency-sos">
      <div className="sos-container">
        <span className="sos-label">HERGUARD EMERGENCY SUPPORT</span>

        <h2>You're not alone.</h2>

        <p className="sos-description">
          If you feel unsafe or find yourself in danger,
          activate SOS to access emergency support and
          share your location with someone you trust.
        </p>

        {!active ? (
          <button
            type="button"
            className="sos-main-button"
            onClick={activateSOS}
            disabled={loading}
          >
            <span>!</span>
            ACTIVATE SOS
          </button>
        ) : (
          <div className="sos-active-panel" role="status">
            <h3>Emergency SOS Activated</h3>

            <p>
              {loading
                ? "Processing your request..."
                : location
                  ? "Your location has been retrieved."
                  : "Location unavailable. Check your browser permissions."}
            </p>

            {alertSaved && (
              <p>Emergency alert saved to your HERGUARD account.</p>
            )}

            {location && (
              <a
                href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="sos-location-link"
              >
                View my location on Google Maps
              </a>
            )}

            <div className="sos-contact">
              <label htmlFor="trusted-contact">
                Trusted contact's WhatsApp number
              </label>

              <input
                id="trusted-contact"
                type="tel"
                placeholder="e.g. 0712345678"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />

              <button
                type="button"
                onClick={shareWhatsApp}
                disabled={!location || loading}
                className="sos-share-button"
              >
                Share emergency alert
              </button>
            </div>

            {error && (
              <p className="sos-error" role="alert">
                {error}
              </p>
            )}

            <div className="sos-call-options">
              <a href="tel:999">Call 999</a>
              <a href="tel:112">Call 112</a>
            </div>

            <button
              type="button"
              className="sos-cancel-button"
              onClick={cancelSOS}
              disabled={loading}
            >
              {loading ? "Please wait..." : "Cancel SOS"}
            </button>
          </div>
        )}

        <p className="sos-disclaimer">
          SOS retrieves your GPS location and saves an emergency
          alert to your account. WhatsApp messages must be sent
          manually. SOS does not automatically contact emergency
          services.
        </p>
      </div>
    </section>
  );
}

export default EmergencySOS;
