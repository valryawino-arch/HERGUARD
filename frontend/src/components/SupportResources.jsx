
import { useEffect, useState } from "react";
import api from "../api/api";

function SupportResources() {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("resources/")
      .then((response) => {
        setResources(response.data);
      })
      .catch(() => {
        setError("Could not load support resources.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <section className="resources-section" id="resources">
      <div className="resources-heading">
        <span className="section-label">YOU ARE NOT ALONE</span>

        <h2>
          Support is closer
          <br />
          than you think.
        </h2>

        <p>
          Whether you need medical assistance, legal guidance
          or someone to talk to, HERGUARD helps you discover
          support services available to women.
        </p>
      </div>

      {loading && <p>Loading support resources...</p>}

      {error && <p>{error}</p>}

      {!loading && !error && resources.length === 0 && (
        <p>No support resources are available yet.</p>
      )}

      <div className="resources-grid">
        {resources.map((resource, index) => (
          <article className="resource-card" key={resource.id}>
            <div className="resource-card-top">
              <span className="resource-icon">💜</span>
              <span className="resource-number">
                {String(index + 1).padStart(2, "0")}
              </span>
            </div>

            <span className="resource-category">
              {resource.category}
            </span>

            <h3>{resource.title}</h3>

            <p>{resource.description}</p>

            {resource.phone && (
              <p>
                Phone: <a href={`tel:${resource.phone}`}>{resource.phone}</a>
              </p>
            )}

            {resource.location && <p>Location: {resource.location}</p>}

            {resource.website && (
              <a
                href={resource.website}
                target="_blank"
                rel="noopener noreferrer"
                className="resource-link"
              >
                Visit website →
              </a>
            )}
          </article>
        ))}
      </div>

      <div className="resources-bottom">
        <div>
          <span>HERGUARD REMINDER</span>
          <h3>You deserve to feel safe, heard and supported.</h3>
          <p>
            Asking for help is not a weakness. Your safety matters.
          </p>
        </div>

        <a href="#safety-map" className="resources-button">
          Explore the safety map
        </a>
      </div>
    </section>
  );
}

export default SupportResources;
