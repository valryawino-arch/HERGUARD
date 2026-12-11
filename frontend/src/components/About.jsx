import busStop from "../assets/bus-stop.jpeg";

function About() {
  return (
    <section className="about-section" id="about">

      <div className="about-content">

        <span className="about-label">
          BUILT FOR NAIROBI WOMEN
        </span>

        <h2>
          Nairobi is always moving.
          But are its women
          moving safely?
        </h2>

        <figure className="about-photo">
          <img
            src={busStop}
            alt="People waiting at a bus stop"
            loading="lazy"
          />
        </figure>

        <p>
          From rushing to catch a matatu along Thika Road,
          walking through Nairobi CBD, taking a boda in
          Eastlands or heading home after a late shift,
          women navigate the city every single day.
        </p>

        <p>
          Yet everyday journeys can come with real concerns,
          from phone snatching and theft to street harassment
          and assault.
        </p>

        <p>
          These are not just headlines. They affect how
          women choose their routes, when they travel,
          how they commute and whether they feel
          comfortable moving freely.
        </p>

        <p>
          HERGUARD is starting in Nairobi to address
          these realities through accessible safety
          information, incident reporting, journey
          support and connections to essential services.
        </p>

        <p className="about-swahili">
          Safari ya kila mwanamke ni muhimu.
          Usalama wake pia.
        </p>

        <a href="#safety-map" className="about-btn">
          Explore Nairobi Safety Map
        </a>

      </div>

      <aside className="about-stat-card" aria-label="Nairobi reported crime statistic">

        <span className="about-stat-label">
          NAIROBI • REPORTED CRIME
        </span>

        <h3>9,958</h3>

        <p>
          Crimes recorded by the Nairobi City Police Command
          in 2025, according to the Kenya National Bureau
          of Statistics.
        </p>

        <div className="about-stat-divider"></div>

        <h4>Behind every statistic is a real community.</h4>

        <p>
          Our goal is to help women access information,
          report incidents and find support when they
          need it.
        </p>

        <small>
          Source: Kenya National Bureau of Statistics, Economic
          Survey 2026. Figures count only crimes reported to the
          police and are not limited to crimes against women.
          They do not show the risk on any particular street
          or route.
        </small>

      </aside>

    </section>
  );
}

export default About;