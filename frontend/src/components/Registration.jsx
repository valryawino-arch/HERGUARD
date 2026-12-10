
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/api";

function Registration() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    county: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("register/", {
        full_name: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        county: formData.county.trim(),
        password: formData.password,
        confirm_password: formData.confirmPassword,
      });

      alert("Your HERGUARD account has been created successfully!");
      navigate("/login");

    } catch (err) {
      const responseData = err.response?.data;

      if (responseData) {
        const messages = Object.entries(responseData).map(
          ([field, errors]) => {
            const errorText = Array.isArray(errors)
              ? errors.join(", ")
              : String(errors);

            return `${field}: ${errorText}`;
          }
        );

        setError(messages.join(" | "));
      } else {
        setError(
          "Unable to connect to the server. Check that Django is running."
        );
      }

    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-section" id="register">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="section-label">JOIN THE COMMUNITY</span>
          <h2>HERGUARD</h2>
          <p>Karibu! Your safety journey starts here.</p>
        </div>

        <div className="auth-heading">
          <h3>Create your account</h3>
          <p>Join HERGUARD and access safety information and support.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="register-name">Full name</label>
            <input
              id="register-name"
              type="text"
              name="fullName"
              placeholder="Enter your full name"
              value={formData.fullName}
              onChange={handleChange}
              autoComplete="name"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-email">Email address</label>
            <input
              id="register-email"
              type="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-phone">Phone number</label>
            <input
              id="register-phone"
              type="tel"
              name="phone"
              placeholder="e.g. 0712345678"
              value={formData.phone}
              onChange={handleChange}
              autoComplete="tel"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-county">County</label>
            <input
              id="register-county"
              type="text"
              name="county"
              placeholder="Enter your county"
              value={formData.county}
              onChange={handleChange}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Create a password"
              minLength="8"
              value={formData.password}
              onChange={handleChange}
              autoComplete="new-password"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="confirm-password">Confirm password</label>
            <input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              name="confirmPassword"
              placeholder="Confirm your password"
              value={formData.confirmPassword}
              onChange={handleChange}
              autoComplete="new-password"
              required
            />
          </div>

          <label className="password-toggle">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
            />
            Show passwords
          </label>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account?{" "}
          <Link to="/login">Sign in</Link>
        </p>

        <p className="auth-home">
          <Link to="/">Back to home</Link>
        </p>
      </div>
    </section>
  );
}

export default Registration;
