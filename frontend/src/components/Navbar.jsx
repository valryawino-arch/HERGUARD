
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

function Navbar() {
  const location = useLocation();
  const isLoggedIn = Boolean(localStorage.getItem("access"));

  useEffect(() => {
    if (location.pathname === "/" && location.hash) {
      const sectionId = location.hash.substring(1);

      const timer = setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({
          behavior: "smooth",
        });
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [location]);

  const handleSectionClick = (sectionId) => {
    if (location.pathname === "/") {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({
          behavior: "smooth",
        });
      }, 0);
    }
  };

  return (
    <nav className="navbar">
      <Link
        to="/#home"
        className="brand"
        onClick={() => handleSectionClick("home")}
      >
        HERGUARD
      </Link>

      <div className="nav-links">
        <Link to="/#home" onClick={() => handleSectionClick("home")}>
          Home
        </Link>

        <Link to="/#about" onClick={() => handleSectionClick("about")}>
          About
        </Link>

        <Link
          to="/#safety-map"
          onClick={() => handleSectionClick("safety-map")}
        >
          Safety Map
        </Link>

        <Link
          to="/#report-incident"
          onClick={() => handleSectionClick("report-incident")}
        >
          Report Incident
        </Link>

        <Link
          to="/#resources"
          onClick={() => handleSectionClick("resources")}
        >
          Support
        </Link>

        <Link to="/donations">Donate</Link>
      </div>

      <div className="nav-actions">
        {isLoggedIn ? (
          <Link to="/dashboard" className="login-btn">
            Dashboard
          </Link>
        ) : (
          <>
            <Link to="/login" className="login-btn">
              Log In
            </Link>

            <Link to="/register" className="signup-btn">
              Get Started
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
