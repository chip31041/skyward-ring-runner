"use strict";
/* ============================================================
   SKYWARD — Ring Runner (3.0 dusk edition)
   A complete original flight game. No network, no external
   assets: terrain, aircraft, instruments and sound are all
   generated in code. Cinematic low-poly art direction: warm
   low sun, triangle-lit terrain, sprite cumulus, particles.
   ============================================================ */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let W = 0, H = 0, DPR = 1;
function resize(){
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener("resize", resize); resize();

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
const FOG = [242,196,152];                      // warm haze

/* ---------------- world ---------------- */
const RUNWAY = { x:0, z0:-120, z1:520, halfW:23 };
function riverX(z){ return 420*Math.sin(z*0.00085) + 260*Math.sin(z*0.00031+1.7) + 180; }
function terrainHeight(x,z){
  let h = 14*Math.sin(x*0.0016)*Math.cos(z*0.0013)
        + 22*smoothNoise(x*0.0011+7, z*0.0011+3)
        + 8*smoothNoise(x*0.004, z*0.004);
  const ax = Math.abs(x);
  if (ax > 850) h += (ax-850)*0.16 + 60*smoothNoise(x*0.0009, z*0.0009+9);
  if (z > 3400) h += (z-3400)*0.10;
  if (z < -900) h += (-900-z)*0.08;
  const rd = Math.abs(x - riverX(z));
  if (rd < 130) h = lerp(-3, h, clamp((rd-38)/92,0,1));
  const inField = clamp(1-Math.max(Math.abs(x)/260, Math.abs(z-200)/620),0,1);
  h = lerp(h, 0, Math.min(1, inField*1.6));
  return h;
}
const RINGS = [
  {x:0,    y:125, z:980},  {x:230,  y:170, z:1520}, {x:-240, y:215, z:2080},
  {x:-60,  y:150, z:2660}, {x:300,  y:240, z:3240}, {x:60,   y:180, z:3820},
  {x:-320, y:260, z:4400}, {x:0,    y:150, z:4980}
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
  parts:{rings:0,perfect:0,combo:0,landing:0,time:0}
};
function resetFlight(){
  S.x=0; S.y=118; S.z=60; S.heading=0.02; S.pitch=0.04; S.roll=0;
  S.speed=62; S.throttle=0.74; S.vspeed=0;
  S.score=0; S.ring=0; S.timeLeft=120; S.elapsed=0; S.landed=false;
  S.fuel=100; S.combo=0; S.lastRingT=-99; S.popText=""; S.popT=0; S.flash=0;
  S.parts={rings:0,perfect:0,combo:0,landing:0,time:0};
  particles.length=0;
  S.msg="Fly through the golden ring!"; S.msgT=4;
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
    const r=clamp(p.size*pr.s*(1+p.life*1.1),0.6,9);
    ctx.beginPath(); ctx.arc(pr.x,pr.y,r,0,TAU);
    ctx.fillStyle="rgba("+p.col+","+(0.38*fade)+")"; ctx.fill();
  }
}
