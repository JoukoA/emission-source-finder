// Methane Source Explorer — geographic map version
// Uses OpenStreetMap and Esri World Imagery tiles. Analysis remains a simplified,
// browser-side synthetic demonstration; it does not run pyELQ.

const DEFAULT_SITE = {
  name: "Sample refinery location",
  lat: 60.1700,
  lng: 24.9400
};

const map = L.map("map", {
  zoomControl: true,
  attributionControl: true
}).setView([DEFAULT_SITE.lat, DEFAULT_SITE.lng], 16);

const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
});

const satellite = L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  {
    maxZoom: 19,
    attribution: "Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community"
  }
);

satellite.addTo(map);
L.control.layers({
  "Satellite imagery": satellite,
  "OpenStreetMap": osm
}, null, {
  position: "topright",
  collapsed: false
}).addTo(map);

L.control.scale({ imperial: false }).addTo(map);

const source = L.marker([DEFAULT_SITE.lat, DEFAULT_SITE.lng], {
  draggable: true,
  title: "Hypothetical methane source"
}).addTo(map);

const sensorPositions = [
  [DEFAULT_SITE.lat + 0.0018, DEFAULT_SITE.lng - 0.0022],
  [DEFAULT_SITE.lat - 0.0012, DEFAULT_SITE.lng + 0.0025],
  [DEFAULT_SITE.lat - 0.0025, DEFAULT_SITE.lng - 0.0015],
  [DEFAULT_SITE.lat + 0.0008, DEFAULT_SITE.lng + 0.0018]
];

const sensors = sensorPositions.map((position, index) =>
  L.marker(position, {
    draggable: true,
    title: `Monitoring sensor ${index + 1}`
  }).addTo(map)
);

const windInput = document.getElementById("wind-dir");
const windSpeedInput = document.getElementById("wind-speed");
const hoursInput = document.getElementById("hours");
const rateInput = document.getElementById("rate");
const latitudeInput = document.getElementById("latitude");
const longitudeInput = document.getElementById("longitude");
const locationButton = document.getElementById("set-location");
const locateButton = document.getElementById("use-my-location");
const windArrow = document.getElementById("wind-arrow");
const resultsPanel = document.getElementById("results");
const locationStatus = document.getElementById("location-status");

function windDirectionName(degrees) {
  const names = [
    "north", "north-east", "east", "south-east",
    "south", "south-west", "west", "north-west"
  ];
  return names[Math.round(degrees / 45) % 8];
}

function updateControls() {
  const direction = +windInput.value;
  const speed = +windSpeedInput.value;
  const hours = +hoursInput.value;
  const rate = +rateInput.value;

  document.getElementById("wind-dir-value").textContent = `${direction}°`;
  document.querySelector(".compass-readout span").textContent =
    `Wind from the ${windDirectionName(direction)}`;
  document.getElementById("wind-speed-value").textContent = `${speed.toFixed(1)} m/s`;
  document.getElementById("hours-value").textContent = `${hours} hours`;
  document.getElementById("rate-value").textContent = `${rate} kg/h`;

  windArrow.style.transform = `rotate(${direction}deg)`;
}

[windInput, windSpeedInput, hoursInput, rateInput].forEach(input =>
  input.addEventListener("input", updateControls)
);

updateControls();

function setSiteLocation(latitude, longitude, zoom = 17) {
  const lat = Number(latitude);
  const lng = Number(longitude);

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    locationStatus.textContent = "Enter a valid latitude and longitude.";
    locationStatus.className = "location-status error";
    return;
  }

  map.setView([lat, lng], zoom);
  locationStatus.textContent = "Site location updated. Drag the source and sensor markers to configure the monitoring layout.";
  locationStatus.className = "location-status success";
}

locationButton.addEventListener("click", () => {
  setSiteLocation(latitudeInput.value, longitudeInput.value);
});

latitudeInput.addEventListener("keydown", event => {
  if (event.key === "Enter") setSiteLocation(latitudeInput.value, longitudeInput.value);
});

longitudeInput.addEventListener("keydown", event => {
  if (event.key === "Enter") setSiteLocation(latitudeInput.value, longitudeInput.value);
});

locateButton.addEventListener("click", () => {
  if (!navigator.geolocation) {
    locationStatus.textContent = "Your browser does not support location detection.";
    locationStatus.className = "location-status error";
    return;
  }

  locationStatus.textContent = "Detecting your approximate location…";
  locationStatus.className = "location-status";

  navigator.geolocation.getCurrentPosition(
    position => {
      latitudeInput.value = position.coords.latitude.toFixed(6);
      longitudeInput.value = position.coords.longitude.toFixed(6);
      setSiteLocation(position.coords.latitude, position.coords.longitude, 17);
    },
    () => {
      locationStatus.textContent = "Location permission was denied or unavailable. Enter coordinates manually instead.";
      locationStatus.className = "location-status error";
    },
    {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 60000
    }
  );
});

function analyzeScenario(scenario) {
  const {
    windDirection,
    windSpeed,
    monitoringHours,
    sourceRate,
    source,
    sensors
  } = scenario;

  let coverage = 0;

  sensors.forEach(sensor => {
    const distance = map.distance(
      [source.lat, source.lng],
      [sensor.lat, sensor.lng]
    );

    const bearing = bearingBetween(source, sensor);
    const difference = Math.abs(((bearing - windDirection + 180) % 360) - 180);

    if (distance < 800 && difference < 75) coverage++;
  });

  let detectable = false;
  let confidence = "Low";
  let interpretation =
    "No sensor is sufficiently downwind of the hypothetical source under these wind conditions.";

  if (coverage === 0) {
    detectable = false;
  } else if (windSpeed < 1) {
    detectable = coverage >= 2;
    confidence = "Low";
    interpretation = "Wind speed is low, which reduces dispersion-model reliability.";
  } else if (coverage === 1) {
    detectable = sourceRate >= 20;
    confidence = "Medium";
    interpretation = "Limited downwind coverage; location uncertainty remains high.";
  } else {
    detectable = true;
    confidence = coverage >= 3 && monitoringHours >= 24 ? "High" : "Medium";
    interpretation = "Multiple sensors provide useful downwind coverage.";
  }

  const radians = windDirection * Math.PI / 180;
  const offsetMeters = 220;
  const likelyLatLng = destinationPoint(source, windDirection, offsetMeters);
  const radiusMeters = 55 + 18 * windSpeed;
  const estimatedRate = detectable ? sourceRate : 0;
  const lower = estimatedRate * (confidence === "High" ? 0.55 : 0.35);
  const upper = estimatedRate * (confidence === "High" ? 1.45 : 2.1);

  return {
    detectable,
    confidence,
    interpretation,
    coverage,
    estimatedRate,
    uncertainty: [lower, upper],
    likelySourceArea: {
      center: likelyLatLng,
      radius: radiusMeters
    }
  };
}

function bearingBetween(from, to) {
  const lat1 = from.lat * Math.PI / 180;
  const lat2 = to.lat * Math.PI / 180;
  const deltaLng = (to.lng - from.lng) * Math.PI / 180;

  const y = Math.sin(deltaLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLng);

  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

function destinationPoint(origin, bearingDegrees, distanceMeters) {
  const earthRadius = 6371000;
  const bearing = bearingDegrees * Math.PI / 180;
  const lat1 = origin.lat * Math.PI / 180;
  const lng1 = origin.lng * Math.PI / 180;
  const angularDistance = distanceMeters / earthRadius;

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angularDistance) +
    Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearing)
  );

  const lng2 = lng1 + Math.atan2(
    Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat1),
    Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2)
  );

  return [lat2 * 180 / Math.PI, lng2 * 180 / Math.PI];
}

function renderResults(result) {
  if (window.areaLayer) map.removeLayer(window.areaLayer);

  window.areaLayer = L.circle(
    result.likelySourceArea.center,
    {
      radius: result.likelySourceArea.radius,
      color: result.detectable ? "#c2410c" : "#64748b",
      weight: 2,
      fillColor: result.detectable ? "#fdba74" : "#cbd5e1",
      fillOpacity: 0.28,
      dashArray: "6 6"
    }
  ).addTo(map);

  resultsPanel.innerHTML = `
    <h3>Results</h3>
    <div class="metric">
      <strong>Detection assessment</strong>
      <span>${result.detectable ? "Likely detectable" : "Not reliably detectable"}</span>
    </div>
    <div class="metric">
      <strong>Confidence</strong>
      <span>${result.confidence}</span>
    </div>
    <div class="metric">
      <strong>Estimated emission rate</strong>
      <span>${result.estimatedRate.toFixed(1)} kg/h</span>
    </div>
    <div class="metric">
      <strong>Indicative uncertainty range</strong>
      <span>${result.uncertainty[0].toFixed(1)}–${result.uncertainty[1].toFixed(1)} kg/h</span>
    </div>
    <div class="metric">
      <strong>Downwind sensor coverage</strong>
      <span>${result.coverage} sensor(s)</span>
    </div>
    <p>${result.interpretation}</p>
    <p class="small">
      This is a simplified synthetic demonstration. It does not perform a pyELQ Bayesian inversion and is not
      suitable for compliance reporting or operational decisions.
    </p>`;
}

document.getElementById("run").addEventListener("click", () => {
  const scenario = {
    windDirection: +windInput.value,
    windSpeed: +windSpeedInput.value,
    monitoringHours: +hoursInput.value,
    sourceRate: +rateInput.value,
    source: {
      lat: source.getLatLng().lat,
      lng: source.getLatLng().lng
    },
    sensors: sensors.map(sensor => {
      const position = sensor.getLatLng();
      return {
        lat: position.lat,
        lng: position.lng
      };
    })
  };

  renderResults(analyzeScenario(scenario));
});

document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("run").click();
