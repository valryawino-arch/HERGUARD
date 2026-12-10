
import { useState } from "react";
import api from "../api/api";

function Donation() {
  const [amount, setAmount] = useState("200");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const presetAmounts = ["100", "200", "500", "1000"];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    const donationAmount = Number(amount);

    if (
      !Number.isInteger(donationAmount) ||
      donationAmount < 1
    ) {
      setMessage("Please enter a valid whole-number donation amount.");
      return;
    }

    const cleanedPhone = phone.trim().replace(/\s+/g, "");

    if (!/^(?:\+254|254|0)?[17]\d{8}$/.test(cleanedPhone)) {
      setMessage("Please enter a valid Kenyan mobile number.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("donations/", {
        amount: donationAmount,
        phone: cleanedPhone,
      });

      setMessage(
        response.data.message ||
        "Your donation request has been submitted successfully."
      );
    } catch (error) {
      setMessage(
        error.response?.data
          ? Object.values(error.response.data)
              .flat()
              .join(" ")
          : "Could not submit your donation request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="donation-section" id="donate">
      <div className="donation-container">
        <div className="donation-heading">
          <span className="section-label">BE PART OF THE CHANGE</span>
          <h2>Support HERGUARD</h2>
          <p>
            Your contribution helps us build safer communities,
            support women and make safety resources more accessible.
            Every contribution matters.
          </p>
        </div>

        <div className="donation-card">
          <div className="donation-brand">
            <span className="donation-heart">♡</span>
            <h3>Make a difference today</h3>
            <p>Choose an amount you'd like to contribute.</p>
          </div>

          <form onSubmit={handleSubmit}>
            <label className="donation-label">
              Select donation amount
            </label>

            <div className="donation-amounts">
              {presetAmounts.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`donation-amount ${
                    amount === value ? "selected" : ""
                  }`}
                  onClick={() => {
                    setAmount(value);
                    setMessage("");
                  }}
                >
                  KSh {Number(value).toLocaleString("en-KE")}
                </button>
              ))}
            </div>

            <div className="donation-field">
              <label htmlFor="donation-amount">
                Or enter another amount (KSh)
              </label>
              <input
                id="donation-amount"
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setMessage("");
                }}
                required
              />
            </div>

            <div className="donation-field">
              <label htmlFor="donor-phone">
                Your M-Pesa phone number
              </label>
              <input
                id="donor-phone"
                type="tel"
                placeholder="e.g. 0712345678"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setMessage("");
                }}
                required
              />
            </div>

            <div className="donation-payment-info">
              <span className="mpesa-mark">M-PESA</span>
              <p>
                M-Pesa payment processing will be available
                once the payment integration is configured.
              </p>
            </div>

            {message && (
              <p className="donation-message" role="status">
                {message}
              </p>
            )}

            <button
              type="submit"
              className="donation-submit"
              disabled={loading}
            >
              {loading ? "Processing..." : "Donate with M-Pesa"}
            </button>
          </form>

          <p className="donation-note">
            Donations are voluntary. HERGUARD safety resources
            remain free to access.
          </p>
        </div>
      </div>
    </section>
  );
}

export default Donation;
