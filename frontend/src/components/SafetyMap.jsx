import { useState } from "react";
import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
} from "react-leaflet";

// Nairobi emergency support reference points
const locations = [
  {
    id: 1,
    name: "Kenyatta National Hospital",
    position: [-1.288343, 36.806486],
    category: "hospital",
    description: "Hospital Road, Upper Hill. Medical and emergency support.",
  },
  {
    id: 2,
    name: "M.P. Shah Hospital",
    position: [-1.2677, 36.8108],
    category: "hospital",
    description: "Shivachi Road, Parklands. Medical support.",
  },
  {
    id: 3,
    name: "Aga Khan University Hospital",
    position: [-1.262306, 36.823791],
    category: "hospital",
    description: "3rd Parklands Avenue. Medical and emergency support.",
  },
  {
    id: 4,
    name: "Nairobi West Hospital",
    position: [-1.306471, 36.825703],
    category: "hospital",
    description: "Gandhi Avenue, Nairobi West. Medical support.",
  },
  {
    id: 5,
    name: "Mama Lucy Kibaki Hospital",
    position: [-1.273784, 36.899001],
    category: "hospital",
    description: "Kangundo Road, Eastlands. Medical support.",
  },
  {
    id: 6,
    name: "Central Police Station",
    position: [-1.2827, 36.8175],
    category: "police",
    description: "Moi Avenue, Nairobi CBD. Police assistance.",
  },
  {
    id: 7,
    name: "Parklands Police Station",
    position: [-1.2675, 36.8115],
    category: "police",
    description: "Parklands Road, Parklands. Police assistance.",
  },
  {
    id: 8,
    name: "Kenyatta Hospital Police Post",
    position: [-1.303345, 36.806308],
    category: "police",
    description: "Kenyatta Hospital Estate, Upper Hill. Police assistance.",
  },
];

const categories = [
  { label: "All locations", value: "all" },
  { label: "Hospitals", value: "hospital" },
  { label: "Police stations", value: "police" },
];

// Pins drawn with CSS, so no image files are needed.
// (Leaflet's default pin images break after the site is built.)
const makePin = (color) =>
  L.divIcon({
    className: "",
    html: `<span style="
      display:block;
      width:22px;
      height:22px;
      border-radius:50% 50% 50% 0;
      background:${color};
      border:3px solid #fff;
      box-shadow:0 2px 6px rgba(0,0,0,0.35);
      transform:rotate(-45deg);
    "></span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 26],
    popupAnchor: [0, -26],
  });

const pinIcons = {
  hospital: makePin("#399B72"), // green, same as the legend
  police: makePin("#9B78B8"),   // purple, same as the legend
};

function SafetyMap() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");

  const filteredLocations = locations.filter((location) => {
    const matchesCategory =
      activeCategory === "all" ||
      location.category === activeCategory;

    const matchesSearch =
      location.name.toLowerCase().includes(search.toLowerCase()) ||
      location.description.toLowerCase().includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const clearFilters = () => {
    setActiveCategory("all");
    setSearch("");
  };

  const goToReport = () => {
    document
      .getElementById("report-incident")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="safety-map-section" id="safety-map">
      <div className="safety-map-heading">
        <span className="section-label">
          YOUR SAFETY, YOUR JOURNEY
        </span>

        <h2>
          Navigate Nairobi
          <br />
          With Confidence.
        </h2>

        <p>
          Explore Nairobi and find nearby hospitals and
          police stations when you need assistance.
        </p>
      </div>

      <div className="map-container">
        <div className="map-sidebar">
          <h3>Explore Nairobi</h3>

          <p>
            Search for hospitals and police stations
            around Nairobi.
          </p>

          <div className="map-search">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hospitals or police stations..."
              aria-label="Search hospitals or police stations"
            />

            <button type="button" onClick={clearFilters}>
              Clear
            </button>
          </div>

          <h4>Explore by category</h4>

          <div className="map-filters">
            {categories.map((category) => (
              <button
                key={category.value}
                type="button"
                className={
                  activeCategory === category.value ? "active" : ""
                }
                onClick={() => setActiveCategory(category.value)}
              >
                {category.label}
              </button>
            ))}
          </div>

          <div className="map-legend">
            <h4>Map Information</h4>

            <div>
              <span className="legend-dot safe"></span>
              Hospitals
            </div>

            <div>
              <span className="legend-dot support"></span>
              Police stations
            </div>

            <p>
              These are emergency support reference points.
              Their presence does not guarantee that nearby
              areas or routes are safe.
            </p>
          </div>

          <p className="location-count">
            {filteredLocations.length} locations displayed
          </p>
        </div>

        <div className="map-display">
          <div className="map-overlay">
            <span>NAIROBI, KENYA</span>

            <h3>Your journey. Your safety.</h3>

            <p>
              Find important emergency support locations.
            </p>
          </div>

          <MapContainer
            center={[-1.286389, 36.817223]}
            zoom={12}
            scrollWheelZoom={true}
            className="leaflet-map"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {filteredLocations.map((location) => (
              <Marker
                key={location.id}
                position={location.position}
                icon={pinIcons[location.category]}
              >
                <Popup>
                  <strong>{location.name}</strong>
                  <br />
                  {location.description}
                  <br />
                  <small>Emergency support reference point.</small>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          {filteredLocations.length === 0 && (
            <div className="map-empty-message">
              <p>No locations found.</p>
              <small>Try another search.</small>
            </div>
          )}
        </div>
      </div>

      <div className="report-incident">
        <div>
          <h3>See something concerning?</h3>

          <p>
            Help other women stay informed by reporting
            a safety incident.
          </p>
        </div>

        <button type="button" onClick={goToReport}>
          Report an Incident
        </button>
      </div>
    </section>
  );
}

export default SafetyMap;