const map = L.map("map", {
  crs: L.CRS.Simple,
  minZoom: -1,
  maxZoom: 2,
  zoomControl: false,
  attributionControl: false
}).setView([250, 250], 0);

const siteBounds = [[0, 0], [500, 500]];

L.rectangle(siteBounds, {
  color: "#8fa89d",
  weight: 1,
  fillColor: "#e7efe9",
  fillOpacity: 1
}).addTo(map);

// Imaginary sample satellite-style refinery base layer.
function refineryLayer() {
  const group = L.layerGroup().addTo(map);

  const ground = L.rectangle([[0, 0], [500, 500]], {
    stroke: false,
    fillColor: "#8b9a76",
    fillOpacity: 0.85
  }).addTo(group);

  const roads = [
    [[40, 0], [40, 500]],
    [[120, 0], [120, 500]],
    [[250, 0], [250, 500]],
    [[380, 0], [380, 500]],
    [[0, 90], [500, 90]],
    [[0, 230], [500, 230]],
    [[0, 360], [500, 360]],
    [[0, 450], [500, 450]]
  ];

  roads.forEach(([start, end]) => {
    L.polyline([start, end], {
      color: "#6d6a5d",
      weight: 9,
      opacity: 0.75
    }).addTo(group);
  });

  const tanks = [
    [70, 60], [70, 110], [120, 60], [120, 110],
    [300, 70], [300, 120], [350, 70], [350, 120],
    [420, 280], [420, 330], [470, 280], [470, 330]
  ];

  tanks.forEach(([x, y]) => {
    L.circle([x, y], {
      radius: 18,
      color: "#5d5b4f",
      weight: 2,
      fillColor: "#b9b3a2",
      fillOpacity: 0.9
    }).addTo(group);
  });

  const buildings = [
    [[180, 150], [230, 190]],
    [[180, 210], [230, 250]],
    [[260, 300], [320, 360]],
    [[390, 170], [450, 220]],
    [[60, 390], [130, 440]]
  ];

  buildings.forEach(([[x1, y1], [x2, y2]]) => {
    L.rectangle([[x1, y1], [x2, y2]], {
      color: "#5d5b4f",
      weight: 1,
      fillColor: "#9b9585",
      fillOpacity: 0.9
    }).addTo(group);
  });

  const flare = L.circle([275, 325], {
    radius: 11,
    color: "#8a3b12",
    weight: 2,
    fillColor: "#e07b39",
    fillOpacity: 0.95
  }).addTo(group);

  const pond = L.polygon([
    [200, 390], [255, 375], [285, 415], [235, 445], [185, 425]
  ], {
    color: "#3f6a7a",
    weight: 1,
    fillColor: "#59879a",
    fillOpacity: 0.9
  }).addTo(group);

  return group;
}

refineryLayer();

const source = L.marker([350, 180], {
  draggable: true,
  title: "Hypothetical methane source"
}).addTo(map);

const sensorPositions = [
  [120, 120],
  [220, 330],
  [400, 260],
  [150, 420]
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
const windArrow = document.getElementById("wind-arrow");
const resultsPanel = document.getElementById("results");

function windDirectionName(degrees) {
  const names = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
  return names[Math.round(degrees / 45) % 8];
}

function updateControls() {
  const direction = +windInput.value;
  const speed = +windSpeedInput.value;
  const hours = +hoursInput.value;
  const rate = +rateInput.value;

  document.getElementById("wind-dir-value").textContent = `${direction}°`;
  document.querySelector(".compass-readout span").textContent = `Wind from the ${windDirectionName(direction)}`;
  document.getElementById("wind-speed-value").textContent = `${speed.toFixed(1)} m/s`;
  document.getElementById("hours-value").textContent = `${hours} hours`;
  document.getElementById("rate-value").textContent = `${rate} kg/h`;

  windArrow.style.transform = `rotate(${direction}deg)`;
}

[windInput, windSpeedInput, hoursInput, rateInput].forEach(input =>
  input.addEventListener("input", updateControls)
);

updateControls();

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
    const dx = sensor.x - source.x;
    const dy = sensor.y - source.y;
    const distance = Math.hypot(dx, dy);
    const bearing = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
    const difference = Math.abs(((bearing - windDirection + 180) % 360) - 180);

    if (distance < 350 && difference < 75) coverage++;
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
  const likelyX = source.x + 180 * Math.cos(radians);
  const likelyY = source.y + 180 * Math.sin(radians);
  const radius = 35 + 12 * windSpeed;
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
      center: [likelyX, likelyY],
      radius
    }
  };
}

function renderResults(result) {
  if (window.areaLayer) map.removeLayer(window.areaLayer);

  window.areaLayer = L.circle(
    [result.likelySourceArea.center[0], result.likelySourceArea.center[1]],
    {
      radius: result.likelySourceArea.radius,
      color: result.detectable ? "#c2410c" : "#64748b",
      weight: 2,
      fillColor: result.detectable ? "#fdba74" : "#cbd5e1",
      fillOpacity: 0.32,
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
      x: source.getLatLng().lat,
      y: source.getLatLng().lng
    },
    sensors: sensors.map(sensor => {
      const position = sensor.getLatLng();
      return {
        x: position.lat,
        y: position.lng
      };
    })
  };

  renderResults(analyzeScenario(scenario));
});

document.getElementById("year").textContent = new Date().getFullYear();

// Run once on load so the page has an immediate result.
document.getElementById("run").click();
