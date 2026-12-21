/* ---------------- flight model ----------------
   Coupled systems: throttle burns fuel (empty tank = glide),
   a living crosswind drifts the airframe and is shown on the
   HUD, windsock and minimap; rings score Perfect/Combo tiers. */
function step(dt){
  if (S.mode==="title"){
    S.t+=dt; S.heading = 0.10*Math.sin(S.t*0.11);
    S.roll = 0.22*Math.sin(S.t*0.11+0.6); S.pitch=0.02;
    S.x += Math.sin(S.heading)*S.speed*dt*0.55;
    S.z += Math.cos(S.heading)*S.speed*dt*0.55;
    S.y = 128 + 14*Math.sin(S.t*0.23);
    if (S.z>1500){ S.z=60; S.x=0; }
    updateParticles(dt); updateStorm(dt);
    return;
  }
  if (S.mode!=="flying") return;
  S.t+=dt; S.elapsed+=dt; S.timeLeft-=dt;
  if (S.msgT>0) S.msgT-=dt;
  if (S.popT>0) S.popT-=dt;
  if (S.flash>0) S.flash=Math.max(0,S.flash-dt*2.2);

  // living wind: slow veer + gusts, harder inside the rain cell
  S.windDir = 2.35 + 0.35*Math.sin(S.t*0.045);
  S.windSpd = 7 + 3.2*Math.sin(S.t*0.13+1.2) + 1.6*Math.sin(S.t*0.47)
            + (S.rain||0)*9;

  let rollIn=0, pitchIn=0;
  if (keys.ArrowLeft||keys.KeyA) rollIn-=1;
  if (keys.ArrowRight||keys.KeyD) rollIn+=1;
  if (keys.ArrowUp) pitchIn+=1;
  if (keys.ArrowDown) pitchIn-=1;
  if (keys.KeyW) pitchIn+=1;
  if (keys.KeyS) pitchIn-=1;
  if (mouseSteer && rollIn===0 && pitchIn===0){
    rollIn = clamp(mouseSteer.x*1.6,-1,1);
    pitchIn = clamp(-mouseSteer.y*1.4,-1,1);
  }
  if (keys.ShiftLeft||keys.ShiftRight||keys.Equal) S.throttle=clamp(S.throttle+dt*0.55,0,1);
  if (keys.ControlLeft||keys.ControlRight||keys.Minus) S.throttle=clamp(S.throttle-dt*0.55,0,1);

  const gust = (S.rain||0)*0.30*Math.sin(S.t*2.6)+((S.rain||0)>0.4?0.14*Math.sin(S.t*7.3):0);
  const targetRoll = rollIn*1.05 + gust;
  S.roll += (targetRoll-S.roll)*Math.min(1,dt*4.2);
  S.pitch = clamp(S.pitch + pitchIn*dt*0.85 - S.pitch*dt*0.35, -0.62, 0.62);
  S.heading += Math.sin(S.roll)*dt*0.62*clamp(S.speed/60,0.5,1.5);

  // fuel burn coupled to throttle; empty tank kills thrust.
  // SPACE boost: burns the boost meter (refilled by magenta
  // boost rings) for a big thrust kick and an FOV surge.
  const boosting = keys.Space && S.boost>0 && S.fuel>0;
  if (boosting){ S.boost=Math.max(0,S.boost-26*dt); S.boostT=0.30; }
  if (S.fuel>0) S.fuel=Math.max(0, S.fuel - Math.pow(S.throttle,1.5)*dt*0.62
                                   - (boosting?dt*1.1:0));
  const thrust = (S.fuel>0 ? S.throttle*46 + (boosting?42:0) : 0);
  const drag = 0.0062*S.speed*S.speed + 2.2;
  S.speed = clamp(S.speed + (thrust-drag-Math.sin(S.pitch)*26)*dt, 0, boosting?152:118);
  const stall = S.speed < 34;
  const liftPitch = stall ? -0.30 : S.pitch;
  S.vspeed = Math.sin(liftPitch)*S.speed - (stall?7:0);
  const prevZ=S.z, prevX=S.x, prevY=S.y;
  // wind drift (windDir is where it blows FROM)
  const wx=-Math.sin(S.windDir)*S.windSpd*0.42, wz=-Math.cos(S.windDir)*S.windSpd*0.42;
  S.x += (Math.sin(S.heading)*Math.cos(S.pitch)*S.speed + wx)*dt;
  S.z += (Math.cos(S.heading)*Math.cos(S.pitch)*S.speed + wz)*dt;
  S.y += S.vspeed*dt;
  if (S.y>620) S.y=620;
  updateParticles(dt); updateStorm(dt);

  // ring check with Perfect / Combo tiers
  if (S.ring<RINGS.length){
    const r=RINGS[S.ring];
    if ((prevZ-r.z)*(S.z-r.z)<=0 && Math.abs(S.z-prevZ)>0.001){
      const f=(r.z-prevZ)/(S.z-prevZ);
      const cx=lerp(prevX,S.x,f), cy=lerp(prevY,S.y,f);
      const d=Math.hypot(cx-r.x, cy-r.y);
      if (d<RING_R){
        const perfect = d<RING_R*0.24;
        const base = perfect?400:(d<RING_R*0.55?250:150);
        S.combo = (S.elapsed-S.lastRingT<26) ? S.combo+1 : 1;
        S.lastRingT=S.elapsed;
        const comboBonus = S.combo>1 ? (S.combo-1)*50 : 0;
        S.score+=base+comboBonus; S.timeLeft+=9; S.ring++;
        S.parts.rings+=perfect?0:base;
        if (perfect) S.parts.perfect+=base;
        S.parts.combo+=comboBonus;
        const isBoost = BOOST_RINGS.includes(S.ring-1);
        if (isBoost) S.boost = Math.min(100, S.boost+45);
        S.popText = isBoost ? "BOOST +45"
                  : perfect ? "PERFECT +"+base
                  : (S.combo>1 ? "COMBO x"+S.combo+"  +"+(base+comboBonus) : "+"+base);
        S.popT=1.5; S.flash=perfect?0.55:0.3;
        ringBurst(r);
        S.msg = S.ring>=RINGS.length ? "All rings! Bring her home to the runway."
              : "Ring "+S.ring+"/"+RINGS.length+"  ·  +9s";
        S.msgT=2.6; chime(true);
      } else if (d<RING_R*2.4){
        S.combo=0;
        S.msg="Missed the ring — circle back!"; S.msgT=2.6; chime(false);
      }
    }
  }

  const ground = terrainHeight(S.x,S.z);
  const onRunway = Math.abs(S.x-RUNWAY.x)<RUNWAY.halfW && S.z>RUNWAY.z0 && S.z<RUNWAY.z1;
  if (S.y <= ground+2.2){
    if (onRunway && Math.abs(S.roll)<0.35 && S.vspeed>-9 && S.speed<86){
      const all = S.ring>=RINGS.length;
      const grease = S.vspeed>-3.5 && Math.abs(S.roll)<0.15;
      S.parts.landing = all?(grease?1000:750):250;
      S.parts.time = all?Math.round(Math.max(0,S.timeLeft))*5:0;
      S.score += S.parts.landing+S.parts.time;
      landingDust(); thud();
      gameOver(all?(grease?"PERFECT FLIGHT":"TOUCHDOWN"):"TOUCHDOWN",
        (all?"Every ring threaded and a greased landing.<br>":"A safe landing.<br>")+
        scoreBreakdown()+"<br>Rings "+S.ring+"/"+RINGS.length+
        " · time "+S.elapsed.toFixed(0)+"s · fuel "+Math.round(S.fuel)+"%");
    } else {
      landingDust(); thud();
      gameOver("CRASHED","The hills win this round.<br>"+scoreBreakdown()+
        "<br>Rings "+S.ring+"/"+RINGS.length+".");
    }
    return;
  }
  if (S.timeLeft<=0){
    gameOver("OUT OF TIME","The clock ran out over the valley.<br>"+
      scoreBreakdown()+"<br>Rings "+S.ring+"/"+RINGS.length+".");
    return;
  }
  if (engGain && !S.muted){
    const eff = S.fuel>0?S.throttle:0;
    engGain.gain.value = 0.02 + eff*0.055;
    engOsc.frequency.value = 62 + eff*66 + S.speed*0.12;
    if (engOsc._sub) engOsc._sub.frequency.value = (62+eff*66)*0.5;
    engFilter.frequency.value = 320 + eff*560;
  } else if (engGain) engGain.gain.value=0;
}
