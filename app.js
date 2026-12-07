const map=L.map('map',{crs:L.CRS.Simple,minZoom:-1}).setView([250,250],0);
const bounds=[[0,0],[500,500]];
L.rectangle(bounds,{color:'#7d9b90',fillColor:'#eaf2ee',fillOpacity:.55,weight:1}).addTo(map);

const source=L.marker([350,180],{draggable:true}).addTo(map);
const sensorPositions=[[120,120],[220,330],[400,260],[150,420]];
const sensors=sensorPositions.map(p=>L.marker(p,{draggable:true}).addTo(map));

function updateLabels(){
 document.getElementById('wind-dir-value').textContent=document.getElementById('wind-dir').value+'\u00b0';
 document.getElementById('wind-speed-value').textContent=Number(document.getElementById('wind-speed').value).toFixed(1)+' m/s';
 document.getElementById('hours-value').textContent=document.getElementById('hours').value+' hours';
 document.getElementById('rate-value').textContent=document.getElementById('rate').value+' kg/h';
}
document.querySelectorAll('input').forEach(i=>i.addEventListener('input',updateLabels));
updateLabels();

document.getElementById('run').addEventListener('click',async()=>{
 const body={
  wind_direction_deg:+document.getElementById('wind-dir').value,
  wind_speed_ms:+document.getElementById('wind-speed').value,
  monitoring_hours:+document.getElementById('hours').value,
  source_x:source.getLatLng().lat,
  source_y:source.getLatLng().lng,
  source_rate_kg_h:+document.getElementById('rate').value,
  sensors:sensors.map(s=>{const p=s.getLatLng();return{x:p.lat,y:p.lng}})
 };
 const results=document.getElementById('results');
 results.innerHTML='<h2>Results</h2><p>Running demonstration analysis…</p>';
 try{
  const r=await fetch('http://localhost:8000/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!r.ok) throw new Error('Analysis request failed');
  const d=await r.json();
  if(window.areaLayer) map.removeLayer(window.areaLayer);
  window.areaLayer=L.circle([d.likely_source_area.center[0],d.likely_source_area.center[1]],{radius:d.likely_source_area.radius_m,color:d.detectable?'#c2410c':'#64748b',fillColor:d.detectable?'#fdba74':'#cbd5e1',fillOpacity:.35}).addTo(map);
  results.innerHTML=`<h2>Results</h2>
   <div class="metric"><strong>Detection assessment</strong><span>${d.detectable?'Likely detectable':'Not reliably detectable'}</span></div>
   <div class="metric"><strong>Confidence</strong><span>${d.confidence}</span></div>
   <div class="metric"><strong>Estimated emission rate</strong><span>${d.estimated_rate_kg_h} kg/h</span></div>
   <div class="metric"><strong>Uncertainty range</strong><span>${d.uncertainty_kg_h[0]}–${d.uncertainty_kg_h[1]} kg/h</span></div>
   <div class="metric"><strong>Downwind sensor coverage</strong><span>${d.sensor_coverage_count} sensor(s)</span></div>
   <p>${d.interpretation}</p>
   <p class="small">Synthetic demonstration output. Production analysis requires site-specific measurements and expert review.</p>`;
 }catch(e){results.innerHTML='<h2>Results</h2><p>Could not complete the analysis. Ensure the local API is running on port 8000.</p>';}
});
