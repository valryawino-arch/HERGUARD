
import heroWoman from "../assets/hero-woman.avif";

function Hero() {
  return (
    <section className="hero-section" id="home">
      <div className="hero-content">
        <span className="hero-label">
          KARIBU HERGUARD
        </span>

        <h1>
          Your journey matters.
          <br />
          Your safety matters.
        </h1>

        <h2 className="hero-swahili">
          Safari ya madem ni muhimu.
          <br />
          Usalama wao pia.
        </h2>

        <p>
          From the morning commute to the journey home,
          HERGUARD helps women navigate Nairobi with better
          access to safety information, incident reporting
          and support services.
        </p>

        <div className="hero-buttons">
          <a href="#safety-map" className="hero-primary-btn">
            Explore Safety Map
          </a>

          <a href="#about" className="hero-secondary-btn">
            Discover HERGUARD
          </a>
        </div>
      </div>

      <div className="hero-image">
        <img
          src={heroWoman}
          alt="Woman looking out of a bus window"
        />
      </div>
    </section>
  );
}

export default Hero;
