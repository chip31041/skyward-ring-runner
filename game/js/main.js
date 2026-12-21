/* ---------------- render + main loop ---------------- */
function drawSpeedLines(){
  if (S.mode!=="flying"||S.speed<92) return;
  const a=clamp((S.speed-92)/26,0,1)*0.35;
  ctx.strokeStyle="rgba(255,240,220,"+a+")"; ctx.lineWidth=2; ctx.lineCap="round";
  for(let i=0;i<26;i++){
    const ang=hash2(i,Math.floor(S.t*9))*TAU;
    const r0=Math.min(W,H)*(0.34+hash2(i,3)*0.22);
    const len=26+hash2(i,4)*54;
    const x=W/2+Math.cos(ang)*r0*1.5, y=H/2+Math.sin(ang)*r0;
    ctx.beginPath(); ctx.moveTo(x,y);
    ctx.lineTo(x+Math.cos(ang)*len*1.5,y+Math.sin(ang)*len); ctx.stroke();
  }
}
function render(){
  setupCamera();
  drawSky();
  drawTerrain();
  drawClouds();
  drawParticles();
  if (S.cam==="chase" || S.mode==="title") drawAircraft();
  else drawCockpit();
  drawSpeedLines();
  drawHUD();
  // ring flash
  if (S.flash>0){
    ctx.fillStyle="rgba(255,214,120,"+(S.flash*0.35)+")";
    ctx.fillRect(0,0,W,H);
  }
  // warm grade + vignette
  const grade=ctx.createLinearGradient(0,0,0,H);
  grade.addColorStop(0,"rgba(64,54,120,0.10)");
  grade.addColorStop(0.55,"rgba(255,160,80,0.05)");
  grade.addColorStop(1,"rgba(120,50,40,0.12)");
  ctx.fillStyle=grade; ctx.fillRect(0,0,W,H);
  const v=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.40,W/2,H/2,Math.max(W,H)*0.80);
  v.addColorStop(0,"rgba(0,0,0,0)"); v.addColorStop(1,"rgba(26,14,34,0.38)");
  ctx.fillStyle=v; ctx.fillRect(0,0,W,H);
}
let lastTs=performance.now();
function frame(ts){
  const dt=clamp((ts-lastTs)/1000,0,0.05); lastTs=ts;
  if (!S.freeze) step(dt);
  render();
  requestAnimationFrame(frame);
}

/* Scene presets (also used for the entry screenshots — real
   frames of the game in the states a player reaches, composed
   at golden hour with trails/burst seeded as in live play). */
function seedTrails(n){
  const rx=Math.cos(S.heading), rz=-Math.sin(S.heading);
  for(let i=0;i<n;i++){
    const back=16+i*10;
    for(const s of [-1,1]){
      spawnParticle({ x:S.x-Math.sin(S.heading)*back+rx*16.5*s,
        y:S.y-1.2-i*0.35, z:S.z-Math.cos(S.heading)*back+rz*16.5*s,
        maxLife:2, size:1.15, col:"255,238,220" });
      particles[particles.length-1].life=i/n*0.85;
    }
  }
}
function seedExhaust(n){
  const rx=Math.cos(S.heading), rz=-Math.sin(S.heading);
  for(let i=0;i<n;i++){
    const back=14+i*11;
    spawnParticle({ x:S.x-Math.sin(S.heading)*back+rx*4.5,
      y:S.y-2.6-i*0.55, z:S.z-Math.cos(S.heading)*back+rz*4.5,
      maxLife:2, size:1.5+i*0.14, col:"205,188,176" });
    particles[particles.length-1].life=i/n*0.9;
  }
}
function setScene(name){
  resetFlight(); S.mode="flying";
  document.getElementById("overlay").classList.add("hidden");
  if (name==="chase"){
    S.cam="chase"; S.x=-66; S.y=146; S.z=590; S.heading=0.15;
    S.pitch=0.02; S.roll=0.34; S.speed=72; S.throttle=0.80; S.fuel=86;
    S.score=400; S.ring=0; S.combo=1; S.elapsed=54;
    S.msg="Fly through the golden ring!"; S.msgT=9;
    seedTrails(16); seedExhaust(9);
  } else if (name==="cockpit"){
    S.cam="cockpit"; S.x=118; S.y=160; S.z=1110; S.heading=0.17;
    S.pitch=0.05; S.roll=-0.13; S.speed=72; S.throttle=0.82; S.fuel=78;
    S.score=900; S.ring=1; S.combo=2; S.elapsed=132;
    S.msg="Ring 1/8  ·  +9s"; S.msgT=9;
    S.popText="COMBO x2  +300"; S.popT=1.25;
    ringBurst(RINGS[0]);
    for(const p of particles) p.life=p.maxLife*0.45;
  } else if (name==="runway"){
    S.cam="chase"; S.x=8; S.y=58; S.z=-520; S.heading=0.01;
    S.pitch=-0.045; S.roll=0.06; S.speed=54; S.throttle=0.36; S.fuel=41;
    S.score=2650; S.ring=RINGS.length; S.combo=4; S.elapsed=486;
    S.msg="All rings! Bring her home to the runway."; S.msgT=9;
    seedTrails(10); seedExhaust(6);
  } else if (name==="vista"){
    S.cam="chase"; S.x=-438; S.y=288; S.z=1540; S.heading=0.32;
    S.pitch=0.01; S.roll=0.44; S.speed=84; S.throttle=0.88; S.fuel=69;
    S.score=1400; S.ring=2; S.combo=3; S.elapsed=264;
    S.msg="Ring 2/8  ·  +9s"; S.msgT=9;
    S.popText="PERFECT +400"; S.popT=1.3;
    seedTrails(18); seedExhaust(10);
  }
  S.t=3.7;
}
const params=new URLSearchParams(location.search);
if (params.get("scene")) setScene(params.get("scene"));
if (params.get("freeze")) S.freeze=true;
requestAnimationFrame(frame);

/* Test hook: ?test=1 runs logic assertions and reports in the DOM. */
window.__skyward={ state:S, start:startGame, setScene, step, terrainHeight, RINGS };
if (params.get("test")){
  const out=[];
  const ok=(name,cond)=>out.push((cond?"PASS ":"FAIL ")+name);
  ok("terrain flat at airfield", Math.abs(terrainHeight(0,200))<2);
  ok("river valley below fields", terrainHeight(riverX(1500),1500)<6);
  ok("mountains rise", terrainHeight(1600,1500)>120);
  resetFlight(); S.mode="flying";
  const z0=S.z; for(let i=0;i<120;i++) step(1/60);
  ok("plane advances", S.z>z0+80);
  ok("speed sane", S.speed>30&&S.speed<118);
  // fuel burns with throttle
  resetFlight(); S.mode="flying"; S.throttle=1;
  for(let i=0;i<600;i++) step(1/60);
  ok("fuel burns", S.fuel<94&&S.fuel>80);
  // empty tank kills thrust (speed decays in level flight)
  resetFlight(); S.mode="flying"; S.fuel=0; S.throttle=1; S.speed=80; S.pitch=0; S.y=300;
  for(let i=0;i<300;i++) step(1/60);
  ok("empty tank glides", S.speed<62);
  // wind drifts the airframe sideways
  resetFlight(); S.mode="flying"; S.heading=0; S.roll=0; S.pitch=0; S.y=300;
  const x0=S.x; for(let i=0;i<300;i++) step(1/60);
  ok("wind drift", Math.abs(S.x-x0)>4);
  // perfect ring + combo scoring
  resetFlight(); S.mode="flying";
  S.x=RINGS[0].x; S.y=RINGS[0].y; S.z=RINGS[0].z-40; S.heading=0; S.pitch=0; S.roll=0;
  for(let i=0;i<90 && S.ring===0;i++) step(1/60);
  ok("ring registers", S.ring===1&&S.score>=150);
  ok("perfect tier", S.parts.perfect===400);
  S.x=RINGS[1].x; S.y=RINGS[1].y; S.z=RINGS[1].z-40; S.heading=0; S.pitch=0; S.roll=0;
  for(let i=0;i<90 && S.ring===1;i++) step(1/60);
  ok("combo builds", S.combo===2&&S.parts.combo===50);
  // gentle runway landing ends the game well
  resetFlight(); S.mode="flying";
  S.x=0; S.y=6; S.z=200; S.heading=0; S.pitch=-0.11; S.roll=0; S.speed=48; S.throttle=0.2;
  for(let i=0;i<240 && S.mode==="flying";i++) step(1/60);
  ok("runway landing completes", S.mode==="over"&&S.parts.landing>0);
  // terrain crash
  resetFlight(); S.mode="flying";
  S.x=1500; S.y=terrainHeight(1500,1500)+6; S.z=1500; S.heading=0; S.pitch=-0.4; S.speed=70;
  for(let i=0;i<240 && S.mode==="flying";i++) step(1/60);
  ok("terrain crash ends game", S.mode==="over");
  // dusk clock advances with elapsed time, multiplier follows combo
  ok("dusk clock", duskClock(0)==="18:38" && duskClock(360)==="19:38");
  S.combo=3; ok("score multiplier", scoreMultiplier()===3);
  S.combo=0; ok("multiplier floor", scoreMultiplier()===1);
  // ambient life positions stay finite and airborne
  const bp=balloonPos(BALLOONS[0]);
  ok("balloon drifts", isFinite(bp.x)&&bp.y>250&&bp.y<460);
  ok("villages on river", VILLAGES.every(v=>Math.abs(riverX(v.z))<900));
  const el=document.createElement("pre"); el.id="test-results";
  el.textContent=out.join("\n"); document.body.appendChild(el);
  document.title=out.every(l=>l.startsWith("PASS"))?"TESTS PASS":"TESTS FAIL";
}
