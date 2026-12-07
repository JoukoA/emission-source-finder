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

function analyzeScenario(scenario){
 const {windDirection,windSpeed,monitoringHours,sourceRate,source,sensors}=scenario;
 let coverage=0;

 for(const sensor of sensors){
  const dx=sensor.x-source.x;
  const dy=sensor.y-source.y;
  const distance=Math.hypot(dx,dy);
  const bearing=(Math.atan2(dy,dx)*180/Math.PI+360)%360;
  let difference=Math.abs(((bearing-windDirection+180)%360)-180);
  if(distance<350&&difference<75) coverage++;
 }

 let detectable=false;
 let confidence='Low';
 let note='No sensor is sufficiently downwind of the hypothetical source under these wind conditions.';

 if(coverage===0){
  detectable=false;
 }else if(windSpeed<1){
  detectable=coverage>=2;
  confidence='Low';
  note='Wind speed is low, which reduces dispersion-model reliability.';
 }else if(coverage===1){
  detectable=sourceRate>=20;
  confidence='Medium';
  note='Limited downwind coverage; location uncertainty remains high.';
 }else{
  detectable=true;
  confidence=(coverage>=3&&monitoringHours>=24)?'High':'Medium';
  note='Multiple sensors provide useful downwind coverage.';
 }

 const rad=windDirection*Math.PI/180;
 const likelyX=source.x+180*Math.cos(rad);
 const likelyY=source.y+180*Math.sin(rad);
 const radius=35+12*windSpeed;
 const estimated=detectable?sourceRate:0;
 const lower=estimated*(confidence==='High'?0.55:0.35);
 const upper=estimated*(confidence==='High'?1.45:2.1);

 return{
  detectable,confidence,note,coverage,
  estimatedRate:estimated,
  uncertainty:[lower,upper],
  likelySourceArea:{center:[likelyX,likelyY],radius}
 };
}

function renderResults(result){
 const results=document.getElementById('results');
 if(window.areaLayer) map.removeLayer(window.areaLayer);

 window.areaLayer=L.circle(
  [result.likelySourceArea.center[0],result.likelySourceArea.center[1]],
  {
   radius:result.likelySourceArea.radius,
   color:result.detectable?'#c2410c':'#64748b',
   fillColor:result.detectable?'#fdba74':'#cbd5e1',
   fillOpacity:.35
  }
 ).addTo(map);

 results.innerHTML=`
  <h2>Results</h2>
  <div class="metric"><strong>Detection assessment</strong><span>${result.detectable?'Likely detectable':'Not reliably detectable'}</span></div>
  <div class="metric"><strong>Confidence</strong><span>${result.confidence}</span></div>
  <div class="metric"><strong>Estimated emission rate</strong><span>${result.estimatedRate.toFixed(1)} kg/h</span></div>
  <div class="metric"><strong>Uncertainty range</strong><span>${result.uncertainty[0].toFixed(1)}\u2013${result.uncertainty[1].toFixed(1)} kg/h</span></div>
  <div class="metric"><strong>Downwind sensor coverage</strong><span>${result.coverage} sensor(s)</span></div>
  <p>${result.note}</p>
  <p class="small">Synthetic demonstration output. Production analysis requires site-specific measurements and expert review.</p>`;
}

document.getElementById('run').addEventListener('click',()=>{
 const scenario={
  windDirection:+document.getElementById('wind-dir').value,
  windSpeed:+document.getElementById('wind-speed').value,
  monitoringHours:+document.getElementById('hours').value,
  sourceRate:+document.getElementById('rate').value,
  source:{x:source.getLatLng().lat,y:source.getLatLng().lng},
  sensors:sensors.map(s=>{
   const p=s.getLatLng();
   return{x:p.lat,y:p.lng};
  })
 };

 renderResults(analyzeScenario(scenario));
});
