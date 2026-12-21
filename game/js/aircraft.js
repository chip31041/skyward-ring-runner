/* ---------------- the aircraft (chase view) ----------------
   Golden-hour hero tourer, seen from behind-above: tapered
   fuselage with a specular spine streak, swept dihedral wing
   with chordwise airfoil shading, bubble canopy with sunset
   reflection and pilot, full fin + tailplane, blurred 3-blade
   prop disc, cream/crimson/gold livery carried nose to tail,
   warm rim light from the sun side, cool fill opposite. */
function drawAircraft(){
  // planform shadow on the ground, offset away from the sun
  const gy=terrainHeight(S.x,S.z), alt=S.y-gy;
  if (alt<300){
    const sh=Math.sin(S.heading), ch=Math.cos(S.heading);
    const ox=-SUN[0]*alt*0.55, oz=-SUN[2]*alt*0.55;
    const local=[[0,17],[3.2,7],[18,0],[18,-3.4],[4.2,-4.5],[2.6,-12],[6.5,-16.5],
                 [6.5,-18.5],[-6.5,-18.5],[-6.5,-16.5],[-2.6,-12],[-4.2,-4.5],
                 [-18,-3.4],[-18,0],[-3.2,7]];
    const pts=[]; let ok=true;
    for(const [lx,lz] of local){
      const wx=S.x+ox+lx*ch+lz*sh, wz=S.z+oz-lx*sh+lz*ch;
      const p=project(wx,terrainHeight(wx,wz)+0.5,wz);
      if(!p){ ok=false; break; }
      pts.push(p);
    }
    if (ok){
      ctx.save();
      ctx.shadowColor="rgba(24,22,48,0.55)"; ctx.shadowBlur=16;
      poly(pts,"rgba(24,22,48,"+clamp(0.40-alt/850,0.06,0.40)+")");
      ctx.restore();
    }
  }
  const cx=W*0.44, cy=H*0.805, u=Math.min(W,H)/552;
  ctx.save(); ctx.translate(cx,cy); ctx.rotate(S.roll*0.82);
  ctx.scale(u,u);
  ctx.translate(0,Math.sin(S.t*7)*1.0);
  const CREAM="#fdf3da", CRIM="#c62b32", CRIM_D="#8e1c22", GOLD="#e8a83e",
        INK="rgba(96,62,40,0.45)";

  /* ---------- tailplane (behind fuselage) ---------- */
  const tailPath=(dy)=>{ ctx.beginPath();
    ctx.moveTo(-110,60+dy);
    ctx.quadraticCurveTo(-110,50+dy,-97,48+dy);   // rounded left tip
    ctx.quadraticCurveTo(-48,41+dy,-16,42+dy);
    ctx.lineTo(16,42+dy);
    ctx.quadraticCurveTo(48,41+dy,97,48+dy);
    ctx.quadraticCurveTo(110,50+dy,110,60+dy);
    ctx.quadraticCurveTo(62,66+dy,0,65+dy);
    ctx.quadraticCurveTo(-62,66+dy,-110,60+dy);
    ctx.closePath(); };
  let g=ctx.createLinearGradient(-110,0,110,0);
  g.addColorStop(0,CRIM_D); g.addColorStop(0.5,"#b7a37e"); g.addColorStop(1,CRIM_D);
  ctx.fillStyle=g; tailPath(5); ctx.fill();              // thickness
  g=ctx.createLinearGradient(0,40,0,68);
  g.addColorStop(0,"#fffaf0"); g.addColorStop(0.55,CREAM); g.addColorStop(1,"#d9c49c");
  ctx.fillStyle=g; tailPath(0); ctx.fill();
  ctx.save(); tailPath(0); ctx.clip();
  g=ctx.createLinearGradient(-110,0,110,0);               // spanwise sun wash
  g.addColorStop(0,"rgba(70,80,120,0.20)"); g.addColorStop(0.55,"rgba(255,190,110,0.05)");
  g.addColorStop(1,"rgba(255,170,90,0.30)");
  ctx.fillStyle=g; ctx.fillRect(-112,38,224,32);
  ctx.fillStyle=CRIM;                                     // tip caps + gold pinstripe
  ctx.fillRect(-112,38,27,32); ctx.fillRect(85,38,27,32);
  ctx.fillStyle=GOLD; ctx.fillRect(-85,38,2.4,32); ctx.fillRect(82.6,38,2.4,32);
  ctx.strokeStyle=INK; ctx.lineWidth=1.1;                 // elevator hinge + trim tab
  ctx.beginPath();
  ctx.moveTo(-101,58); ctx.quadraticCurveTo(0,63,101,58);
  ctx.moveTo(34,60); ctx.lineTo(34,65); ctx.moveTo(58,60.5); ctx.lineTo(58,65);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle=INK; ctx.lineWidth=1.2; tailPath(0); ctx.stroke();

  /* ---------- main wing: swept, tapered, dihedral ---------- */
  // planform points (leading edge y at root -16, tip raised by dihedral)
  const wingPath=(dy)=>{ ctx.beginPath();
    ctx.moveTo(-238,-2+dy);                               // left tip leading
    ctx.quadraticCurveTo(-240,8+dy,-228,13+dy);           // rounded tip
    ctx.quadraticCurveTo(-150,22+dy,-36,24+dy);           // trailing edge to root
    ctx.lineTo(36,24+dy);
    ctx.quadraticCurveTo(150,22+dy,228,13+dy);
    ctx.quadraticCurveTo(240,8+dy,238,-2+dy);
    ctx.quadraticCurveTo(150,-14+dy,36,-16+dy);           // leading edge sweep
    ctx.lineTo(-36,-16+dy);
    ctx.quadraticCurveTo(-150,-14+dy,-238,-2+dy);
    ctx.closePath(); };
  g=ctx.createLinearGradient(-240,0,240,0);               // underside thickness
  g.addColorStop(0,"#5e161c"); g.addColorStop(0.5,"#8a7a5c"); g.addColorStop(1,"#5e161c");
  ctx.fillStyle=g; wingPath(8); ctx.fill();
  g=ctx.createLinearGradient(0,-18,0,26);                 // chordwise airfoil shading
  g.addColorStop(0,"#fff6e2"); g.addColorStop(0.30,"#fdf3da");
  g.addColorStop(0.62,"#f3e2bc"); g.addColorStop(1,"#cdb287");
  ctx.fillStyle=g; wingPath(0); ctx.fill();
  ctx.save(); wingPath(0); ctx.clip();
  g=ctx.createLinearGradient(-240,0,240,0);               // spanwise: cool left, warm sun right
  g.addColorStop(0,"rgba(66,78,122,0.26)"); g.addColorStop(0.42,"rgba(255,255,255,0)");
  g.addColorStop(0.78,"rgba(255,186,104,0.16)"); g.addColorStop(1,"rgba(255,160,80,0.34)");
  ctx.fillStyle=g; ctx.fillRect(-242,-20,484,48);
  // crimson tip caps following the taper, gold pinstripe inboard
  for(const s of [-1,1]){
    ctx.fillStyle=CRIM;
    ctx.beginPath();
    ctx.moveTo(s*240,-4); ctx.lineTo(s*196,-8); ctx.lineTo(s*192,20); ctx.lineTo(s*230,15);
    ctx.quadraticCurveTo(s*242,8,s*240,-4); ctx.closePath(); ctx.fill();
    g=ctx.createLinearGradient(s*196,0,s*240,0);
    g.addColorStop(0,"rgba(255,190,110,0)"); g.addColorStop(1,s>0?"rgba(255,190,110,0.35)":"rgba(40,44,80,0.30)");
    ctx.fillStyle=g; ctx.fillRect(Math.min(s*192,s*242),-12,50,36);
    ctx.strokeStyle=GOLD; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.moveTo(s*194,-8); ctx.lineTo(s*190,20); ctx.stroke();
  }
  // aileron / flap hinge lines + separation ticks
  ctx.strokeStyle=INK; ctx.lineWidth=1.2;
  ctx.beginPath();
  for(const s of [-1,1]){
    ctx.moveTo(s*226,9); ctx.quadraticCurveTo(s*140,16,s*44,18);   // hinge
    ctx.moveTo(s*128,13.5); ctx.lineTo(s*128,21);                  // flap/aileron split
    ctx.moveTo(s*44,18); ctx.lineTo(s*44,24);
  }
  ctx.stroke();
  // chordwise panel lines converging toward the tip + spar line
  ctx.strokeStyle="rgba(110,84,58,0.32)"; ctx.lineWidth=1;
  ctx.beginPath();
  for(const px of [-168,-120,-76,76,120,168]){
    const t=Math.abs(px)/240;
    ctx.moveTo(px,-15+t*11); ctx.lineTo(px+(px<0?4:-4),23-t*7);
  }
  ctx.moveTo(-232,2); ctx.quadraticCurveTo(0,-9,232,2);            // spar
  ctx.stroke();
  // rivet rows along the spar (subtle)
  ctx.fillStyle="rgba(120,92,64,0.40)";
  for(let x=-216;x<=216;x+=18){
    if (Math.abs(x)<40) continue;
    ctx.beginPath(); ctx.arc(x,-4+Math.abs(x)*0.030,1.05,0,TAU); ctx.fill();
  }
  // fuel caps + landing-light lens (right) + registration (right wing)
  for(const s of [-1,1]){
    ctx.strokeStyle="rgba(110,84,58,0.55)"; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.arc(s*92,2,4.6,0,TAU); ctx.stroke();
    ctx.fillStyle="rgba(150,118,80,0.5)";
    ctx.beginPath(); ctx.arc(s*92,2,1.6,0,TAU); ctx.fill();
  }
  g=ctx.createRadialGradient(150,-6,1,150,-6,9);
  g.addColorStop(0,"rgba(255,246,214,0.95)"); g.addColorStop(1,"rgba(255,214,150,0.15)");
  ctx.fillStyle=g;
  ctx.beginPath(); ctx.ellipse(150,-6,8,4.6,-0.06,0,TAU); ctx.fill();
  ctx.save(); ctx.translate(126,15); ctx.rotate(0.035);
  ctx.fillStyle="rgba(122,26,32,0.88)"; ctx.font="800 14px 'Segoe UI',sans-serif";
  ctx.textAlign="center"; ctx.fillText("SW-08",0,0); ctx.restore();
  ctx.restore();
  ctx.strokeStyle=INK; ctx.lineWidth=1.3; wingPath(0); ctx.stroke();
  // sunlit leading edge (brightest on the sun side)
  g=ctx.createLinearGradient(-238,0,238,0);
  g.addColorStop(0,"rgba(255,214,170,0.45)"); g.addColorStop(0.55,"rgba(255,224,180,0.9)");
  g.addColorStop(1,"rgba(255,196,120,1)");
  ctx.strokeStyle=g; ctx.lineWidth=2.8; ctx.lineCap="round";
  ctx.beginPath();
  ctx.moveTo(-236,-1); ctx.quadraticCurveTo(-150,-14,-36,-16); ctx.lineTo(36,-16);
  ctx.quadraticCurveTo(150,-14,236,-1); ctx.stroke();
  // pitot tube under the left wing
  ctx.strokeStyle="rgba(52,58,68,0.9)"; ctx.lineWidth=2.2;
  ctx.beginPath(); ctx.moveTo(-158,14); ctx.lineTo(-164,24); ctx.stroke();

  /* ---------- fuselage: long tapered teardrop ---------- */
  const fusPath=()=>{ ctx.beginPath();
    ctx.moveTo(0,-116);                                   // nose
    ctx.bezierCurveTo(17,-114,26,-100,28,-78);            // cowling
    ctx.bezierCurveTo(29,-52,26,-22,21,4);                // cabin -> waist
    ctx.bezierCurveTo(16,32,10,54,0,66);                  // tail cone
    ctx.bezierCurveTo(-10,54,-16,32,-21,4);
    ctx.bezierCurveTo(-26,-22,-29,-52,-28,-78);
    ctx.bezierCurveTo(-26,-100,-17,-114,0,-116);
    ctx.closePath(); };
  g=ctx.createLinearGradient(-29,0,29,0);                 // round-body shading, sun right
  g.addColorStop(0,"#8d7c60"); g.addColorStop(0.20,"#d9c8a4");
  g.addColorStop(0.44,"#fffaf0"); g.addColorStop(0.66,"#ffedca");
  g.addColorStop(0.86,"#eec493"); g.addColorStop(1,"#b98d5e");
  ctx.fillStyle=g; fusPath(); ctx.fill();
  ctx.save(); fusPath(); ctx.clip();
  // lengthwise tone: warm nose, cooler tail
  g=ctx.createLinearGradient(0,-116,0,66);
  g.addColorStop(0,"rgba(255,176,96,0.20)"); g.addColorStop(0.5,"rgba(255,255,255,0)");
  g.addColorStop(1,"rgba(70,76,118,0.16)");
  ctx.fillStyle=g; ctx.fillRect(-30,-118,60,186);
  // specular spine streak
  g=ctx.createLinearGradient(2,0,16,0);
  g.addColorStop(0,"rgba(255,255,255,0)"); g.addColorStop(0.5,"rgba(255,252,240,0.55)");
  g.addColorStop(1,"rgba(255,255,255,0)");
  ctx.fillStyle=g;
  ctx.beginPath();
  ctx.moveTo(6,-112); ctx.quadraticCurveTo(13,-40,8,40);
  ctx.quadraticCurveTo(6,58,3,64); ctx.quadraticCurveTo(2,0,3,-70);
  ctx.quadraticCurveTo(4,-100,6,-112); ctx.closePath(); ctx.fill();
  // cheatlines sweeping along both flanks, converging at the tail
  for(const s of [-1,1]){
    ctx.fillStyle=CRIM;
    ctx.beginPath();
    ctx.moveTo(s*27,-66);
    ctx.bezierCurveTo(s*27,-30,s*22,6,s*13,38);
    ctx.quadraticCurveTo(s*8,54,s*3,63);
    ctx.quadraticCurveTo(s*9,50,s*15,32);
    ctx.bezierCurveTo(s*21,2,s*23,-32,s*22,-66);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=GOLD; ctx.lineWidth=1.7;
    ctx.beginPath();
    ctx.moveTo(s*21,-66);
    ctx.bezierCurveTo(s*22,-32,s*20,2,s*14,32);
    ctx.quadraticCurveTo(s*9,50,s*3.5,62); ctx.stroke();
  }
  // cowling seam, anti-glare panel, cooling inlets, exhausts
  ctx.strokeStyle="rgba(110,80,54,0.5)"; ctx.lineWidth=1.3;
  ctx.beginPath(); ctx.moveTo(-27,-74); ctx.quadraticCurveTo(0,-68,27,-74); ctx.stroke();
  ctx.fillStyle="rgba(44,46,58,0.85)";                    // anti-glare ahead of canopy
  ctx.beginPath();
  ctx.moveTo(-13,-76); ctx.quadraticCurveTo(0,-80,13,-76);
  ctx.quadraticCurveTo(11,-64,0,-62); ctx.quadraticCurveTo(-11,-64,-13,-76);
  ctx.closePath(); ctx.fill();
  for(const s of [-1,1]){                                 // cowl inlets + exhaust stack
    ctx.fillStyle="#2c2622";
    ctx.beginPath(); ctx.ellipse(s*16,-104,6.4,4.6,s*0.25,0,TAU); ctx.fill();
    ctx.strokeStyle="rgba(255,220,180,0.5)"; ctx.lineWidth=1;
    ctx.beginPath(); ctx.ellipse(s*16,-104,6.4,4.6,s*0.25,Math.PI*1.1,Math.PI*1.9); ctx.stroke();
    ctx.fillStyle="rgba(84,62,48,0.9)";
    ctx.beginPath(); ctx.ellipse(s*26,-70,3.4,7,s*0.18,0,TAU); ctx.fill();
    g=ctx.createLinearGradient(s*20,-66,s*28,-30);        // exhaust staining
    g.addColorStop(0,"rgba(70,54,44,0.34)"); g.addColorStop(1,"rgba(70,54,44,0)");
    ctx.fillStyle=g;
    ctx.beginPath(); ctx.ellipse(s*24,-48,4.4,20,s*0.06,0,TAU); ctx.fill();
  }
  // panel bands + baggage door + handles (subtle)
  ctx.strokeStyle="rgba(120,92,64,0.30)"; ctx.lineWidth=1.1;
  for(const py of [-46,-20,8,32,50]){
    ctx.beginPath(); ctx.moveTo(-28,py); ctx.quadraticCurveTo(0,py+5,28,py); ctx.stroke();
  }
  ctx.strokeStyle="rgba(110,84,58,0.4)";
  ctx.beginPath(); ctx.roundRect(-15,16,13,17,3); ctx.stroke();
  ctx.fillStyle="rgba(90,68,48,0.7)";
  ctx.beginPath(); ctx.arc(-4.5,24,1.5,0,TAU); ctx.fill();
  // wing-root fairing shadow where wing meets fuselage
  g=ctx.createLinearGradient(0,-18,0,26);
  g.addColorStop(0,"rgba(90,64,44,0)"); g.addColorStop(0.5,"rgba(90,64,44,0.20)");
  g.addColorStop(1,"rgba(90,64,44,0)");
  ctx.fillStyle=g; ctx.fillRect(-29,-18,58,44);
  ctx.restore();
  ctx.strokeStyle=INK; ctx.lineWidth=1.3; fusPath(); ctx.stroke();
  // warm rim light down the sun-side contour, cool rim opposite
  ctx.strokeStyle="rgba(255,196,120,0.85)"; ctx.lineWidth=2.2; ctx.lineCap="round";
  ctx.beginPath();
  ctx.moveTo(12,-112); ctx.bezierCurveTo(25,-98,28,-70,25,-30);
  ctx.bezierCurveTo(22,6,15,38,5,60); ctx.stroke();
  ctx.strokeStyle="rgba(150,170,220,0.45)"; ctx.lineWidth=1.8;
  ctx.beginPath();
  ctx.moveTo(-14,-110); ctx.bezierCurveTo(-26,-94,-28,-60,-24,-20);
  ctx.bezierCurveTo(-20,14,-13,42,-4,60); ctx.stroke();

  /* ---------- vertical fin: swept silhouette over the tail cone ---------- */
  const finPath=()=>{ ctx.beginPath();
    ctx.moveTo(-3,58);                                    // base rear
    ctx.quadraticCurveTo(11,56,14,42);                    // rudder trailing edge
    ctx.quadraticCurveTo(16,16,11,-14);                   // up to rounded top
    ctx.quadraticCurveTo(7,-26,-3,-20);                   // top curve
    ctx.quadraticCurveTo(-8,6,-7,34);                     // leading edge sweep down
    ctx.quadraticCurveTo(-6,52,-3,58);
    ctx.closePath(); };
  ctx.save(); ctx.translate(9,0);   // fin offset sun-side: silhouette clears the tail cone
  // dorsal fillet blending fin into the spine
  g=ctx.createLinearGradient(-8,0,10,0);
  g.addColorStop(0,"#cbb287"); g.addColorStop(1,"#e8d3a8");
  ctx.fillStyle=g;
  ctx.beginPath();
  ctx.moveTo(-7,52); ctx.quadraticCurveTo(-7,16,-5,-14);
  ctx.quadraticCurveTo(0,26,2,52); ctx.closePath(); ctx.fill();
  g=ctx.createLinearGradient(-7,0,15,0);
  g.addColorStop(0,CRIM_D); g.addColorStop(0.45,"#e0403e"); g.addColorStop(1,"#ff8a5e");
  ctx.fillStyle=g; finPath(); ctx.fill();
  ctx.save(); finPath(); ctx.clip();
  ctx.fillStyle=CREAM;                                    // cream flash across the top
  ctx.beginPath();
  ctx.moveTo(-9,-4); ctx.quadraticCurveTo(4,-12,17,-8);
  ctx.lineTo(17,-28); ctx.lineTo(-9,-28); ctx.closePath(); ctx.fill();
  ctx.strokeStyle=GOLD; ctx.lineWidth=1.9;
  ctx.beginPath(); ctx.moveTo(-9,-3); ctx.quadraticCurveTo(4,-11,17,-7); ctx.stroke();
  ctx.strokeStyle="rgba(90,20,24,0.55)"; ctx.lineWidth=1.2;   // rudder hinge
  ctx.beginPath(); ctx.moveTo(7,-12); ctx.quadraticCurveTo(8,20,7,54); ctx.stroke();
  g=ctx.createLinearGradient(-7,0,15,0);                  // sun wash
  g.addColorStop(0,"rgba(50,54,96,0.25)"); g.addColorStop(1,"rgba(255,190,110,0.30)");
  ctx.fillStyle=g; ctx.fillRect(-9,-28,27,88);
  ctx.restore();
  ctx.strokeStyle="rgba(96,40,36,0.65)"; ctx.lineWidth=1.2; finPath(); ctx.stroke();
  ctx.save(); ctx.translate(3.5,30); ctx.rotate(Math.PI/2);
  ctx.fillStyle="#fdf3da"; ctx.font="800 10px 'Segoe UI',sans-serif"; ctx.textAlign="center";
  ctx.fillText("SW-08",0,3.5); ctx.restore();
  ctx.restore();

  /* ---------- bubble canopy + pilot ---------- */
  const canPath=()=>{ ctx.beginPath();
    ctx.moveTo(0,-78);
    ctx.bezierCurveTo(13,-76,19,-62,18,-42);
    ctx.bezierCurveTo(17,-26,10,-16,0,-15);
    ctx.bezierCurveTo(-10,-16,-17,-26,-18,-42);
    ctx.bezierCurveTo(-19,-62,-13,-76,0,-78);
    ctx.closePath(); };
  g=ctx.createLinearGradient(-18,-78,18,-14);             // sunset sky reflection
  g.addColorStop(0,"#ffe3b0"); g.addColorStop(0.30,"#c9a8c8");
  g.addColorStop(0.58,"#5e7fb4"); g.addColorStop(1,"#1e3358");
  ctx.fillStyle=g; canPath(); ctx.fill();
  ctx.save(); canPath(); ctx.clip();
  g=ctx.createLinearGradient(0,-78,0,-14);                // warm horizon band
  g.addColorStop(0,"rgba(255,190,110,0)"); g.addColorStop(0.42,"rgba(255,190,110,0.55)");
  g.addColorStop(0.62,"rgba(255,150,90,0.18)"); g.addColorStop(1,"rgba(20,30,60,0.25)");
  ctx.fillStyle=g; ctx.fillRect(-20,-80,40,68);
  // pilot: seat, shoulders, helmet + headset
  ctx.fillStyle="rgba(30,34,52,0.92)";
  ctx.beginPath(); ctx.ellipse(0,-24,10.5,8,0,Math.PI,TAU); ctx.fill();   // shoulders
  ctx.fillStyle="#e8b48c";
  ctx.beginPath(); ctx.arc(0,-38,6.8,0,TAU); ctx.fill();                  // head
  ctx.fillStyle="#31405e";                                                // helmet cap
  ctx.beginPath(); ctx.arc(0,-39.5,7.1,Math.PI*0.95,Math.PI*2.05); ctx.fill();
  ctx.fillStyle="#1c2438";                                                // headset cups
  ctx.beginPath(); ctx.ellipse(-6.8,-37,2.2,3.4,0,0,TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6.8,-37,2.2,3.4,0,0,TAU); ctx.fill();
  ctx.strokeStyle="#1c2438"; ctx.lineWidth=1.6;                           // mic boom
  ctx.beginPath(); ctx.moveTo(6.8,-35); ctx.quadraticCurveTo(5,-30,1.5,-31); ctx.stroke();
  ctx.fillStyle="rgba(255,240,214,0.9)";                                  // scarf flash
  ctx.beginPath(); ctx.ellipse(0,-30.5,4.6,2.2,0,0,TAU); ctx.fill();
  // glass reflections: broad diagonal + sun glint
  ctx.fillStyle="rgba(255,255,255,0.42)";
  ctx.beginPath();
  ctx.moveTo(-16,-78); ctx.lineTo(-5,-78); ctx.lineTo(-13,-16); ctx.lineTo(-19,-18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle="rgba(255,224,180,0.38)";
  ctx.beginPath();
  ctx.moveTo(6,-78); ctx.lineTo(12,-76); ctx.lineTo(4,-16); ctx.lineTo(-1,-16);
  ctx.closePath(); ctx.fill();
  g=ctx.createRadialGradient(11,-66,0.5,11,-66,9);
  g.addColorStop(0,"rgba(255,252,238,0.95)"); g.addColorStop(1,"rgba(255,220,170,0)");
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(11,-66,9,0,TAU); ctx.fill();
  ctx.restore();
  ctx.strokeStyle="rgba(30,38,56,0.9)"; ctx.lineWidth=2.2; canPath(); ctx.stroke();
  ctx.strokeStyle="rgba(30,38,56,0.75)"; ctx.lineWidth=1.8;   // frame pillars + rails
  ctx.beginPath();
  ctx.moveTo(-17,-56); ctx.quadraticCurveTo(0,-50,17,-56);
  ctx.moveTo(0,-78); ctx.quadraticCurveTo(1,-66,0,-56);
  ctx.moveTo(-18,-34); ctx.quadraticCurveTo(0,-28,18,-34);
  ctx.stroke();
  ctx.strokeStyle="rgba(110,84,58,0.5)"; ctx.lineWidth=1.2;   // canopy rails on spine
  ctx.beginPath();
  ctx.moveTo(-14,-14); ctx.lineTo(-11,4); ctx.moveTo(14,-14); ctx.lineTo(11,4);
  ctx.stroke();

  /* ---------- prop disc + spinner ---------- */
  ctx.save(); ctx.translate(0,-117);
  const pg=ctx.createRadialGradient(0,0,6,0,0,84);
  pg.addColorStop(0,"rgba(46,38,34,0.03)");
  pg.addColorStop(0.62,"rgba(56,46,42,0.10)");
  pg.addColorStop(0.88,"rgba(74,58,48,0.26)");
  pg.addColorStop(0.97,"rgba(90,68,52,0.34)");
  pg.addColorStop(1,"rgba(90,68,52,0)");
  ctx.fillStyle=pg;
  ctx.beginPath(); ctx.ellipse(0,0,84,18.5,0,0,TAU); ctx.fill();
  // tip arc catching the sun (right) + faint full rim
  ctx.strokeStyle="rgba(255,222,180,0.20)"; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.ellipse(0,0,82,17.8,0,0,TAU); ctx.stroke();
  ctx.strokeStyle="rgba(255,226,188,0.75)"; ctx.lineWidth=2.4; ctx.lineCap="round";
  ctx.beginPath(); ctx.ellipse(0,0,82,17.8,0,-0.65,0.75); ctx.stroke();
  // three blurred blades with pale tips
  const pa=S.t*40;
  for(let i=0;i<3;i++){
    const a=pa+i*TAU/3, ca=Math.cos(a), sa=Math.sin(a);
    ctx.save(); ctx.rotate(sa*0.10);
    ctx.fillStyle="rgba(42,36,32,"+(0.16+0.26*Math.abs(ca))+")";
    ctx.beginPath();
    ctx.ellipse(ca*42,sa*4.6,42,4.6,sa*0.06,0,TAU); ctx.fill();
    ctx.fillStyle="rgba(246,214,140,"+(0.25+0.45*Math.abs(ca))+")";
    ctx.beginPath();
    ctx.ellipse(ca*76,sa*8.2,8,3.6,sa*0.06,0,TAU); ctx.fill();
    ctx.restore();
  }
  // backplate + elongated spinner cone
  ctx.fillStyle="#3a3430";
  ctx.beginPath(); ctx.ellipse(0,1,13,6,0,0,TAU); ctx.fill();
  g=ctx.createLinearGradient(-10,0,10,0);
  g.addColorStop(0,CRIM_D); g.addColorStop(0.42,"#e0483e");
  g.addColorStop(0.72,"#ff9a62"); g.addColorStop(1,"#a8242c");
  ctx.fillStyle=g;
  ctx.beginPath();
  ctx.moveTo(0,-17);
  ctx.bezierCurveTo(8,-13,10.5,-4,9,3);
  ctx.quadraticCurveTo(0,7,-9,3);
  ctx.bezierCurveTo(-10.5,-4,-8,-13,0,-17);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle="rgba(255,252,240,0.85)";
  ctx.beginPath(); ctx.ellipse(-3.4,-9,2.4,5.4,-0.35,0,TAU); ctx.fill();
  ctx.restore();

  /* ---------- landing gear: faired legs + teardrop spats ---------- */
  for(const s of [-1,1]){
    const sx=s*66;
    g=ctx.createLinearGradient(sx-8,0,sx+8,0);
    g.addColorStop(0,"#a89474"); g.addColorStop(0.5,CREAM); g.addColorStop(1,"#c9a87e");
    ctx.fillStyle=g;                                      // leg fairing
    ctx.beginPath();
    ctx.moveTo(s*44,16); ctx.lineTo(sx-5*s,44); ctx.lineTo(sx+6*s,44); ctx.lineTo(s*56,16);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=INK; ctx.lineWidth=1; ctx.stroke();
    g=ctx.createLinearGradient(sx-13,0,sx+13,0);          // spat
    g.addColorStop(0,CRIM_D); g.addColorStop(0.45,"#e0483e");
    g.addColorStop(0.78,"#ff9a62"); g.addColorStop(1,"#7e1a20");
    ctx.fillStyle=g;
    ctx.beginPath();
    ctx.moveTo(sx,34);
    ctx.bezierCurveTo(sx+12,40,sx+12,60,sx+5,74);
    ctx.quadraticCurveTo(sx,79,sx-5,74);
    ctx.bezierCurveTo(sx-12,60,sx-12,40,sx,34);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle="rgba(96,40,36,0.55)"; ctx.lineWidth=1.1; ctx.stroke();
    ctx.fillStyle=GOLD;                                   // spat pinstripe
    ctx.beginPath(); ctx.ellipse(sx,52,10.6,2.2,0,0,TAU); ctx.fill();
    ctx.fillStyle="rgba(255,238,210,0.65)";               // spat highlight
    ctx.beginPath(); ctx.ellipse(sx-4,48,3,11,0.08,0,TAU); ctx.fill();
    ctx.fillStyle="#14181f";                              // wheel
    ctx.beginPath(); ctx.ellipse(sx,76,6.8,8,0,0,TAU); ctx.fill();
    ctx.fillStyle="#4a505c";
    ctx.beginPath(); ctx.ellipse(sx,76,2.8,3.4,0,0,TAU); ctx.fill();
    // boarding step
    ctx.strokeStyle="rgba(52,58,68,0.9)"; ctx.lineWidth=2.4; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(s*30,30); ctx.lineTo(s*42,38); ctx.stroke();
  }
  // tailwheel
  ctx.strokeStyle="#39434f"; ctx.lineWidth=3.4; ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(0,58); ctx.lineTo(0,68); ctx.stroke();
  ctx.fillStyle="#14181f";
  ctx.beginPath(); ctx.ellipse(0,71,4.2,5.6,0,0,TAU); ctx.fill();

  /* ---------- antenna, beacon, nav lights ---------- */
  ctx.strokeStyle="rgba(40,44,54,0.9)"; ctx.lineWidth=2.4; ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(-9,-8); ctx.lineTo(-11,-24); ctx.stroke();
  ctx.strokeStyle="rgba(40,44,54,0.42)"; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(-11,-24); ctx.quadraticCurveTo(-4,-26,2,-20); ctx.stroke();
  const blink=(S.t%1.2)<0.12;
  if (blink){                                             // fin-top beacon
    const bg=ctx.createRadialGradient(12,-19,1,12,-19,17);
    bg.addColorStop(0,"rgba(255,90,80,0.95)"); bg.addColorStop(1,"rgba(255,60,50,0)");
    ctx.fillStyle=bg; ctx.beginPath(); ctx.arc(12,-19,17,0,TAU); ctx.fill();
  }
  ctx.fillStyle=blink?"#ff6a5a":"#a82c26";
  ctx.beginPath(); ctx.arc(12,-19,3,0,TAU); ctx.fill();
  // condensation sheen over the wing in hard turns
  if (Math.abs(S.roll)>0.30){
    const a=clamp((Math.abs(S.roll)-0.30)*0.9,0,0.42);
    const cg=ctx.createLinearGradient(-210,0,210,0);
    cg.addColorStop(0,"rgba(255,248,238,0)");
    cg.addColorStop(0.5,"rgba(255,248,238,"+a+")");
    cg.addColorStop(1,"rgba(255,248,238,0)");
    ctx.fillStyle=cg;
    ctx.beginPath();
    ctx.moveTo(-214,12); ctx.quadraticCurveTo(0,-22,214,12);
    ctx.quadraticCurveTo(0,2,-214,12); ctx.closePath(); ctx.fill();
  }
  const nav=(x,y,col)=>{
    if (blink){
      const ng=ctx.createRadialGradient(x,y,1,x,y,21);
      ng.addColorStop(0,col); ng.addColorStop(1,"rgba(0,0,0,0)");
      ctx.fillStyle=ng; ctx.beginPath(); ctx.arc(x,y,21,0,TAU); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x,y,4.4,0,TAU); ctx.fillStyle=col; ctx.fill();
    ctx.fillStyle="rgba(255,255,255,0.85)";
    ctx.beginPath(); ctx.arc(x-1.2,y-1.2,1.4,0,TAU); ctx.fill();
  };
  nav(-236,6,blink?"#ff6a5a":"#c23a30");
  nav(236,6,blink?"#6aff96":"#2f9a52");
  if (blink){                                             // tail strobe
    const sg=ctx.createRadialGradient(0,64,1,0,64,18);
    sg.addColorStop(0,"rgba(255,255,255,0.95)"); sg.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(0,64,18,0,TAU); ctx.fill();
  }
  ctx.restore();
}
