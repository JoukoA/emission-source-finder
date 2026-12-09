:root{
 --ink:#132420; --muted:#516259; --line:#dce6e1; --pale:#f4f8f6;
 --green:#0d6b4f; --green-dark:#094d39; --accent:#c2410c; --blue:#2563eb;
 --radius:16px; --shadow:0 12px 32px rgba(19,36,32,.08);
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:#fff;color:var(--ink);font-family:Inter,system-ui,-apple-system,sans-serif;line-height:1.6;-webkit-font-smoothing:antialiased}
h1,h2,h3{font-family:Sora,Inter,sans-serif;line-height:1.15;margin:0 0 14px}
h1{font-size:clamp(36px,5.4vw,58px);letter-spacing:-.03em}
h2{font-size:clamp(26px,3vw,36px);letter-spacing:-.02em}
h3{font-size:20px}
p{margin:0 0 16px}
a{color:var(--green)}
.container{width:min(1180px,calc(100% - 40px));margin:0 auto}
.eyebrow{font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--green);margin:0 0 10px}
.lede{font-size:clamp(17px,2vw,21px);color:var(--muted);max-width:760px}
.small{font-size:13px;color:var(--muted)}
.button{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border-radius:999px;border:1px solid transparent;font-weight:650;text-decoration:none;transition:.18s;cursor:pointer}
.button.primary{background:var(--green);color:#fff}
.button.primary:hover{background:var(--green-dark)}
.button.secondary{border-color:var(--line);color:var(--ink);background:#fff}
.button.secondary:hover{border-color:var(--green);color:var(--green)}
.button.full{width:100%}

.site-header{position:sticky;top:0;z-index:1000;background:rgba(255,255,255,.92);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.header-inner{display:flex;align-items:center;justify-content:space-between;min-height:70px}
.brand{font-family:Sora,sans-serif;font-weight:700;font-size:21px;color:var(--ink);text-decoration:none;letter-spacing:-.02em}
nav{display:flex;gap:24px}
nav a{color:var(--muted);text-decoration:none;font-weight:550;font-size:15px}
nav a:hover{color:var(--green)}

.hero{padding:88px 0 64px;background:radial-gradient(900px 420px at 82% -10%,rgba(13,107,79,.13),transparent),linear-gradient(180deg,#fff,var(--pale))}
.hero-actions{display:flex;gap:12px;flex-wrap:wrap;margin:26px 0 14px}
.demo-note{font-size:14px;color:var(--muted)}

.intro{padding:76px 0;background:#fff}
.intro-grid{display:grid;grid-template-columns:1.25fr .75fr;gap:48px;align-items:center}
.stat-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.stat{background:var(--pale);border:1px solid var(--line);border-radius:var(--radius);padding:20px}
.stat span{display:block;font-family:Sora,sans-serif;font-size:30px;font-weight:700;color:var(--green)}
.stat p{margin:6px 0 0;font-size:14px;color:var(--muted)}

.explorer{padding:72px 0;background:var(--pale);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.section-head{max-width:760px;margin-bottom:32px}
.explorer-grid{display:grid;grid-template-columns:330px minmax(0,1fr);gap:20px}
.panel{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:22px;box-shadow:var(--shadow)}
.controls h3,.results h3{margin-top:0}
.control{margin-bottom:18px}
.control label{display:block;font-size:14px;font-weight:650;margin-bottom:8px}
input[type=range]{width:100%;accent-color:var(--green)}
input[type=number],input[type=date]{width:100%;padding:11px 12px;border:1px solid var(--line);border-radius:10px;font:inherit;color:var(--ink)}

.location-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}
.location-actions .button{min-height:42px;padding:0 12px;font-size:14px}
.location-status{font-size:13px;color:var(--muted);background:var(--pale);border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:0 0 22px}
.location-status.success{border-color:#9fd3bd;color:#0b5c43}
.location-status.error{border-color:#f3b4a3;color:#a63a12}

.compass{display:flex;align-items:center;gap:18px;margin-bottom:10px}
.dial{position:relative;width:96px;height:96px;border-radius:50%;background:conic-gradient(from 0deg,#eef4f1 0 360deg);border:1px solid var(--line);flex:none}
.dial span{position:absolute;font-size:10px;font-weight:750;color:var(--muted)}
.north{top:5px;left:50%;transform:translateX(-50%)}
.east{right:7px;top:50%;transform:translateY(-50%)}
.south{bottom:5px;left:50%;transform:translateX(-50%)}
.west{left:7px;top:50%;transform:translateY(-50%)}
.arrow{position:absolute;inset:12px;color:var(--green);transition:transform .12s linear}
.arrow svg{width:100%;height:100%}
.compass-readout strong{display:block;font-family:Sora,sans-serif;font-size:22px}
.compass-readout span{font-size:13px;color:var(--muted)}

.map-wrap{position:relative}
#map{height:660px;border-radius:var(--radius);border:1px solid var(--line);box-shadow:var(--shadow)}
.map-legend{position:absolute;left:16px;bottom:16px;z-index:800;display:flex;flex-wrap:wrap;gap:14px;background:rgba(255,255,255,.94);border:1px solid var(--line);border-radius:12px;padding:10px 14px;font-size:12px;font-weight:600}
.dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}
.dot.source{background:var(--accent)}
.dot.sensor{background:var(--blue)}
.dot.area{background:#fdba74}

.results{min-height:300px}
.metric{margin:14px 0;padding:14px;background:var(--pale);border:1px solid var(--line);border-radius:12px}
.metric strong{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.07em;color:var(--muted)}
.metric span{display:block;margin-top:4px;font-family:Sora,sans-serif;font-size:22px;font-weight:700}
.results p:last-child{margin-bottom:0}

.method{padding:80px 0}
.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.card{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:24px}
.card h3{font-size:18px}
.card p{margin:0;color:var(--muted);font-size:15px}

.limitations{padding:72px 0;background:var(--pale);border-top:1px solid var(--line)}
.limit-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.limit-grid h3{font-size:17px}
.limit-grid p{font-size:14px;color:var(--muted)}

.cta{padding:80px 0;background:linear-gradient(120deg,var(--green-dark),var(--green));color:#fff}
.cta h2{color:#fff}
.cta p{color:rgba(255,255,255,.84);max-width:640px}
.cta-inner{display:flex;align-items:center;justify-content:space-between;gap:32px}
.cta .button.primary{background:#fff;color:var(--green-dark)}
.cta .button.primary:hover{filter:brightness(.95)}

.site-footer{padding:28px 0;border-top:1px solid var(--line);background:#fff}
.footer-inner{display:flex;justify-content:space-between;gap:16px;font-size:14px;color:var(--muted)}

@media(max-width:1000px){
 .intro-grid,.explorer-grid{grid-template-columns:1fr}
 .cards,.limit-grid{grid-template-columns:1fr 1fr}
 .cta-inner{flex-direction:column;align-items:flex-start}
 nav{display:none}
 #map{height:520px}
}
@media(max-width:620px){
 .cards,.limit-grid,.stat-grid{grid-template-columns:1fr}
 .hero{padding:64px 0 48px}
 .compass{justify-content:center}
 #map{height:450px}
 .footer-inner{flex-direction:column}
}

.source-marker{background:transparent;border:0}
.source-pin{width:38px;height:48px;filter:drop-shadow(0 3px 5px rgba(0,0,0,.28));cursor:grab;pointer-events:auto}
.source-pin:active{cursor:grabbing}
.source-pin svg{width:100%;height:100%;display:block}
.source-tooltip{background:#c2410c;border:0;color:#fff;font-weight:650;font-size:12px;padding:5px 9px;border-radius:7px;box-shadow:none}
.source-tooltip::before{border-top-color:#c2410c}

.sensor-marker{background:transparent;border:0}
.sensor-pin{width:26px;height:26px;border-radius:50%;background:var(--blue);color:#fff;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;cursor:grab}
select{width:100%;padding:11px 12px;border:1px solid var(--line);border-radius:10px;font:inherit;color:var(--ink);background:#fff}
.metric .sub{display:block;margin-top:2px;font-size:12px;font-style:normal;color:var(--muted)}
.dot.area{background:rgba(194,65,12,.55)}
