import { useState } from "react";
import "../styles/IncidentReport.css";
import api from "../api/api";

const initialFormData = {
  category: "",
  location: "",
  date: "",
  time: "",
  description: "",
  anonymous: false,
};

function IncidentReport() {
  const [formData, setFormData] = useState(initialFormData);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const today = new Date().toLocaleDateString("en-CA");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      await api.post("incidents/", formData);

      setSubmitted(true);
      setFormData(initialFormData);
    } catch (error) {
      setError(
        error.response?.data
          ? Object.values(error.response.data).flat().join(" ")
          : "Could not submit your report. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="incident-section" id="report-incident">
      <div className="incident-heading">
        <span className="section-label">YOUR VOICE MATTERS</span>

        <h2>Report an Incident</h2>

        <p>
          From phone snatching in town to harassment during
          your commute, your experience matters. Sharing
          information can help build awareness about
          women's safety in Nairobi.
        </p>
      </div>

      <div className="incident-card">
        {submitted ? (
          <div className="incident-success" role="status">
            <h3>Thank you for speaking up.</h3>

            <p>
              Your incident report has been successfully
              submitted and saved.
            </p>

            <button
              type="button"
              onClick={() => setSubmitted(false)}
            >
              Submit another report
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="incident-form-intro">
              <h3>Tell us what happened</h3>

              <p>
                Share only the details you feel comfortable
                providing. Fields marked * are required.
              </p>
            </div>

            <div className="incident-grid">
              <div className="incident-field">
                <label htmlFor="category">Incident category *</label>

                <select
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select a category</option>
                  <option value="Phone snatching">Phone snatching</option>
                  <option value="Theft">Theft</option>
                  <option value="Street harassment">Street harassment</option>
                  <option value="Sexual harassment">Sexual harassment</option>
                  <option value="Physical assault">Physical assault</option>
                  <option value="Sexual assault">Sexual assault</option>
                  <option value="Abduction or attempted abduction">
                    Abduction or attempted abduction
                  </option>
                  <option value="Stalking">Stalking</option>
                  <option value="Unsafe transport or commuting">
                    Unsafe transport or commuting
                  </option>
                  <option value="Verbal abuse">Verbal abuse</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="incident-field">
                <label htmlFor="location">Location in Nairobi *</label>

                <input
                  id="location"
                  name="location"
                  type="text"
                  placeholder="e.g. Tom Mboya Street, CBD"
                  value={formData.location}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="incident-field">
                <label htmlFor="date">Date of incident *</label>

                <input
                  id="date"
                  name="date"
                  type="date"
                  max={today}
                  value={formData.date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="incident-field">
                <label htmlFor="time">Approximate time</label>

                <input
                  id="time"
                  name="time"
                  type="time"
                  value={formData.time}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="incident-field description-field">
              <label htmlFor="description">
                Describe what happened *
              </label>

              <textarea
                id="description"
                name="description"
                rows="5"
                maxLength="1000"
                placeholder="Describe the incident and any relevant details..."
                value={formData.description}
                onChange={handleChange}
                required
              />

              <small className="char-count">
                {formData.description.length}/1000
              </small>
            </div>

            <label className="anonymous-option">
              <input
                type="checkbox"
                name="anonymous"
                checked={formData.anonymous}
                onChange={handleChange}
              />

              Submit this report anonymously
            </label>

            <div className="incident-privacy">
              <strong>Your privacy matters.</strong>

              <p>
                Avoid including names, phone numbers or
                identification numbers.
              </p>
            </div>

            <div className="incident-emergency">
              <strong>Are you in immediate danger?</strong>

              <p>
                Contact emergency services immediately.
              </p>

              <div className="emergency-actions">
                <a href="tel:999" className="emergency-call">
                  <span>Police Emergency</span>
                  <strong>999</strong>
                </a>

                <a href="tel:112" className="emergency-call">
                  <span>Emergency Services</span>
                  <strong>112</strong>
                </a>

                <a href="tel:1195" className="emergency-call">
                  <span>GBV Helpline</span>
                  <strong>1195</strong>
                </a>
              </div>

              <small>
                Calls require network connectivity.
              </small>
            </div>

            {error && (
              <p role="alert" className="incident-error">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="incident-submit"
              disabled={loading}
            >
              {loading ? "Submitting..." : "Submit Incident Report"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

export default IncidentReport;