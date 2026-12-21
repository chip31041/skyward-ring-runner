"use strict";
/* ============================================================
   SKYWARD — Ring Runner (v6 storm-break edition)
   A complete original flight game. No network, no external
   assets: terrain, aircraft, instruments and sound are all
   generated in code. Cinematic low-poly art direction: warm
   low sun, triangle-lit terrain, sprite cumulus, particles.
   ============================================================ */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let W = 0, H = 0, DPR = 1;
/* ---- render quality: DPR + supersampling anti-aliasing ----
   The backing store is CSS size x DPR (cap 2) x SS (supersample
   factor), all drawing stays in logical coords via setTransform,
   and the browser downscales to the CSS box with high-quality
   smoothing — edges, HUD text and gauges come out crisp.
   Modes (?quality= / Q key): auto (default; SS adapts to frame
   time), high (SS locked at ?ss= or 2), off (plain DPR).
   Total scale is capped so huge windows stay affordable. */
const _qp = new URLSearchParams(location.search);
const QUALITY = {
  mode: ["auto","high","off"].includes(_qp.get("quality")) ? _qp.get("quality") : "auto",
  ss: Math.min(2,Math.max(1,parseFloat(_qp.get("ss")) ||
      ((window.devicePixelRatio||1)>=2 ? 1.25 : 1.5))),   // current supersample
  ssMax: Math.min(2,Math.max(1,parseFloat(_qp.get("ss")) || 2)),
  scale: 1, emaMs: 10, cool: 0, frames: 0,
};
function renderScale(){
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const ss = QUALITY.mode==="off" ? 1 : QUALITY.ss;
  // cap total backing pixels (~9.5MP) so 4K windows don't melt
  const pxCap = Math.sqrt(9500000 / Math.max(1, W*H));
  return Math.max(1, Math.min(dpr*ss, 3.2, pxCap));
}
function applyQuality(){
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  QUALITY.scale = renderScale();
  canvas.width = Math.round(W * QUALITY.scale);
  canvas.height = Math.round(H * QUALITY.scale);
  ctx.setTransform(QUALITY.scale, 0, 0, QUALITY.scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if ("textRendering" in ctx) ctx.textRendering = "optimizeLegibility";
}
function resize(){
  W = window.innerWidth; H = window.innerHeight;
  applyQuality();
}
window.addEventListener("resize", resize); resize();
/* Adaptive SS: EMA of frame time; step down fast when slow,
   step back up slowly when there is headroom (auto mode only). */
function qualityTick(frameMs){
  QUALITY.emaMs = QUALITY.emaMs*0.92 + frameMs*0.08;
  QUALITY.frames++;
  if (QUALITY.mode!=="auto" || QUALITY.frames<20) return;
  if (--QUALITY.cool>0) return;
  const steps=[1,1.25,1.5,1.75,2];
  const i=steps.findIndex(s=>s>=QUALITY.ss-0.001);
  if (QUALITY.emaMs>15 && i>0){ QUALITY.ss=steps[i-1]; QUALITY.cool=90; applyQuality(); }
  else if (QUALITY.emaMs<7 && QUALITY.ss<QUALITY.ssMax && i<steps.length-1){
    QUALITY.ss=Math.min(steps[i+1],QUALITY.ssMax); QUALITY.cool=240; applyQuality();
  }
}
function cycleQuality(){
  QUALITY.mode = QUALITY.mode==="auto" ? "high" : QUALITY.mode==="high" ? "off" : "auto";
  if (QUALITY.mode==="high") QUALITY.ss=QUALITY.ssMax;
  if (QUALITY.mode==="auto") QUALITY.ss=DPR>=2?1.25:1.5;
  QUALITY.cool=120; applyQuality();
  S.msg="Quality: "+QUALITY.mode.toUpperCase()+
        (QUALITY.mode==="off"?"":" · supersample "+QUALITY.ss+"x")+
        " · render "+canvas.width+"x"+canvas.height;
  S.msgT=3;
}
/* Detail density follows the supersample factor: at high SS the
   terrain mesh and near-field subdivision get finer. */
function detailLevel(){ return QUALITY.mode==="off" ? 0 : QUALITY.ss>=1.5 ? 2 : 1; }
/* Gradient dither tile: +-1..2 levels of blue-ish noise breaks
   sky/water banding after JPEG/downscale. Pre-rendered once. */
const DITHER = (()=>{
  const c=document.createElement("canvas"); c.width=c.height=128;
  const g=c.getContext("2d"), img=g.createImageData(128,128);
  for(let y=0;y<128;y++) for(let x=0;x<128;x++){
    const i=(y*128+x)*4;
    // Bayer-ish ordered pattern + hash jitter, zero-mean
    const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5][(y%4)*4+(x%4)]/15-0.5;
    const v=128+Math.round((bayer+(hash2(x,y)-0.5)*0.7)*22);
    img.data[i]=img.data[i+1]=img.data[i+2]=v; img.data[i+3]=255;
  }
  g.putImageData(img,0,0); return c;
})();
let _ditherPat=null;
function drawDither(alpha){
  if (!_ditherPat) _ditherPat=ctx.createPattern(DITHER,"repeat");
  ctx.save();
  ctx.globalCompositeOperation="overlay";
  ctx.globalAlpha=alpha;
  ctx.fillStyle=_ditherPat;
  ctx.fillRect(0,0,W,H);
  ctx.restore();
}

const clamp = (v,a,b)=>v<a?a:(v>b?b:v);
const lerp = (a,b,t)=>a+(b-a)*t;
const TAU = Math.PI*2;
function hash2(x,z){ let n = Math.sin(x*127.1+z*311.7)*43758.5453; return n-Math.floor(n); }
function smoothNoise(x,z){
  const xi=Math.floor(x), zi=Math.floor(z), xf=x-xi, zf=z-zi;
  const u=xf*xf*(3-2*xf), v=zf*zf*(3-2*zf);
  return lerp(lerp(hash2(xi,zi),hash2(xi+1,zi),u), lerp(hash2(xi,zi+1),hash2(xi+1,zi+1),u), v);
}
function mix3(a,b,t){ return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]; }

/* Golden-hour sun: low in the east-northeast, one direction
   drives terrain lighting, shadows, fog and sky glow. */
const SUN_BEARING = 0.62;                       // radians, compass-ish
const SUN = (()=>{ const v=[Math.sin(SUN_BEARING),0.34,Math.cos(SUN_BEARING)];
  const l=Math.hypot(v[0],v[1],v[2]); return [v[0]/l,v[1]/l,v[2]/l]; })();
const FOG = [233,179,149];                      // warm haze

/* ---------------- world ---------------- */
const RUNWAY = { x:0, z0:-120, z1:520, halfW:23 };
function riverX(z){ return 420*Math.sin(z*0.00085) + 260*Math.sin(z*0.00031+1.7) + 180; }
/* The valley opens east into a sunset bay: shoreline curves
   with z, headland at the lighthouse, sea beyond. */
function coastX(z){ return 1180 + 230*Math.sin(z*0.00058+0.8) + 90*Math.sin(z*0.0017); }
/* Waterfall canyon, west: a stream pours east off a plateau in
   three tiers — upper plunge, ledge pool, lower plunge, rapids
   — into a plunge pool. The channel profile is shared by the
   heightfield (collision + base mesh), the fine rock mesh and
   the water ribbon, so the fall drapes over real sloped rock
   instead of standing up as a billboard. */
const WATERFALL = { x:-918, z:4380, top:196 };
function sstepC(a,b,v){ const t=clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); }
function fallProfile(dx){            // water surface height vs eastward dx
  if (dx < -150) return 196;
  if (dx < -62)  return lerp(196,134,sstepC(-150,-62,dx));   // upper plunge
  if (dx < 14)   return lerp(134,124,sstepC(-62,14,dx));     // ledge pool
  if (dx < 104)  return lerp(124,38, sstepC(14,104,dx));     // lower plunge
  if (dx < 182)  return lerp(38,9,   sstepC(104,182,dx));    // rapids runout
  return 7;                                                  // plunge pool
}
function fallHalfW(dx){              // channel half-width (z extent)
  return 46 + 26*sstepC(-150,182,dx);
}
function fallRockHeight(x,z){        // massif + carved channel, -1 = absent
  const dx=x-WATERFALL.x, dz=z-WATERFALL.z;
  if (dx<-560||dx>430||Math.abs(dz)>480) return -1;
  const prof=fallProfile(dx), hw=fallHalfW(dx), adz=Math.abs(dz);
  // canyon walls rise either side of the channel, plateau west
  const wall=prof+64+46*smoothNoise(x*0.004+31,z*0.004+7)
             +70*sstepC(-60,-420,dx);
  let h;
  if (adz<hw) h=prof-5;                                   // channel bed
  else h=lerp(prof-5, wall, sstepC(hw,hw+95,adz));        // inner wall slope
  h=lerp(h, 26+40*smoothNoise(x*0.002+3,z*0.002+17),
         sstepC(300,470,adz));                            // outer falloff
  h=lerp(h, 18, sstepC(300,430,dx)*sstepC(150,60,adz));   // pool outlet east
  return h;
}
function terrainHeight(x,z){
  // rolling hills: domain-warped fbm, three octaves — broad
  // swells, mid undulation, fine detail (VoxelSpace-style
  // heightfield, slope-lit in the renderer)
  const warp=smoothNoise(x*0.00055+13,z*0.00055+5);
  let h = 15*Math.sin(x*0.0016)*Math.cos(z*0.0013)
        + 36*smoothNoise(x*0.00105+warp*1.6+7, z*0.00105+3)
        + 14*smoothNoise(x*0.0031+7, z*0.0031+11)
        + 5*smoothNoise(x*0.009, z*0.009);
  if (x < -850) h += (-850-x)*0.17 + 70*smoothNoise(x*0.0009, z*0.0009+9);
  const cx = coastX(z);
  if (x > 780 && x < cx) h += (x-780)*0.055;                 // coastal foothills
  if (z > 3400) h += 52*sstepC(3400,5300,z);   // northern rise, capped
  if (z < -900) h += (-900-z)*0.08;
  const rd = Math.abs(x - riverX(z));
  if (rd < 130) h = lerp(-3, h, clamp((rd-38)/92,0,1));
  const inField = clamp(1-Math.max(Math.abs(x)/260, Math.abs(z-200)/620),0,1);
  h = lerp(h, 0, Math.min(1, inField*1.6));
  // headland bump under the lighthouse, then the shore falls to sea
  const lh = Math.hypot(x-(cx-46), z-2660);
  h += 34*Math.exp(-(lh*lh)/(2*150*150));
  const dSea = x - cx;
  if (dSea > -170){
    const t = clamp((dSea+170)/300, 0, 1), e = t*t*(3-2*t);
    h = lerp(h, -5, e);
  }
  // waterfall massif overrides (carves the channel, raises rims),
  // feathered into the surrounding hills at its borders
  const rock=fallRockHeight(x,z);
  if (rock>=0){
    const dx=x-WATERFALL.x, adz=Math.abs(z-WATERFALL.z);
    const w=sstepC(430,290,dx)*sstepC(-560,-420,dx)*sstepC(480,330,adz);
    h=lerp(h,rock,Math.max(w, rock>h?0.85:0));
  }
  return h;
}
const RINGS = [
  {x:0,    y:125, z:980},  {x:380,  y:170, z:1520}, {x:820,  y:215, z:2080},
  {x:1080, y:185, z:2660}, {x:620,  y:260, z:3240}, {x:-80,  y:210, z:3820},
  {x:-620, y:270, z:4400}, {x:0,    y:150, z:4980}
];
const RING_R = 30;

/* ---------------- state ---------------- */
const S = {
  mode:"title", cam:"chase",
  x:0, y:120, z:120, heading:0.06, pitch:0.03, roll:0.18,
  speed:64, throttle:0.72, vspeed:0,
  score:0, ring:0, timeLeft:120, elapsed:0, msg:"", msgT:0,
  overTitle:"", overText:"", t:0, freeze:false, muted:false, landed:false,
  fuel:100, windDir:2.35, windSpd:7,          // wind from SW, knots-ish
  combo:0, lastRingT:-99, popText:"", popT:0, flash:0,
  boost:55, boostT:0, fovKick:0, rain:0, weather:"CLEAR DUSK", lightning:0,
  parts:{rings:0,perfect:0,combo:0,landing:0,time:0}
};
function resetFlight(){
  S.x=0; S.y=118; S.z=60; S.heading=0.02; S.pitch=0.04; S.roll=0;
  S.speed=62; S.throttle=0.74; S.vspeed=0;
  S.score=0; S.ring=0; S.timeLeft=120; S.elapsed=0; S.landed=false;
  S.fuel=100; S.combo=0; S.lastRingT=-99; S.popText=""; S.popT=0; S.flash=0;
  S.boost=55; S.boostT=0; S.fovKick=0; S.rain=0; S.lightning=0;
  if (typeof seedRivals==="function") seedRivals(0.35);
  S.parts={rings:0,perfect:0,combo:0,landing:0,time:0};
  particles.length=0;
  S.msg="Race the rivals — SPACE to boost!"; S.msgT=4;
}
const keys = {};
let mouseSteer = null;
window.addEventListener("keydown", e=>{
  keys[e.code]=true;
  if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code)) e.preventDefault();
  if (e.code==="Enter" && S.mode!=="flying") startGame();
  if (e.code==="KeyC" && S.mode==="flying") S.cam = S.cam==="chase" ? "cockpit" : "chase";
  if (e.code==="KeyP" && (S.mode==="flying"||S.mode==="paused"))
    S.mode = S.mode==="flying" ? "paused" : "flying";
  if (e.code==="KeyR" && S.mode!=="title") startGame();
  if (e.code==="KeyM") S.muted=!S.muted;
  if (e.code==="KeyQ") cycleQuality();
});
window.addEventListener("keyup", e=>{ keys[e.code]=false; });
canvas.addEventListener("mousemove", e=>{
  mouseSteer = { x:(e.clientX/W-0.5)*2, y:(e.clientY/H-0.5)*2 };
});
canvas.addEventListener("mouseleave", ()=>{ mouseSteer=null; });
canvas.addEventListener("wheel", e=>{
  if (S.mode==="flying") S.throttle = clamp(S.throttle - Math.sign(e.deltaY)*0.06, 0, 1);
},{passive:true});
document.getElementById("startBtn").addEventListener("click", startGame);
function startGame(){
  resetFlight(); S.mode="flying";
  document.getElementById("overlay").classList.add("hidden");
  initAudio();
}
function gameOver(title, text){
  S.mode="over"; S.overTitle=title; S.overText=text;
  const card=document.getElementById("titleCard");
  card.querySelector("h1").textContent=title;
  card.querySelector("h2").textContent="SKYWARD · RING RUNNER";
  card.querySelector("p").innerHTML=text;
  document.getElementById("startBtn").textContent="FLY AGAIN";
  document.getElementById("overlay").classList.remove("hidden");
  stopEngine();
}
/* Dusk deepens as you fly: 18:38 at launch, ~1 game-minute
   per 6 real seconds, shown on the HUD clock. */
function duskClock(elapsed){
  const mins=18*60+38+Math.floor(elapsed/6);
  return String(Math.floor(mins/60)%24).padStart(2,"0")+":"+
         String(mins%60).padStart(2,"0");
}
function scoreMultiplier(){ return Math.max(1,S.combo); }
function scoreBreakdown(){
  const p=S.parts;
  return "Rings <b>"+p.rings+"</b> · Perfect <b>"+p.perfect+"</b> · Combo <b>"+p.combo+
         "</b><br>Landing <b>"+p.landing+"</b> · Time bonus <b>"+p.time+
         "</b> · Total <b>"+S.score+"</b>";
}

/* ---------------- audio (all generated) ---------------- */
let AC=null, engOsc=null, engGain=null, engFilter=null;
function initAudio(){
  if (AC) { if (AC.state==="suspended") AC.resume(); return; }
  try{
    AC = new (window.AudioContext||window.webkitAudioContext)();
    engOsc = AC.createOscillator(); engOsc.type="sawtooth"; engOsc.frequency.value=82;
    const sub = AC.createOscillator(); sub.type="square"; sub.frequency.value=41;
    engFilter = AC.createBiquadFilter(); engFilter.type="lowpass"; engFilter.frequency.value=420;
    engGain = AC.createGain(); engGain.gain.value=0.0;
    const subGain = AC.createGain(); subGain.gain.value=0.5;
    engOsc.connect(engFilter); sub.connect(subGain); subGain.connect(engFilter);
    engFilter.connect(engGain); engGain.connect(AC.destination);
    engOsc.start(); sub.start(); engOsc._sub=sub;
  }catch(e){ AC=null; }
}
function stopEngine(){ if (engGain) engGain.gain.value=0; }
function chime(good){
  if (!AC || S.muted) return;
  const t=AC.currentTime, notes = good ? [880,1318,1760] : [220,174];
  notes.forEach((f,i)=>{
    const o=AC.createOscillator(), g=AC.createGain();
    o.type="sine"; o.frequency.value=f;
    g.gain.setValueAtTime(0.0001,t+i*0.11);
    g.gain.exponentialRampToValueAtTime(0.16,t+i*0.11+0.02);
    g.gain.exponentialRampToValueAtTime(0.0001,t+i*0.11+0.42);
    o.connect(g); g.connect(AC.destination); o.start(t+i*0.11); o.stop(t+i*0.11+0.45);
  });
}
function thud(){
  if (!AC || S.muted) return;
  const t=AC.currentTime, o=AC.createOscillator(), g=AC.createGain();
  o.type="sine"; o.frequency.setValueAtTime(90,t);
  o.frequency.exponentialRampToValueAtTime(34,t+0.4);
  g.gain.setValueAtTime(0.4,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.45);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+0.5);
}

/* ---------------- particles ---------------- */
const particles = [];
const MAX_PARTICLES = 420;
function spawnParticle(p){
  if (particles.length>=MAX_PARTICLES) particles.shift();
  particles.push(Object.assign({life:0,maxLife:1,vx:0,vy:0,vz:0,size:2,
    col:"255,220,150",grav:0,drag:0},p));
}
function ringBurst(r){
  for(let i=0;i<46;i++){
    const a=Math.random()*TAU, sp=14+Math.random()*30;
    spawnParticle({ x:r.x+Math.cos(a)*RING_R*0.9, y:r.y+Math.sin(a)*RING_R*0.9, z:r.z,
      vx:Math.cos(a)*sp, vy:Math.sin(a)*sp-4, vz:(Math.random()-0.5)*16,
      maxLife:0.9+Math.random()*0.7, size:2.4+Math.random()*2.6,
      col:Math.random()<0.6?"255,205,80":"255,240,190", grav:-9, drag:1.4 });
  }
}
function landingDust(){
  for(let i=0;i<34;i++){
    spawnParticle({ x:S.x+(Math.random()-0.5)*16, y:terrainHeight(S.x,S.z)+1.5,
      z:S.z+(Math.random()-0.5)*10,
      vx:(Math.random()-0.5)*22, vy:3+Math.random()*7, vz:-S.speed*0.25+(Math.random()-0.5)*12,
      maxLife:1.1+Math.random()*0.8, size:3+Math.random()*4,
      col:"232,205,170", grav:-2, drag:1.8 });
  }
}
function updateParticles(dt){
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i]; p.life+=dt;
    if (p.life>=p.maxLife){ particles.splice(i,1); continue; }
    const dr=Math.max(0,1-p.drag*dt);
    p.vx*=dr; p.vz*=dr; p.vy=p.vy*dr+p.grav*dt;
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt;
  }
  // wingtip vapour trails, denser in hard turns (condensation)
  if (S.mode==="flying" && S.speed>52){
    const rx=Math.cos(S.heading), rz=-Math.sin(S.heading);
    const hard=Math.abs(S.roll)>0.42;
    for(const s of [-1,1]){
      spawnParticle({ x:S.x+rx*16.5*s, y:S.y-1.2, z:S.z+rz*16.5*s,
        vx:-Math.sin(S.heading)*4, vy:-1.5, vz:-Math.cos(S.heading)*4,
        maxLife:hard?1.25:0.85, size:hard?1.7:1.15, col:"255,238,220", drag:0.6 });
      if (hard) spawnParticle({ x:S.x+rx*9*s, y:S.y+0.6, z:S.z+rz*9*s,
        vx:0, vy:-0.6, vz:0, maxLife:0.7, size:2.1, col:"255,246,232", drag:0.8 });
    }
  }
  // boost: stretched translucent sparks + white wingtip ribbons
  if (S.mode==="flying" && S.boostT>0){
    const rx=Math.cos(S.heading), rz=-Math.sin(S.heading);
    for(let i=0;i<3;i++)
      spawnParticle({ x:S.x-Math.sin(S.heading)*13+(Math.random()-0.5)*3,
        y:S.y-1+(Math.random()-0.5)*3, z:S.z-Math.cos(S.heading)*13+(Math.random()-0.5)*3,
        vx:-Math.sin(S.heading)*46, vy:-3, vz:-Math.cos(S.heading)*46,
        maxLife:0.42+Math.random()*0.25, size:2.6, streak:0.16,
        col:Math.random()<0.5?"255,170,80":"255,220,150", drag:0.4 });
    for(const s of [-1,1])
      spawnParticle({ x:S.x+rx*17.5*s, y:S.y-0.8, z:S.z+rz*17.5*s,
        vx:-Math.sin(S.heading)*7, vy:-1.0, vz:-Math.cos(S.heading)*7,
        maxLife:1.05, size:1.9, col:"255,252,246", drag:0.5 });
  }
  // exhaust puffs under power, heat-grey, drifting back
  if (S.mode==="flying" && S.fuel>0 && S.throttle>0.45 && Math.random()<0.55){
    const rx=Math.cos(S.heading), rz=-Math.sin(S.heading);
    spawnParticle({ x:S.x-Math.sin(S.heading)*10+rx*4.5, y:S.y-2.6,
      z:S.z-Math.cos(S.heading)*10+rz*4.5,
      vx:-Math.sin(S.heading)*9+(Math.random()-0.5)*2, vy:-2.2,
      vz:-Math.cos(S.heading)*9+(Math.random()-0.5)*2,
      maxLife:0.9+Math.random()*0.5, size:1.5, col:"196,178,168", drag:1.1 });
  }
}
function drawParticles(){
  for(const p of particles){
    const pr=project(p.x,p.y,p.z); if(!pr) continue;
    const fade=1-p.life/p.maxLife;
    if (p.streak){ // stretched spark along its velocity
      const q=project(p.x-p.vx*p.streak,p.y-p.vy*p.streak,p.z-p.vz*p.streak);
      if (q){
        ctx.strokeStyle="rgba("+p.col+","+(0.55*fade)+")";
        ctx.lineWidth=clamp(p.size*pr.s*0.55,0.8,4); ctx.lineCap="round";
        ctx.beginPath(); ctx.moveTo(q.x,q.y); ctx.lineTo(pr.x,pr.y); ctx.stroke();
        continue;
      }
    }
    const r=clamp(p.size*pr.s*(1+p.life*1.1),0.6,9);
    ctx.beginPath(); ctx.arc(pr.x,pr.y,r,0,TAU);
    ctx.fillStyle="rgba("+p.col+","+(0.38*fade)+")"; ctx.fill();
  }
}
