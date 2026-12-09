// Methane Source Explorer — Gaussian plume coverage demonstration.
// Simplified forward model only: steady-state, flat terrain, ground-level source.
// It does NOT run pyELQ or any inversion, and is not suitable for compliance use.

const DEFAULT_SITE = { lat: 60.17, lng: 24.94 };
const SOURCE_HEIGHT = 2;      // m, release height
const CALM = 1;               // m/s, below this the plume model is unreliable
const PPM_PER_G_M3 = 1 / 0.000656; // methane at ~25 °C, 1 atm
const D2R = Math.PI / 180;
const $ = id => document.getElementById(id);

// This script needs the matching index.html and styles.css. Fail with a clear message if they are out of sync.
const REQUIRED_IDS = ["map", "add-sensor", "remove-sensor", "spread", "spread-value", "stability",
  "threshold", "threshold-value", "wind-dir", "wind-speed", "rate", "results", "wind-arrow"];
const missingIds = REQUIRED_IDS.filter(id => !$(id));
if (missingIds.length) {
  const box = $("map");
  if (box) box.innerHTML = `<p style="padding:20px;font:15px sans-serif">This version of app.js needs the matching index.html and styles.css from the same release. Missing page elements: ${missingIds.join(", ")}.</p>`;
  throw new Error("index.html does not match app.js. Missing ids: " + missingIds.join(", "));
}
if (typeof L === "undefined") {
  $("map").innerHTML = '<p style="padding:20px;font:15px sans-serif">Leaflet failed to load. If you added integrity hashes to the Leaflet tags, check that they match the Leaflet 1.9.4 download page.</p>';
  throw new Error("Leaflet not loaded");
}

// ---------- Map ----------
const map = L.map("map").setView([DEFAULT_SITE.lat, DEFAULT_SITE.lng], 16);
const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
});
const satellite = L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  { maxZoom: 19, attribution: "Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community" }
);
satellite.addTo(map);
L.control.layers({ "Satellite imagery": satellite, "OpenStreetMap": osm }, null, { position: "topright", collapsed: false }).addTo(map);
L.control.scale({ imperial: false }).addTo(map);

const MAX_SOURCES = 6;
const sources = [];   // { marker, rate }
let selected = 0;

function sourceIcon(n, isSel) {
  const ring = isSel ? ' stroke="#132420" stroke-width="1.6"' : "";
  return L.divIcon({
    className: "source-marker",
    html: `<div class="source-pin" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2c-4.4 0-8 3.6-8 8 0 5.7 7.1 11.4 7.4 11.7.2.2.4.3.6.3s.4-.1.6-.3C12.9 21.4 20 15.7 20 10c0-4.4-3.6-8-8-8z" fill="#c2410c"${ring}/><circle cx="12" cy="10" r="4.4" fill="#fff"/><text x="12" y="12.3" text-anchor="middle" font-size="6.4" font-weight="700" fill="#c2410c" font-family="sans-serif">${n}</text></svg></div>`,
    iconSize: [38, 48], iconAnchor: [19, 46]
  });
}
function refreshSourceUI() {
  sources.forEach((s, i) => {
    s.marker.setIcon(sourceIcon(i + 1, i === selected));
    s.marker.setTooltipContent(`S${i + 1} · ${s.rate} kg/h`);
  });
  const sel = $("source-select");
  if (sel) {
    sel.innerHTML = "";
    sources.forEach((s, i) => { const o = document.createElement("option"); o.value = i; o.textContent = `Source ${i + 1}`; sel.appendChild(o); });
    sel.value = selected;
  }
  $("rate").value = sources[selected].rate;
}
function selectSource(i) { selected = i; refreshSourceUI(); schedule(); }
function addSource(latlng, rate = 35) {
  const n = sources.length + 1;
  const marker = L.marker(latlng, {
    draggable: true, autoPan: true, keyboard: false, icon: sourceIcon(n, false), zIndexOffset: 1000,
    title: `Hypothetical methane source ${n}`, alt: `Draggable hypothetical methane source ${n}`
  }).addTo(map);
  marker.bindTooltip("", { permanent: true, direction: "top", offset: [0, -48], className: "source-tooltip" });
  const s = { marker, rate };
  marker.on("drag", schedule);
  marker.on("dragend", schedule);
  marker.on("click", () => selectSource(sources.indexOf(s)));
  sources.push(s);
  refreshSourceUI();
}
addSource([DEFAULT_SITE.lat, DEFAULT_SITE.lng]);

if ($("add-source")) {
  $("add-source").addEventListener("click", () => {
    if (sources.length >= MAX_SOURCES) return;
    const c = map.getCenter();
    addSource([c.lat + (Math.random() - 0.5) * 0.002, c.lng + (Math.random() - 0.5) * 0.003]);
    selectSource(sources.length - 1);
  });
  $("remove-source").addEventListener("click", () => {
    if (sources.length <= 1) return;
    map.removeLayer(sources[selected].marker);
    sources.splice(selected, 1);
    selectSource(Math.min(selected, sources.length - 1));
  });
  $("source-select").addEventListener("change", e => selectSource(+e.target.value));
}

const sensors = [];
function addSensor(latlng) {
  const n = sensors.length + 1;
  const m = L.marker(latlng, {
    draggable: true, title: `Monitoring sensor ${n}`,
    icon: L.divIcon({ className: "sensor-marker", html: `<div class="sensor-pin" style="width:26px;height:26px;border-radius:50%;background:#2563eb;color:#fff;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font:700 12px sans-serif">${n}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] })
  }).addTo(map);
  m.on("drag", schedule);
  m.on("dragend", schedule);
  sensors.push(m);
}
[[0.0018, -0.0022], [-0.0012, 0.0025], [-0.0025, -0.0015], [0.0008, 0.0018]]
  .forEach(([a, b]) => addSensor([DEFAULT_SITE.lat + a, DEFAULT_SITE.lng + b]));

$("add-sensor").addEventListener("click", () => {
  if (sensors.length >= 8) return;
  const c = map.getCenter();
  addSensor([c.lat + (Math.random() - 0.5) * 0.003, c.lng + (Math.random() - 0.5) * 0.004]);
  schedule();
});
$("remove-sensor").addEventListener("click", () => {
  if (sensors.length <= 1) return;
  map.removeLayer(sensors.pop());
  schedule();
});

// ---------- Local coordinates (metres east/north of the site origin) ----------
let origin = { ...DEFAULT_SITE };
const toXY = ll => ({
  x: (ll.lng - origin.lng) * 111320 * Math.cos(origin.lat * D2R),
  y: (ll.lat - origin.lat) * 111132
});

// ---------- Gaussian plume (Briggs rural dispersion, stability classes A–F) ----------
const SIGMA = {
  A: { y: 0.22, z: x => 0.20 * x },
  B: { y: 0.16, z: x => 0.12 * x },
  C: { y: 0.11, z: x => 0.08 * x / Math.sqrt(1 + 0.0002 * x) },
  D: { y: 0.08, z: x => 0.06 * x / Math.sqrt(1 + 0.0015 * x) },
  E: { y: 0.06, z: x => 0.03 * x / (1 + 0.0003 * x) },
  F: { y: 0.04, z: x => 0.016 * x / (1 + 0.0003 * x) }
};

// Concentration enhancement in ppm at a ground-level receptor per 1 kg/h released.
// x = distance along the wind (m, downwind positive), y = crosswind offset (m).
function plumeUnit(x, y, u, cls) {
  if (x <= 0) return 0;               // receptor is upwind of the source
  x = Math.max(x, 10);
  const s = SIGMA[cls];
  const sy = s.y * x / Math.sqrt(1 + 1e-4 * x);
  const sz = Math.max(s.z(x), 0.5);
  const h = SOURCE_HEIGHT;
  const cGm3 = (1000 / 3600) / (2 * Math.PI * u * sy * sz) *
    Math.exp(-y * y / (2 * sy * sy)) * (1 + Math.exp(-2 * h * h / (sz * sz)));
  return cGm3 * PPM_PER_G_M3;
}

// ---------- Wind conditions ----------
// windRose: null (manual wind) or { sectors: [{w, u}] x16, calm, n } built from loaded data.
let windRose = null;

// Returns { conds: [{w, dir, u}], calm } where w sums to (1 - calm).
// dir is the meteorological direction the wind blows FROM.
function buildConditions() {
  const conds = [];
  let calm = 0;
  if (windRose) {
    calm = windRose.calm;
    windRose.sectors.forEach((s, k) => {
      if (s.w <= 0) return;
      [-6, 0, 6].forEach(off => conds.push({ w: s.w / 3, dir: k * 22.5 + off, u: s.u }));
    });
  } else {
    const dir0 = +$("wind-dir").value, u = +$("wind-speed").value, spread = +$("spread").value;
    if (u < CALM) return { conds, calm: 1 };
    const zs = spread === 0 ? [0] : [-1.5, -1, -0.5, 0, 0.5, 1, 1.5];
    const ws = zs.map(z => Math.exp(-z * z / 2));
    const total = ws.reduce((a, b) => a + b, 0);
    zs.forEach((z, i) => conds.push({ w: ws[i] / total, dir: dir0 + z * spread, u }));
  }
  return { conds, calm };
}

// Best (highest) ppm per kg/h seen by any sensor for one wind condition.
function unitMax(src, sens, c, cls) {
  const b = (c.dir + 180) * D2R, ux = Math.sin(b), uy = Math.cos(b);
  let best = 0;
  for (let i = 0; i < sens.length; i++) {
    const dx = sens[i].x - src.x, dy = sens[i].y - src.y;
    const v = plumeUnit(dx * ux + dy * uy, -dx * uy + dy * ux, c.u, cls);
    if (v > best) best = v;
  }
  return best;
}

const getSources = () => sources.map(s => { const p = toXY(s.marker.getLatLng()); return { x: p.x, y: p.y, rate: s.rate }; });

// Total modelled enhancement (ppm) at a point from all sources for one wind condition (plumes add).
function concAt(pt, srcs, c, cls) {
  const b = (c.dir + 180) * D2R, ux = Math.sin(b), uy = Math.cos(b);
  let t = 0;
  for (const s of srcs) {
    const dx = pt.x - s.x, dy = pt.y - s.y;
    t += s.rate * plumeUnit(dx * ux + dy * uy, -dx * uy + dy * ux, c.u, cls);
  }
  return t;
}
// Share of time at least one sensor sees the combined enhancement above the threshold.
function siteFraction(srcs, sens, conds, cls, thr) {
  let f = 0;
  for (const c of conds) if (sens.some(p => concAt(p, srcs, c, cls) >= thr)) f += c.w;
  return f;
}

function detectableFraction(src, sens, conds, cls, rate, thr) {
  let f = 0;
  for (let i = 0; i < conds.length; i++) {
    if (unitMax(src, sens, conds[i], cls) * rate >= thr) f += conds[i].w;
  }
  return f;
}

// Smallest rate (kg/h) detectable for at least `share` of ALL time (calm time counts as missed).
function minRate(src, sens, conds, cls, thr, share) {
  const req = conds.map(c => {
    const v = unitMax(src, sens, c, cls);
    return { w: c.w, q: v > 0 ? thr / v : Infinity };
  }).sort((a, b) => a.q - b.q);
  let cum = 0;
  for (const r of req) {
    cum += r.w;
    if (cum >= share - 1e-9) return Number.isFinite(r.q) ? r.q : null;
  }
  return null;
}

// ---------- Heat map overlay ----------
let heatLayer = null;
function drawHeat(sens, conds, cls, thr) {
  if (heatLayer) { map.removeLayer(heatLayer); heatLayer = null; }
  if (map.getZoom() < 14 || !conds.length) return;
  const mode = $("heat-mode") ? $("heat-mode").value : "conc";
  const srcs = getSources(), selRate = srcs[selected].rate;
  const b = map.getBounds();
  const sw = toXY(b.getSouthWest()), ne = toXY(b.getNorthEast());
  const W = 64, H = Math.max(8, Math.round(W * (ne.y - sw.y) / (ne.x - sw.x)));
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(W, H);
  const lo = Math.log10(0.05), span = Math.log10(20) - lo;
  for (let j = 0; j < H; j++) {
    const y = ne.y - (j + 0.5) * (ne.y - sw.y) / H;
    for (let i = 0; i < W; i++) {
      const x = sw.x + (i + 0.5) * (ne.x - sw.x) / W;
      let a = 0, r = 194, g = 65, bl = 12;
      if (mode === "footprint") {
        // Where the selected source would be detected if it were placed here.
        const f = detectableFraction({ x, y }, sens, conds, cls, selRate, thr);
        a = f < 0.02 ? 0 : 0.12 + 0.5 * f;
      } else {
        // Time-averaged modelled enhancement (ppm) from all sources, over the wind rose.
        let m = 0;
        for (const c of conds) m += c.w * concAt({ x, y }, srcs, c, cls);
        const t = Math.min(1, Math.max(0, (Math.log10(Math.max(m, 1e-9)) - lo) / span));
        a = t < 0.02 ? 0 : 0.2 + 0.55 * t;
        r = 255; g = Math.round(210 * (1 - t)); bl = 30;
      }
      const k = (j * W + i) * 4;
      img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = bl;
      img.data[k + 3] = Math.round(255 * a);
    }
  }
  ctx.putImageData(img, 0, 0);
  heatLayer = L.imageOverlay(canvas.toDataURL(), b, { opacity: 1, interactive: false, zIndex: 400 }).addTo(map);
}

// ---------- Update cycle ----------
let queued = false;
function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; update(); });
}

function windDirectionName(deg) {
  return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][Math.round(deg / 45) % 8];
}

function update() {
  const dir = +$("wind-dir").value, speed = +$("wind-speed").value;
  const thr = +$("threshold").value, spread = +$("spread").value;
  const cls = $("stability").value;
  sources[selected].rate = +$("rate").value;
  const rate = sources[selected].rate;

  $("wind-dir-value").textContent = `${dir}°`;
  document.querySelector(".compass-readout span").textContent = `Wind from the ${windDirectionName(dir)}`;
  $("wind-speed-value").textContent = `${speed.toFixed(1)} m/s`;
  $("rate-value").textContent = `${rate} kg/h`;
  $("spread-value").textContent = `±${spread}°`;
  $("threshold-value").textContent = `${thr.toFixed(1)} ppm`;
  // The arrow shows where the wind blows TOWARD (downwind): from-direction + 180°.
  $("wind-arrow").style.transform = `rotate(${dir + 180}deg)`;
  sources.forEach((s, i) => s.marker.setTooltipContent(`S${i + 1} · ${s.rate} kg/h`));

  const srcs = getSources();
  const sens = sensors.map(s => toXY(s.getLatLng()));
  const { conds, calm } = buildConditions();

  drawHeat(sens, conds, cls, thr);
  const legend = $("legend-heat");
  if (legend) legend.textContent = $("heat-mode") && $("heat-mode").value === "footprint"
    ? "Share of time the selected source would be detected here"
    : "Modelled mean methane enhancement, 0.05–20 ppm (log scale)";

  const site = siteFraction(srcs, sens, conds, cls, thr);
  const alone = srcs.map(s => detectableFraction(s, sens, conds, cls, s.rate, thr));
  const seeing = sens.filter(p => conds.some(c => concAt(p, srcs, c, cls) >= thr)).length;
  const r50 = minRate(srcs[selected], sens, conds, cls, thr, 0.5);
  const r90 = minRate(srcs[selected], sens, conds, cls, thr, 0.9);
  const fmt = r => (r === null ? "Not reached" : `${r < 10 ? r.toFixed(1) : Math.round(r)} kg/h`);
  const windText = windRose
    ? `Wind rose from ${windRose.n} hourly observations (reanalysis).`
    : `Manual wind: ${dir}° ±${spread}°, ${speed.toFixed(1)} m/s.`;

  let note = "Sensors are downwind of the sources often enough for them to show up.";
  const missed = alone.map((f, i) => (f === 0 ? i + 1 : 0)).filter(Boolean);
  if (site === 0) note = "At these rates, no sensor is downwind of any source often enough to see it. Move sensors or run the optimiser.";
  else if (missed.length) note = `Source ${missed.join(", ")} is never detected on its own. Any signal comes only from the other sources' plumes.`;
  else if (site < 0.5) note = "Emissions are visible only part of the time. Coverage depends on wind directions that put a sensor downwind.";
  if (calm > 0.2) note += ` Calm winds (<${CALM} m/s) make up ${(calm * 100).toFixed(0)}% of the time and count as undetectable because the plume model is unreliable there.`;

  const list = srcs.map((s, i) =>
    `<li${i === selected ? ' class="sel"' : ""}>Source ${i + 1} · ${s.rate} kg/h: detectable on its own ${(alone[i] * 100).toFixed(0)}% of the time</li>`).join("");

  $("results").innerHTML = `
    <h3>Results</h3>
    <div class="metric"><strong>Time any emission is detectable</strong><span>${(site * 100).toFixed(0)}%</span></div>
    <div class="metric"><strong>Minimum detectable rate, source ${selected + 1}</strong>
      <span>${fmt(r50)}</span><em class="sub">for ≥50% of the time; ${fmt(r90)} for ≥90%</em></div>
    <div class="metric"><strong>Sensors that detect something</strong><span>${seeing} of ${sens.length}</span></div>
    <div class="metric"><strong>Calm-wind share</strong><span>${(calm * 100).toFixed(0)}%</span></div>
    <ul class="srclist">${list}</ul>
    <p>${note}</p>
    <p class="small">${windText} Gaussian plume, stability class ${cls}, plumes from all sources added, ground-level sources and
    receptors, flat terrain, detection threshold ${thr.toFixed(1)} ppm above background. Indicative coverage model, not a
    pyELQ inversion, and not suitable for compliance reporting or operational decisions.</p>`;
}

["wind-dir", "wind-speed", "spread"].forEach(id => $(id).addEventListener("input", () => {
  if (windRose) {
    windRose = null;
    $("wind-data-status").textContent = "Manual wind settings are in use. Loaded wind data was cleared.";
    $("wind-data-status").className = "location-status";
  }
  schedule();
}));
["rate", "threshold", "stability", "heat-mode"].forEach(id => $(id).addEventListener("input", schedule));
map.on("moveend", schedule);

// ---------- Site location ----------
function setSiteLocation(latitude, longitude, zoom = 17) {
  const lat = Number(latitude), lng = Number(longitude);
  const status = $("location-status");
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    status.textContent = "Enter a latitude between -90 and 90 and a longitude between -180 and 180.";
    status.className = "location-status error";
    return;
  }
  // Move the source and sensors with the site so the layout is not left behind.
  const dLat = lat - origin.lat, dLng = lng - origin.lng;
  [...sources.map(x => x.marker), ...sensors].forEach(m => {
    const p = m.getLatLng();
    m.setLatLng([p.lat + dLat, p.lng + dLng]);
  });
  origin = { lat, lng };
  map.setView([lat, lng], zoom);
  status.textContent = "Site location updated. The source and sensors moved with it.";
  status.className = "location-status success";
  schedule();
}

$("set-location").addEventListener("click", () => setSiteLocation($("latitude").value, $("longitude").value));
[$("latitude"), $("longitude")].forEach(i => i.addEventListener("keydown", e => {
  if (e.key === "Enter") setSiteLocation($("latitude").value, $("longitude").value);
}));

$("use-my-location").addEventListener("click", () => {
  const status = $("location-status");
  if (!navigator.geolocation) {
    status.textContent = "Your browser does not support location detection.";
    status.className = "location-status error";
    return;
  }
  status.textContent = "Detecting your approximate location…";
  status.className = "location-status";
  navigator.geolocation.getCurrentPosition(
    p => {
      $("latitude").value = p.coords.latitude.toFixed(6);
      $("longitude").value = p.coords.longitude.toFixed(6);
      setSiteLocation(p.coords.latitude, p.coords.longitude);
    },
    () => {
      status.textContent = "Location permission was denied or unavailable. Enter coordinates manually instead.";
      status.className = "location-status error";
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
  );
});

// ---------- Historical wind -> wind rose ----------
const iso = d => d.toISOString().slice(0, 10);
(function setDefaultDates() {
  const end = new Date(); end.setDate(end.getDate() - 6);
  const start = new Date(end); start.setDate(start.getDate() - 6);
  $("wind-start-date").value = iso(start);
  $("wind-end-date").value = iso(end);
})();

function buildWindRose(records) {
  const sec = Array.from({ length: 16 }, () => ({ n: 0, sum: 0 }));
  let calm = 0, total = 0;
  records.forEach(r => {
    if (r.dir == null || r.speed == null) return;
    total++;
    if (r.speed < CALM) { calm++; return; }
    const k = Math.round(r.dir / 22.5) % 16;
    sec[k].n++; sec[k].sum += r.speed;
  });
  if (!total) return null;
  return {
    sectors: sec.map(s => ({ w: s.n / total, u: s.n ? s.sum / s.n : 0 })),
    calm: calm / total, n: total
  };
}

$("load-wind-data").addEventListener("click", async () => {
  const status = $("wind-data-status");
  const lat = Number($("latitude").value), lng = Number($("longitude").value);
  const start = $("wind-start-date").value, end = $("wind-end-date").value;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    status.textContent = "Set a valid site location before loading wind data.";
    status.className = "location-status error";
    return;
  }
  if (!start || !end || start > end) {
    status.textContent = "Choose a valid historical date range.";
    status.className = "location-status error";
    return;
  }
  status.textContent = "Loading historical wind data…";
  status.className = "location-status";

  const url = new URL("https://archive-api.open-meteo.com/v1/archive");
  url.searchParams.set("latitude", lat);
  url.searchParams.set("longitude", lng);
  url.searchParams.set("start_date", start);
  url.searchParams.set("end_date", end);
  url.searchParams.set("hourly", "wind_speed_10m,wind_direction_10m");
  url.searchParams.set("wind_speed_unit", "ms");
  url.searchParams.set("timezone", "auto");

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("request failed");
    const d = await res.json();
    const t = d.hourly?.time || [], sp = d.hourly?.wind_speed_10m || [], di = d.hourly?.wind_direction_10m || [];
    const rose = buildWindRose(t.map((_, i) => ({ speed: sp[i], dir: di[i] })));
    if (!rose) {
      status.textContent = "No usable wind observations were returned for this period.";
      status.className = "location-status error";
      return;
    }
    windRose = rose;
    // Show the dominant sector in the manual controls (does not clear the rose).
    const top = rose.sectors.reduce((a, s, k) => (s.w > rose.sectors[a].w ? k : a), 0);
    $("wind-dir").value = Math.round(top * 22.5) % 360;
    $("wind-speed").value = Math.min(10, Math.max(0.3, rose.sectors[top].u || 1)).toFixed(1);
    status.innerHTML = `<strong>Wind rose built</strong><br>${rose.n} hourly values (gridded reanalysis, not on-site measurements).<br>
      Most frequent direction: ${windDirectionName(top * 22.5)} (${(rose.sectors[top].w * 100).toFixed(0)}% of hours).<br>
      Calm hours (<${CALM} m/s): ${(rose.calm * 100).toFixed(0)}%.<br>Moving the wind sliders switches back to manual wind.`;
    status.className = "location-status success";
    schedule();
  } catch (e) {
    status.textContent = "Could not load historical wind data. Check the date range and try again.";
    status.className = "location-status error";
  }
});


// ---------- Place search (OpenStreetMap Nominatim; runs only when the user searches) ----------
const searchInput = $("place-search"), searchResults = $("search-results");
function showSearchMessage(text) {
  searchResults.innerHTML = "";
  const li = document.createElement("li"); li.className = "muted"; li.textContent = text;
  searchResults.appendChild(li);
}
async function searchPlace() {
  const q = searchInput.value.trim();
  if (!q) return;
  const coords = q.match(/^(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)$/);
  if (coords) {
    $("latitude").value = coords[1]; $("longitude").value = coords[2];
    setSiteLocation(coords[1], coords[2]);
    searchResults.innerHTML = "";
    return;
  }
  showSearchMessage("Searching…");
  try {
    const res = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&q=" + encodeURIComponent(q));
    if (!res.ok) throw new Error("search failed");
    const items = await res.json();
    if (!items.length) { showSearchMessage("No places found. Try a more specific name, or enter coordinates."); return; }
    searchResults.innerHTML = "";
    items.forEach(it => {
      const li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.textContent = it.display_name;
      b.addEventListener("click", () => {
        $("latitude").value = (+it.lat).toFixed(6); $("longitude").value = (+it.lon).toFixed(6);
        setSiteLocation(it.lat, it.lon, 17);
        searchResults.innerHTML = ""; searchInput.value = it.display_name.split(",")[0];
      });
      li.appendChild(b); searchResults.appendChild(li);
    });
  } catch (e) {
    showSearchMessage("Search failed. Check your connection or enter coordinates under Site location.");
  }
}
if (searchInput) {
  $("search-btn").addEventListener("click", searchPlace);
  searchInput.addEventListener("keydown", e => { if (e.key === "Enter") searchPlace(); });
  document.addEventListener("click", e => { if (!e.target.closest(".search")) searchResults.innerHTML = ""; });
}

// ---------- Sensor placement optimiser ----------
// Greedy search: each sensor goes where it adds the most "margin" across the wind conditions,
// scoring each condition as min(1, concentration / (3 x threshold)). Source = the dragged pin.
const fromXY = p => ({ lat: origin.lat + p.y / 111132, lng: origin.lng + p.x / (111320 * Math.cos(origin.lat * D2R)) });

function optimiseSensors() {
  const status = $("optimise-status");
  const thr = +$("threshold").value, cls = $("stability").value;
  const { conds } = buildConditions();
  const srcs = getSources();
  if (!conds.length || srcs.every(s => s.rate <= 0)) {
    status.textContent = "Set at least one source rate above 0 and a wind speed of at least 1 m/s first.";
    status.className = "location-status error";
    return;
  }
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const score = sens => mean(srcs.map(s => detectableFraction(s, sens, conds, cls, s.rate, thr)));
  const before = score(sensors.map(m => toXY(m.getLatLng())));
  const bnd = map.getBounds(), sw = toXY(bnd.getSouthWest()), ne = toXY(bnd.getNorthEast());
  const STEP = 20, RADIUS = 500, MIN_SOURCE = 25, MIN_SPACING = 30, target = 3 * thr;
  const cands = [];
  for (let x = sw.x; x <= ne.x; x += STEP) {
    for (let y = sw.y; y <= ne.y; y += STEP) {
      const d = Math.min(...srcs.map(s => Math.hypot(x - s.x, y - s.y)));
      if (d < MIN_SOURCE || d > RADIUS) continue;
      cands.push({ x, y, d, v: srcs.map(s => conds.map(c => unitMax(s, [{ x, y }], c, cls) * s.rate)) });
    }
  }
  const best = srcs.map(() => conds.map(() => 0)), chosen = [];
  for (let n = 0; n < sensors.length; n++) {
    let top = null, topJ = -Infinity;
    for (const c of cands) {
      if (chosen.some(p => Math.hypot(p.x - c.x, p.y - c.y) < MIN_SPACING)) continue;
      let J = 0;
      for (let j = 0; j < srcs.length; j++)
        for (let i = 0; i < conds.length; i++)
          J += conds[i].w * Math.min(1, Math.max(best[j][i], c.v[j][i]) / target) / srcs.length;
      J -= 1e-4 * c.d / RADIUS; // tie-break: prefer positions closer to a source
      if (J > topJ) { topJ = J; top = c; }
    }
    if (!top) break;
    chosen.push(top);
    top.v.forEach((row, j) => row.forEach((v, i) => { best[j][i] = Math.max(best[j][i], v); }));
  }
  if (!chosen.length) {
    status.textContent = "No valid positions found inside the visible map. Zoom out and try again.";
    status.className = "location-status error";
    return;
  }
  chosen.forEach((p, i) => { const ll = fromXY(p); sensors[i].setLatLng([ll.lat, ll.lng]); });
  const after = score(sensors.map(m => toXY(m.getLatLng())));
  status.textContent = `Placed ${chosen.length} sensors. Average time each source is detectable on its own: ${(before * 100).toFixed(0)}% → ${(after * 100).toFixed(0)}%. Optimised for the source pins, within 500 m of a source and the visible map.`;
  status.className = "location-status success";
  update();
}
if ($("optimise")) $("optimise").addEventListener("click", optimiseSensors);

$("year").textContent = new Date().getFullYear();
update();
