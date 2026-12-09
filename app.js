// Methane Source Explorer — geographic map version
// Uses OpenStreetMap and Esri World Imagery. Analysis is a simplified browser-side
// synthetic demonstration; it does not run pyELQ.

const DEFAULT_SITE = {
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
}, null, { position: "topright", collapsed: false }).addTo(map);
L.control.scale({ imperial: false }).addTo(map);

// Distinct, explicitly draggable source marker.
const sourceIcon = L.divIcon({
  className: "source-marker",
  html: `
    <div class="source-pin" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="M12 2c-4.4 0-8 3.6-8 8 0 5.7 7.1 11.4 7.4 11.7.2.2.4.3.6.3s.4-.1.6-.3C12.9 21.4 20 15.7 20 10c0-4.4-3.6-8-8-8z" fill="#c2410c"/>
        <circle cx="12" cy="10" r="3.2" fill="#fff"/>
      </svg>
    </div>
  `,
  iconSize: [38, 48],
  iconAnchor: [19, 46]
});

const source = L.marker([DEFAULT_SITE.lat, DEFAULT_SITE.lng], {
  draggable: true,
  autoPan: true,
  keyboard: false,
  icon: sourceIcon,
  zIndexOffset: 1000,
  title: "Hypothetical methane source",
  alt: "Draggable hypothetical methane source marker"
}).addTo(map);

source.bindTooltip("Drag me: hypothetical source", {
  permanent: true,
  direction: "top",
  offset: [0, -48],
  className: "source-tooltip"
});

source.on("dragstart", () => source.closeTooltip());
source.on("dragend", () => source.openTooltip());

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
const startDateInput = document.getElementById("wind-start-date");
const endDateInput = document.getElementById("wind-end-date");
const loadWindButton = document.getElementById("load-wind-data");
const windDataStatus = document.getElementById("wind-data-status");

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

  // Meteorological wind direction is the direction FROM which wind blows.
  // The arrow therefore points toward the wind origin: direction + 180°.
  windArrow.style.transform = `rotate(${direction + 180}deg)`;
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
  locationStatus.textContent =
    "Site location updated. Drag the source and sensor markers to configure the monitoring layout.";
  locationStatus.className = "location-status success";
}

locationButton.addEventListener("click", () => {
  setSiteLocation(latitudeInput.value, longitudeInput.value);
});

[latitudeInput, longitudeInput].forEach(input => {
  input.addEventListener("keydown", event => {
    if (event.key === "Enter") setSiteLocation(latitudeInput.value, longitudeInput.value);
  });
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
      locationStatus.textContent =
        "Location permission was denied or unavailable. Enter coordinates manually instead.";
      locationStatus.className = "location-status error";
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
  );
});

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function setDefaultWindDates() {
  const end = new Date();
  end.setDate(end.getDate() - 6);
  const start = new Date(end);
  start.setDate(start.getDate() - 6);

  startDateInput.value = isoDate(start);
  endDateInput.value = isoDate(end);
}

setDefaultWindDates();

function vectorAverageWind(records) {
  let sinSum = 0;
  let cosSum = 0;
  let speedSum = 0;
  let validCount = 0;

  records.forEach(record => {
    if (record.wind_direction === null || record.wind_speed === null) return;

    const radians = record.wind_direction * Math.PI / 180;
    sinSum += Math.sin(radians);
    cosSum += Math.cos(radians);
    speedSum += record.wind_speed;
    validCount++;
  });

  if (!validCount) return null;

  return {
    direction: (Math.atan2(sinSum, cosSum) * 180 / Math.PI + 360) % 360,
    speed: speedSum / validCount,
    samples: validCount
  };
}

loadWindButton.addEventListener("click", async () => {
  const latitude = Number(latitudeInput.value);
  const longitude = Number(longitudeInput.value);
  const startDate = startDateInput.value;
  const endDate = endDateInput.value;

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    windDataStatus.textContent = "Set a valid site location before loading wind data.";
    windDataStatus.className = "location-status error";
    return;
  }

  if (!startDate || !endDate || startDate > endDate) {
    windDataStatus.textContent = "Choose a valid historical date range.";
    windDataStatus.className = "location-status error";
    return;
  }

  windDataStatus.textContent = "Loading historical wind data…";
  windDataStatus.className = "location-status";

  const url = new URL("https://archive-api.open-meteo.com/v1/archive");
  url.searchParams.set("latitude", latitude);
  url.searchParams.set("longitude", longitude);
  url.searchParams.set("start_date", startDate);
  url.searchParams.set("end_date", endDate);
  url.searchParams.set("hourly", "wind_speed_10m,wind_direction_10m");
  url.searchParams.set("wind_speed_unit", "ms");
  url.searchParams.set("timezone", "auto");

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Wind-data request failed");

    const data = await response.json();
    const times = data.hourly?.time || [];
    const speeds = data.hourly?.wind_speed_10m || [];
    const directions = data.hourly?.wind_direction_10m || [];

    const records = times.map((time, index) => ({
      time,
      wind_speed: speeds[index],
      wind_direction: directions[index]
    }));

    const summary = vectorAverageWind(records);

    if (!summary) {
      windDataStatus.textContent = "No usable wind observations were returned for this period.";
      windDataStatus.className = "location-status error";
      return;
    }

    windInput.value = Math.round(summary.direction);
    windSpeedInput.value = Math.min(10, Math.max(0.3, summary.speed)).toFixed(1);
    updateControls();

    const calmHours = records.filter(
      record => record.wind_speed !== null && record.wind_speed < 1
    ).length;

    windDataStatus.innerHTML = `
      <strong>Historical wind summary</strong><br>
      ${summary.samples} hourly observations loaded.<br>
      Average speed: ${summary.speed.toFixed(1)} m/s.<br>
      Prevailing direction: ${Math.round(summary.direction)}°
      (wind from the ${windDirectionName(Math.round(summary.direction))}).<br>
      Calm hours, below 1 m/s: ${calmHours}.
    `;
    windDataStatus.className = "location-status success";
  } catch (error) {
    windDataStatus.textContent =
      "Could not load historical wind data. Check the date range and try again.";
    windDataStatus.className = "location-status error";
  }
});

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

  const likelyLatLng = destinationPoint(source, windDirection, 220);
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

function renderResults(result) {
  if (window.areaLayer) map.removeLayer(window.areaLayer);

  window.areaLayer = L.circle(result.likelySourceArea.center, {
    radius: result.likelySourceArea.radius,
    color: result.detectable ? "#c2410c" : "#64748b",
    weight: 2,
    fillColor: result.detectable ? "#fdba74" : "#cbd5e1",
    fillOpacity: 0.28,
    dashArray: "6 6",
    interactive: false
  }).addTo(map);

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
      return { lat: position.lat, lng: position.lng };
    })
  };

  renderResults(analyzeScenario(scenario));
});

document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("run").click();
