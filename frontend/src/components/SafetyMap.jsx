import { useEffect, useState } from "react";
import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
  useMapEvents,
} from "react-leaflet";
import api from "../api/api";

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

// Same Nairobi box as the backend, so we can warn early.
const NAIROBI = { minLat: -1.45, maxLat: -1.16, minLng: 36.65, maxLng: 37.1 };
const NEARBY_METRES = 300;

const insideNairobi = ([lat, lng]) =>
  lat >= NAIROBI.minLat &&
  lat <= NAIROBI.maxLat &&
  lng >= NAIROBI.minLng &&
  lng <= NAIROBI.maxLng;

// Straight-line distance between two [lat, lng] points, in metres.
const metresBetween = ([lat1, lng1], [lat2, lng2]) => {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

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
  police: makePin("#9B78B8"), // purple, same as the legend
};

const startIcon = makePin("#45233F"); // dark plum
const endIcon = makePin("#E07A5F"); // coral

// Lets the user click the map to choose a point.
function MapClickPicker({ onPick }) {
  useMapEvents({
    click(e) {
      onPick([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
}

// Zooms the map to fit the route once it arrives.
function FitToRoute({ path }) {
  const map = useMap();
  useEffect(() => {
    if (path.length > 1) {
      map.fitBounds(path, { padding: [30, 30] });
    }
  }, [path, map]);
  return null;
}

function SafetyMap() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");

  // Route planner state
  const [pickMode, setPickMode] = useState(null); // "start" | "end" | null
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(null);
  const [route, setRoute] = useState(null);
  const [routeError, setRouteError] = useState("");
  const [routeLoading, setRouteLoading] = useState(false);

  const filteredLocations = locations.filter((location) => {
    const matchesCategory =
      activeCategory === "all" ||
      location.category === activeCategory;

    const matchesSearch =
      location.name.toLowerCase().includes(search.toLowerCase()) ||
      location.description.toLowerCase().includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  // Support points within about 300 m of the route
  const nearbyPoints = route
    ? locations.filter((loc) =>
        route.path.some(
          (point) => metresBetween(point, loc.position) <= NEARBY_METRES
        )
      )
    : [];

  const clearFilters = () => {
    setActiveCategory("all");
    setSearch("");
  };

  const goToReport = () => {
    document
      .getElementById("report-incident")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const handleMapPick = (point) => {
    if (!pickMode) return;

    if (!insideNairobi(point)) {
      setRouteError("Please choose a point inside Nairobi.");
      return;
    }

    setRouteError("");
    setRoute(null);

    if (pickMode === "start") {
      setStart(point);
      setPickMode(end ? null : "end");
    } else {
      setEnd(point);
      setPickMode(null);
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setRouteError("Your browser can't share your location.");
      return;
    }

    setRouteError("");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const point = [pos.coords.latitude, pos.coords.longitude];

        if (!insideNairobi(point)) {
          setRouteError(
            "Your location seems to be outside Nairobi. Choose a start point on the map instead."
          );
          return;
        }

        setStart(point);
        setRoute(null);
        setPickMode(end ? null : "end");
      },
      () => {
        setRouteError(
          "We couldn't get your location. Choose a start point on the map instead."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const getRoute = async () => {
    if (!start || !end) {
      setRouteError("Choose both a start and an end point first.");
      return;
    }

    setRouteLoading(true);
    setRouteError("");
    setRoute(null);

    try {
      const { data } = await api.post("route/", { start, end });
      setRoute(data);
    } catch (err) {
      const status = err.response?.status;

      if (status === 401) {
        setRouteError("Please log in to get walking directions.");
      } else if (status === 429) {
        setRouteError(
          "You've asked for many routes this hour. Please try again later."
        );
      } else {
        setRouteError(
          err.response?.data?.detail ||
            "We couldn't get a route. Check your connection and try again."
        );
      }
    } finally {
      setRouteLoading(false);
    }
  };

  const clearRoute = () => {
    setStart(null);
    setEnd(null);
    setRoute(null);
    setRouteError("");
    setPickMode(null);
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
          Explore Nairobi, find nearby hospitals and police
          stations, and get walking directions between two points.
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

          {/* WALKING ROUTE PLANNER */}
          <h4>Walking directions</h4>

          <p>
            {pickMode === "start" && "Click the map to set your start point."}
            {pickMode === "end" && "Click the map to set your destination."}
            {!pickMode &&
              (start && end
                ? "Both points are set. Get your route below."
                : "Choose a start point and a destination.")}
          </p>

          <div className="map-filters">
            <button
              type="button"
              className={pickMode === "start" ? "active" : ""}
              onClick={() => setPickMode("start")}
            >
              {start ? "Change start" : "Choose start on map"}
            </button>

            <button type="button" onClick={useMyLocation}>
              Use my location
            </button>

            <button
              type="button"
              className={pickMode === "end" ? "active" : ""}
              onClick={() => setPickMode("end")}
            >
              {end ? "Change destination" : "Choose destination on map"}
            </button>
          </div>

          <div className="map-search">
            <button
              type="button"
              onClick={getRoute}
              disabled={!start || !end || routeLoading}
            >
              {routeLoading ? "Finding route..." : "Get walking route"}
            </button>

            <button type="button" onClick={clearRoute}>
              Clear route
            </button>
          </div>

          <p>
            <small>
              Your start and end points are sent to OpenRouteService
              to calculate the route. We don't save them.
            </small>
          </p>

          {routeError && (
            <p role="alert">
              <strong>{routeError}</strong>
            </p>
          )}

          {route && (
            <div className="map-legend">
              <h4>Your walking route</h4>

              <div>
                {(route.distance_m / 1000).toFixed(1)} km · about{" "}
                {Math.max(1, Math.round(route.duration_s / 60))} min walk
              </div>

              <h4>Support points near this route</h4>

              {nearbyPoints.length > 0 ? (
                nearbyPoints.map((point) => (
                  <div key={point.id}>
                    <span
                      className={`legend-dot ${
                        point.category === "hospital" ? "safe" : "support"
                      }`}
                    ></span>
                    {point.name}
                  </div>
                ))
              ) : (
                <div>No listed support points within about 300 m.</div>
              )}

              <p>
                Walking directions only. This route is not checked for
                safety, and nearby support points don't guarantee that
                the route is safe.
              </p>
            </div>
          )}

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
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> | Routes &copy; openrouteservice.org'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <MapClickPicker onPick={handleMapPick} />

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

            {start && (
              <Marker position={start} icon={startIcon}>
                <Popup>Start point</Popup>
              </Marker>
            )}

            {end && (
              <Marker position={end} icon={endIcon}>
                <Popup>Destination</Popup>
              </Marker>
            )}

            {route && (
              <>
                <Polyline
                  positions={route.path}
                  pathOptions={{ color: "#45233F", weight: 5, opacity: 0.8 }}
                />
                <FitToRoute path={route.path} />
              </>
            )}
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