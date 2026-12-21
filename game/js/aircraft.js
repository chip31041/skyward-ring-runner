/* ---------------- the aircraft (chase view) ----------------
   Detailed low-wing tourer: thick wing with lit leading edge,
   segmented fuselage shading, glass canopy with diagonal
   reflection, panel lines, rivets, registration, prop disc,
   glowing nav lights, wing-shaped ground shadow. */
function drawAircraft(){
  // wing-shaped soft shadow, offset away from the sun
  const gy=terrainHeight(S.x,S.z), alt=S.y-gy;
  if (alt<280){
    const sh=Math.sin(S.heading), ch=Math.cos(S.heading);
    const ox=-SUN[0]*alt*0.55, oz=-SUN[2]*alt*0.55;
    const local=[[0,15],[4.5,4],[17,-1],[17,-4.5],[4,-4],[3,-13],[-3,-13],[-4,-4],
                 [-17,-4.5],[-17,-1],[-4.5,4]];
    const pts=[];
    let ok=true;
    for(const [lx,lz] of local){
      const wx=S.x+ox+lx*ch+lz*sh, wz=S.z+oz-lx*sh+lz*ch;
      const p=project(wx,terrainHeight(wx,wz)+0.5,wz);
      if(!p){ ok=false; break; }
      pts.push(p);
    }
    if (ok){
      ctx.save();
      ctx.shadowColor="rgba(24,22,48,0.55)"; ctx.shadowBlur=14;
      poly(pts,"rgba(24,22,48,"+clamp(0.40-alt/800,0.06,0.40)+")");
      ctx.restore();
    }
  }
  const cx=W*0.435, cy=H*0.795, u=Math.min(W,H)/640;
  ctx.save(); ctx.translate(cx,cy); ctx.rotate(S.roll*0.82);
  ctx.scale(u,u);
  ctx.translate(0,Math.sin(S.t*7)*1.0);
  const warm=(c)=>c;
  // tailplane with thickness
  let g=ctx.createLinearGradient(-98,0,98,0);
  g.addColorStop(0,"#8e1c22"); g.addColorStop(0.5,"#d8cbb2"); g.addColorStop(1,"#8e1c22");
  ctx.fillStyle=g;
  ctx.beginPath();
  ctx.moveTo(-98,38); ctx.lineTo(-30,25); ctx.lineTo(30,25); ctx.lineTo(98,38);
  ctx.lineTo(90,52); ctx.lineTo(-90,52); ctx.closePath(); ctx.fill();
  g=ctx.createLinearGradient(-98,0,98,0);
  g.addColorStop(0,"#c62b32"); g.addColorStop(0.5,"#fdf3da"); g.addColorStop(1,"#c62b32");
  ctx.fillStyle=g;
  ctx.beginPath();
  ctx.moveTo(-98,33); ctx.lineTo(-30,19); ctx.lineTo(30,19); ctx.lineTo(98,33);
  ctx.lineTo(90,46); ctx.lineTo(-90,46); ctx.closePath(); ctx.fill();
  ctx.strokeStyle="rgba(110,70,44,0.4)"; ctx.lineWidth=1.2; ctx.stroke();
  // vertical fin + registration
  g=ctx.createLinearGradient(-10,0,16,0);
  g.addColorStop(0,"#9c2028"); g.addColorStop(0.55,"#e0403e"); g.addColorStop(1,"#b3242c");
  ctx.fillStyle=g;
  ctx.beginPath();
  ctx.moveTo(-8,34); ctx.quadraticCurveTo(-11,-36,2,-60);
  ctx.quadraticCurveTo(16,-36,14,34); ctx.closePath(); ctx.fill();
  ctx.fillStyle="#f8ecd2";
  ctx.beginPath(); ctx.moveTo(1,-60); ctx.quadraticCurveTo(14,-36,13,-6);
  ctx.lineTo(2,-6); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.translate(6.5,-24); ctx.rotate(Math.PI/2);
  ctx.fillStyle="#7a1a20"; ctx.font="800 10px 'Segoe UI',sans-serif"; ctx.textAlign="center";
  ctx.fillText("SW-08",0,3); ctx.restore();
  // main wing: underside (thickness) then top surface
  const wingPath=(dy)=>{ ctx.beginPath();
    ctx.moveTo(-222,14+dy); ctx.quadraticCurveTo(-122,-4+dy,-34,0+dy); ctx.lineTo(34,0+dy);
    ctx.quadraticCurveTo(122,-4+dy,222,14+dy); ctx.lineTo(210,33+dy);
    ctx.quadraticCurveTo(112,21+dy,30,23+dy); ctx.lineTo(-30,23+dy);
    ctx.quadraticCurveTo(-112,21+dy,-210,33+dy); ctx.closePath(); };
  g=ctx.createLinearGradient(-222,0,222,0);
  g.addColorStop(0,"#7e1a20"); g.addColorStop(0.5,"#c9b896"); g.addColorStop(1,"#7e1a20");
  ctx.fillStyle=g; wingPath(7); ctx.fill();
  g=ctx.createLinearGradient(-222,0,222,0);
  g.addColorStop(0,"#c62b32"); g.addColorStop(0.15,"#f6e8cc"); g.addColorStop(0.46,"#fffaf0");
  g.addColorStop(0.72,"#ffe9c4"); g.addColorStop(0.86,"#f6e8cc"); g.addColorStop(1,"#d8363c");
  ctx.fillStyle=g; wingPath(0); ctx.fill();
  ctx.strokeStyle="rgba(110,70,44,0.38)"; ctx.lineWidth=1.3; ctx.stroke();
  // sunlit leading edge
  ctx.strokeStyle="rgba(255,214,150,0.95)"; ctx.lineWidth=2.6; ctx.lineCap="round";
  ctx.beginPath();
  ctx.moveTo(-220,13); ctx.quadraticCurveTo(-122,-4,-34,0); ctx.lineTo(34,0);
  ctx.quadraticCurveTo(122,-4,220,13); ctx.stroke();
  // tip stripes, flap/aileron hinge lines, panel lines, rivets
  ctx.fillStyle="rgba(198,43,50,0.9)";
  ctx.beginPath(); ctx.moveTo(-204,11); ctx.lineTo(-168,7); ctx.lineTo(-166,25); ctx.lineTo(-198,29);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(204,11); ctx.lineTo(168,7); ctx.lineTo(166,25); ctx.lineTo(198,29);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle="rgba(110,84,58,0.45)"; ctx.lineWidth=1.2;
  ctx.beginPath();
  ctx.moveTo(-206,25); ctx.quadraticCurveTo(-120,14,-40,16);
  ctx.moveTo(206,25); ctx.quadraticCurveTo(120,14,40,16);
  for(const px of [-152,-104,-58,58,104,152]){
    ctx.moveTo(px,px<0?4:4); ctx.lineTo(px+(px<0?3:-3),26);
  }
  ctx.stroke();
  ctx.fillStyle="rgba(120,92,64,0.55)";
  for(let x=-196;x<=196;x+=16){
    if (Math.abs(x)<38) continue;
    ctx.beginPath(); ctx.arc(x,9+Math.abs(x)*0.028,1.15,0,TAU); ctx.fill();
  }
  // registration on right wing
  ctx.save(); ctx.translate(118,19); ctx.rotate(0.045);
  ctx.fillStyle="rgba(122,26,32,0.85)"; ctx.font="800 13px 'Segoe UI',sans-serif";
  ctx.textAlign="center"; ctx.fillText("SW-08",0,0); ctx.restore();
  // fuselage with segmented shading (sun from the right)
  const fusPath=()=>{ ctx.beginPath();
    ctx.moveTo(0,-100);
    ctx.bezierCurveTo(24,-96,30,-54,27,-8);
    ctx.bezierCurveTo(25,36,16,60,0,65);
    ctx.bezierCurveTo(-16,60,-25,36,-27,-8);
    ctx.bezierCurveTo(-30,-54,-24,-96,0,-100);
    ctx.closePath(); };
  g=ctx.createLinearGradient(-30,0,30,0);
  g.addColorStop(0,"#a89474"); g.addColorStop(0.28,"#e8dcc0");
  g.addColorStop(0.52,"#fffaf0"); g.addColorStop(0.78,"#ffe3b8"); g.addColorStop(1,"#c9a87e");
  ctx.fillStyle=g; fusPath(); ctx.fill();
  ctx.save(); fusPath(); ctx.clip();
  // panel segment bands
  ctx.strokeStyle="rgba(120,92,64,0.35)"; ctx.lineWidth=1.2;
  for(const py of [-72,-44,-18,10,34,50]){
    ctx.beginPath(); ctx.moveTo(-30,py); ctx.quadraticCurveTo(0,py+6,30,py); ctx.stroke();
  }
  // cheatline with gold pinstripe
  ctx.fillStyle="#c62b32";
  ctx.beginPath();
  ctx.moveTo(-28,-14); ctx.quadraticCurveTo(0,-5,28,-14);
  ctx.lineTo(27,0); ctx.quadraticCurveTo(0,9,-27,0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle="#e8a83e"; ctx.lineWidth=1.8;
  ctx.beginPath(); ctx.moveTo(-28,-16); ctx.quadraticCurveTo(0,-7,28,-16); ctx.stroke();
  // exhaust staining + cooling slots
  ctx.fillStyle="rgba(70,54,44,0.35)";
  ctx.beginPath(); ctx.ellipse(19,-78,5,13,0.15,0,TAU); ctx.fill();
  ctx.fillStyle="rgba(60,48,40,0.6)";
  for(let i=0;i<3;i++) ctx.fillRect(12+i*5,-92,2.6,9);
  ctx.restore();
  ctx.strokeStyle="rgba(110,80,54,0.4)"; ctx.lineWidth=1.3; fusPath(); ctx.stroke();
  // canopy: glass, frame, diagonal reflection
  const canPath=()=>{ ctx.beginPath();
    ctx.moveTo(0,-86);
    ctx.bezierCurveTo(15,-84,18,-60,15,-38);
    ctx.quadraticCurveTo(0,-30,-15,-38);
    ctx.bezierCurveTo(-18,-60,-15,-84,0,-86);
    ctx.closePath(); };
  g=ctx.createLinearGradient(-16,-86,18,-30);
  g.addColorStop(0,"#ffe9c8"); g.addColorStop(0.35,"#a8c8dc");
  g.addColorStop(0.7,"#4a7ba6"); g.addColorStop(1,"#223e5e");
  ctx.fillStyle=g; canPath(); ctx.fill();
  ctx.save(); canPath(); ctx.clip();
  ctx.fillStyle="rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.moveTo(-14,-86); ctx.lineTo(-2,-86); ctx.lineTo(-12,-32); ctx.lineTo(-19,-32);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle="rgba(255,220,170,0.4)";
  ctx.beginPath();
  ctx.moveTo(4,-86); ctx.lineTo(10,-86); ctx.lineTo(1,-32); ctx.lineTo(-4,-32);
  ctx.closePath(); ctx.fill();
  // pilot silhouette
  ctx.fillStyle="rgba(26,30,44,0.75)";
  ctx.beginPath(); ctx.arc(0,-52,6.5,0,TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0,-38,9,7,0,Math.PI,TAU); ctx.fill();
  ctx.restore();
  ctx.strokeStyle="rgba(34,42,58,0.8)"; ctx.lineWidth=2; canPath(); ctx.stroke();
  ctx.strokeStyle="rgba(34,42,58,0.65)"; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.moveTo(-16,-58); ctx.quadraticCurveTo(0,-52,16,-58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0,-86); ctx.lineTo(0,-58); ctx.stroke();
  // spinner + prop disc with blurred rotating blades
  ctx.save(); ctx.translate(0,-101);
  const pg=ctx.createRadialGradient(0,0,4,0,0,62);
  pg.addColorStop(0,"rgba(46,38,34,0.04)");
  pg.addColorStop(0.72,"rgba(56,46,42,0.13)");
  pg.addColorStop(0.96,"rgba(70,56,48,0.30)");
  pg.addColorStop(1,"rgba(70,56,48,0)");
  ctx.fillStyle=pg;
  ctx.beginPath(); ctx.ellipse(0,0,62,14,0,0,TAU); ctx.fill();
  ctx.strokeStyle="rgba(255,220,180,0.35)"; ctx.lineWidth=1.6;
  ctx.beginPath(); ctx.ellipse(0,0,60,13.4,0,Math.PI*1.05,Math.PI*1.75); ctx.stroke();
  const pa=S.t*38;
  for(let i=0;i<3;i++){
    const a=pa+i*TAU/3;
    ctx.save(); ctx.rotate(Math.sin(a)*0.10);
    ctx.fillStyle="rgba(46,40,36,"+(0.20+0.22*Math.abs(Math.cos(a)))+")";
    ctx.beginPath();
    ctx.ellipse(Math.cos(a)*31,Math.sin(a)*3.4,31,3.8,Math.sin(a)*0.05,0,TAU);
    ctx.fill(); ctx.restore();
  }
  g=ctx.createRadialGradient(-3,-4,1,0,0,12);
  g.addColorStop(0,"#ffe9b0"); g.addColorStop(0.6,"#e0483e"); g.addColorStop(1,"#9c2028");
  ctx.fillStyle=g;
  ctx.beginPath(); ctx.ellipse(0,0,9.5,12,0,0,TAU); ctx.fill();
  ctx.fillStyle="rgba(255,255,255,0.8)";
  ctx.beginPath(); ctx.ellipse(-3,-5,2.6,4,-0.4,0,TAU); ctx.fill();
  ctx.restore();
  // nav lights with glow + strobe
  const blink=(S.t%1.2)<0.12;
  const nav=(x,col,glow)=>{
    if (blink||glow){
      const ng=ctx.createRadialGradient(x,17,1,x,17,20);
      ng.addColorStop(0,col); ng.addColorStop(1,"rgba(0,0,0,0)");
      ctx.fillStyle=ng; ctx.beginPath(); ctx.arc(x,17,20,0,TAU); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x,17,4.2,0,TAU); ctx.fillStyle=col; ctx.fill();
  };
  nav(-218,blink?"#ff6a5a":"#c23a30",false);
  nav(218,blink?"#6aff96":"#2f9a52",false);
  if (blink){
    const sg=ctx.createRadialGradient(0,61,1,0,61,18);
    sg.addColorStop(0,"rgba(255,255,255,0.95)"); sg.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(0,61,18,0,TAU); ctx.fill();
  }
  ctx.restore();
}
