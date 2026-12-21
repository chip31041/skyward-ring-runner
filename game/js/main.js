/* ---------------- render + main loop ---------------- */
/* Speed feel, not scratch marks: a few tapered, feathered
   streaks streaming past the periphery from the vanishing
   point, only when genuinely fast or boosting. Each streak
   is a gradient-filled sliver (transparent tail, soft head)
   with its own length/alpha/lifecycle; the centre, the
   aircraft and the HUD corners stay clean. A gentle
   peripheral glow tightens with boost instead of more lines. */
function drawSpeedLines(){
  if (S.mode!=="flying") return;
  const fast=clamp((S.speed-96)/34,0,1);
  const inten=Math.max(fast*0.75, S.boostT>0?0.9:0);
  if (inten<0.04) return;
  const vx=W*0.5, vy=H*0.44;                    // vanishing point
  const R=Math.min(W,H);
  ctx.save();
  ctx.globalCompositeOperation="lighter";
  const N=15;
  for(let i=0;i<N;i++){
    const seed=hash2(i,301), seed2=hash2(i,302), seed3=hash2(i,303);
    // fixed bearing per streak, kept off the top/bottom HUD bands
    let ang=seed*TAU;
    if (Math.abs(Math.sin(ang))>0.86) ang+=0.5;
    const cyc=(seed2+S.t*(0.55+seed3*0.5)*(0.7+inten*0.8))%1;
    const r0=R*(0.40+cyc*0.62);                 // streams outward
    const len=R*(0.10+seed3*0.20)*(0.5+cyc)*(0.6+inten*0.7);
    const fade=Math.sin(cyc*Math.PI);           // born/dies softly
    const a=0.20*inten*fade*(0.45+seed*0.55);
    if (a<0.008) continue;
    const dx=Math.cos(ang), dy=Math.sin(ang)*0.78;
    const x0=vx+dx*r0*1.45, y0=vy+dy*r0;
    const x1=vx+dx*(r0+len)*1.45, y1=vy+dy*(r0+len);
    if (x1<-40||x1>W+40||y1<-40||y1>H+40) continue;
    const wdt=(0.8+seed2*1.7)*(0.5+cyc);
    const px=-dy, py=dx;                        // perpendicular
    const g=ctx.createLinearGradient(x0,y0,x1,y1);
    g.addColorStop(0,"rgba(255,244,224,0)");
    g.addColorStop(0.72,"rgba(255,244,224,"+(a*0.55)+")");
    g.addColorStop(1,"rgba(255,250,238,"+a+")");
    ctx.fillStyle=g;
    ctx.beginPath();
    ctx.moveTo(x0,y0);
    ctx.lineTo(x1+px*wdt,y1+py*wdt);
    ctx.lineTo(x1-px*wdt,y1-py*wdt);
    ctx.closePath(); ctx.fill();
  }
  // peripheral pressure glow while boosting
  if (S.boostT>0){
    const g=ctx.createRadialGradient(vx,vy,R*0.42,vx,vy,R*0.95);
    g.addColorStop(0,"rgba(255,210,160,0)");
    g.addColorStop(1,"rgba(255,196,140,"+(0.10*inten)+")");
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  }
  ctx.restore();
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
  drawWeatherOverlay();
  // warm grade + corner vignette (under the HUD, so glass stays crisp)
  const grade=ctx.createLinearGradient(0,0,0,H);
  grade.addColorStop(0,"rgba(52,46,112,0.08)");
  grade.addColorStop(0.55,"rgba(255,160,80,0.04)");
  grade.addColorStop(1,"rgba(120,50,40,0.09)");
  ctx.fillStyle=grade; ctx.fillRect(0,0,W,H);
  const v=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.34,W/2,H/2,Math.max(W,H)*0.78);
  v.addColorStop(0,"rgba(10,12,20,0)"); v.addColorStop(0.72,"rgba(10,12,20,0.07)");
  v.addColorStop(1,"rgba(10,12,20,0.22)");
  ctx.fillStyle=v; ctx.fillRect(0,0,W,H);
  drawDither(0.16);   // break sky/water gradient banding
  drawHUD();
  // ring flash
  if (S.flash>0){
    ctx.fillStyle="rgba(255,214,120,"+(S.flash*0.35)+")";
    ctx.fillRect(0,0,W,H);
  }
}
let lastTs=performance.now();
function frame(ts){
  const dt=clamp((ts-lastTs)/1000,0,0.05); lastTs=ts;
  const t0=performance.now();
  if (!S.freeze) step(dt);
  render();
  qualityTick(performance.now()-t0);   // adaptive SS from render cost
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
function seedBoost(n){
  const rx=Math.cos(S.heading), rz=-Math.sin(S.heading);
  for(let i=0;i<n;i++){
    const back=13+i*9;
    spawnParticle({ x:S.x-Math.sin(S.heading)*back+(hash2(i,7)-0.5)*4,
      y:S.y-1-i*0.4, z:S.z-Math.cos(S.heading)*back+(hash2(i,8)-0.5)*4,
      vx:-Math.sin(S.heading)*46, vy:-3, vz:-Math.cos(S.heading)*46,
      maxLife:0.7, size:2.6, streak:0.16,
      col:i%2?"255,170,80":"255,220,150", drag:0.4 });
    particles[particles.length-1].life=i/n*0.55;
    for(const sd of [-1,1]){
      spawnParticle({ x:S.x-Math.sin(S.heading)*(i*11)+rx*17.5*sd,
        y:S.y-0.8-i*0.5, z:S.z-Math.cos(S.heading)*(i*11)+rz*17.5*sd,
        maxLife:1.6, size:1.9, col:"255,252,246", drag:0.5 });
      particles[particles.length-1].life=i/n*0.8;
    }
  }
}
function setScene(name){
  resetFlight(); S.mode="flying";
  document.getElementById("overlay").classList.add("hidden");
  if (name==="chase"){
    // low over the bay toward lighthouse + rainbow, rivals ahead,
    // boost lit — the storm-break hero shot
    S.cam="chase"; S.x=520; S.y=168; S.z=1760; S.heading=0.60;
    S.pitch=-0.06; S.roll=0.20; S.speed=104; S.throttle=0.92; S.fuel=82;
    S.score=1150; S.ring=2; S.combo=2; S.elapsed=210; S.boost=68; S.boostT=0.3;
    S.msg="BOOST! Catch the rivals!"; S.msgT=9;
    seedRivals(2.55); seedTrails(16); seedExhaust(9); seedBoost(10); S.t=5.2;
  } else if (name==="cockpit"){
    // inside the rain cell edge: lightning, wet windshield, ring ahead
    S.cam="cockpit"; S.x=560; S.y=205; S.z=1760; S.heading=0.68; // ring 3 centre-upper, terrain visible
    S.pitch=0.04; S.roll=-0.12; S.speed=78; S.throttle=0.85; S.fuel=74;
    S.score=900; S.ring=2; S.combo=2; S.elapsed=168; S.boost=88;
    S.msg="Storm cell ahead — ring 3 through the rain!"; S.msgT=9;
    S.popText="BOOST +45"; S.popT=1.25;
    seedRivals(2.62); S.t=12.66;   // lightning flash window
    updateStorm(0.001);
  } else if (name==="runway"){
    // home over the festival village: fireworks + lanterns
    S.cam="chase"; S.x=10; S.y=58; S.z=-430; S.heading=0.02; // runway markings anchor the shot
    S.pitch=-0.08; S.roll=0.08; S.speed=56; S.throttle=0.38; S.fuel=39;
    S.score=3200; S.ring=RINGS.length; S.combo=4; S.elapsed=540; S.boost=24;
    S.msg="All rings! Bring her home to the runway."; S.msgT=9;
    seedRivals(7.6); seedTrails(10); seedExhaust(6); S.t=2.35;
  } else if (name==="vista"){
    // banked toward the waterfall canyon, mist rainbow, formation
    S.cam="chase"; S.x=-130; S.y=266; S.z=3900; S.heading=-0.60;
    S.pitch=-0.03; S.roll=0.46; S.speed=92; S.throttle=0.90; S.fuel=63;
    S.score=2100; S.ring=6; S.combo=3; S.elapsed=372; S.boost=74; S.boostT=0.3;
    S.msg="Waterfall canyon — ring 7!"; S.msgT=9;
    S.popText="PERFECT +400"; S.popT=1.3;
    seedRivals(6.30); seedTrails(18); seedExhaust(10); seedBoost(10); S.t=4.1;
  }
  updateStorm(0.001);
}
const params=new URLSearchParams(location.search);
if (params.get("scene")) setScene(params.get("scene"));
if (params.get("freeze")) S.freeze=true;
requestAnimationFrame(frame);

/* Test hook: ?test=1 runs logic assertions and reports in the DOM. */
window.__skyward={ state:S, start:startGame, setScene, step, terrainHeight, RINGS,
  quality:QUALITY, cycleQuality, detailLevel };
if (params.get("test")){
  const out=[];
  const ok=(name,cond)=>out.push((cond?"PASS ":"FAIL ")+name);
  ok("terrain flat at airfield", Math.abs(terrainHeight(0,200))<2);
  ok("river valley below fields", terrainHeight(riverX(1500),1500)<6);
  ok("mountains rise", terrainHeight(-1600,1500)>120);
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
  S.x=-1500; S.y=terrainHeight(-1500,1500)+6; S.z=1500; S.heading=0; S.pitch=-0.4; S.speed=70;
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
  // v6 storm-break systems
  ok("bay is sea", terrainHeight(coastX(2450)+500,2450)<0);
  ok("lighthouse on land", terrainHeight(LIGHTHOUSE.x,LIGHTHOUSE.z)>4);
  ok("coast curves", Math.abs(coastX(900)-coastX(2660))>40);
  resetFlight(); S.mode="flying"; seedRivals(2.0);
  const rp=rivalPos(RIVALS[0]);
  ok("rival airborne", isFinite(rp.x)&&rp.y>60&&rp.y<340);
  ok("race position bounds", racePosition()>=1&&racePosition()<=6);
  const wIn=weatherAt(STORM.x,STORM.z), wOut=weatherAt(-600,-400);
  ok("storm rain cell", wIn.rain>0.8&&wOut.rain<0.05&&wIn.label==="RAIN SHOWER");
  resetFlight(); S.mode="flying"; S.boost=80; S.speed=80; S.y=320; keys.Space=true;
  for(let i=0;i<180;i++) step(1/60);
  keys.Space=false;
  ok("boost drains and speeds", S.boost<30&&S.speed>104);
  resetFlight(); S.mode="flying";
  S.x=RINGS[1].x; S.y=RINGS[1].y; S.z=RINGS[1].z-40; S.heading=0.5; S.pitch=0; S.roll=0;
  S.ring=1; S.boost=10;
  for(let i=0;i<120 && S.ring===1;i++) step(1/60);
  ok("boost ring refills", S.ring===2&&S.boost>=50);
  ok("waterfall cliff", WATERFALL.top>150&&terrainHeight(WATERFALL.x-160,WATERFALL.z)>40);
  // v7.2: tiered fall profile + carved channel below the rims
  ok("fall tiers descend", fallProfile(-200)>fallProfile(-56) &&
     fallProfile(-56)>fallProfile(60) && fallProfile(60)>fallProfile(190));
  ok("channel carved below rim",
     terrainHeight(WATERFALL.x+60,WATERFALL.z) <
     terrainHeight(WATERFALL.x+60,WATERFALL.z+190)-40);
  ok("plunge pool low", fallProfile(220)<12 &&
     terrainHeight(WATERFALL.x+252,WATERFALL.z)<26);
  // rolling hills: real relief along a mid-ground transect
  const transect=[]; for(let tx=-700;tx<=700;tx+=70) transect.push(terrainHeight(tx,2600));
  ok("rolling hills relief", Math.max(...transect)-Math.min(...transect)>42);
  ok("rings clear of hills", RINGS.every(r=>terrainHeight(r.x,r.z)<r.y-34));
  // v7.5 render quality: supersampled backing store, adaptive SS
  ok("supersample backing store",
     canvas.width>=W && QUALITY.scale>=1 && QUALITY.ss>=1 && QUALITY.ss<=2);
  const ss0=QUALITY.ss, mode0=QUALITY.mode;
  QUALITY.mode="auto"; QUALITY.ss=2; QUALITY.frames=999; QUALITY.cool=0; QUALITY.emaMs=40;
  qualityTick(40);
  ok("adaptive SS steps down when slow", QUALITY.ss<2);
  QUALITY.ss=1; QUALITY.cool=0; QUALITY.emaMs=2; qualityTick(2);
  ok("adaptive SS steps up with headroom", QUALITY.ss>1);
  QUALITY.ss=ss0; QUALITY.mode=mode0; QUALITY.cool=120; applyQuality();
  ok("detail level follows SS", detailLevel()>=0 && detailLevel()<=2);
  const el=document.createElement("pre"); el.id="test-results";
  el.textContent=out.join("\n"); document.body.appendChild(el);
  document.title=out.every(l=>l.startsWith("PASS"))?"TESTS PASS":"TESTS FAIL";
}
