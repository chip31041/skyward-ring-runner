/* ---------------- storm-break world (v6) ----------------
   A passing rain cell breaks over the coast at sunset: bay and
   lighthouse east, waterfall canyon west, rainbow, fireworks,
   festival lanterns, and five rival racers laying coloured
   smoke along the ring course. All generated, all offline. */

/* --- landmarks --- */
const LIGHTHOUSE = { x: coastX(2660)-46, z: 2660 };
const STORM = { x: 540, z: 2080, r: 780 };
const BOOST_RINGS = [1, 4];
function stormCentre(){
  return { x: STORM.x + Math.sin(S.t*0.021)*130,
           z: STORM.z + Math.cos(S.t*0.017)*110 };
}
function weatherAt(x,z){
  const c = stormCentre();
  const d = Math.hypot(x-c.x, z-c.z);
  const rain = clamp(1 - d/STORM.r, 0, 1);
  return { rain, label: rain>0.45 ? "RAIN SHOWER" : rain>0.12 ? "SHOWERS" : "CLEAR DUSK" };
}
function lightningPhase(){
  const cycle = 6.3, ph = (S.t % cycle) / cycle;
  return ph < 0.028 ? 1 - ph/0.028 : 0;      // brief double-flash window
}

/* --- rival racers on the ring course --- */
const COURSE = [{x:0,y:118,z:60}].concat(RINGS).concat([{x:0,y:70,z:5200}]);
const RIVALS = [
  { name:"VIPER", col:"#e83e6b", smoke:"232,62,107",  prog:0.62, rate:0.0585, lat:-46, bob:0.0 },
  { name:"AZURE", col:"#2e9be6", smoke:"80,190,255",  prog:0.30, rate:0.0560, lat: 52, bob:1.7 },
  { name:"SOL",   col:"#f2b63e", smoke:"255,196,80",  prog:0.95, rate:0.0605, lat:-24, bob:3.1 },
  { name:"MINT",  col:"#2fd6a3", smoke:"90,235,190",  prog:0.05, rate:0.0545, lat: 30, bob:4.4 },
  { name:"VIOLET",col:"#9a6bff", smoke:"178,140,255", prog:1.28, rate:0.0620, lat: 12, bob:5.6 }
];
function coursePoint(prog, lat, bobPh){
  const i = clamp(Math.floor(prog), 0, COURSE.length-2);
  const f = clamp(prog - i, 0, 1);
  const a = COURSE[i], b = COURSE[i+1];
  const dx = b.x-a.x, dz = b.z-a.z, len = Math.hypot(dx,dz) || 1;
  const px = dz/len, pz = -dx/len;                    // perpendicular
  return {
    x: lerp(a.x,b.x,f) + px*lat,
    y: lerp(a.y,b.y,f) + Math.sin(S.t*1.7+bobPh)*4.5,
    z: lerp(a.z,b.z,f) + pz*lat,
    heading: Math.atan2(dx,dz)
  };
}
function rivalPos(r){ return coursePoint(r.prog, r.lat, r.bob); }
function playerProgress(){
  if (S.ring >= RINGS.length) return COURSE.length-1.4;
  const next = RINGS[S.ring];
  const prev = COURSE[S.ring];
  const seg = Math.hypot(next.x-prev.x, next.z-prev.z) || 1;
  const left = Math.hypot(next.x-S.x, next.z-S.z);
  return S.ring + 1 - clamp(left/seg, 0, 1.15);
}
function racePosition(){
  const mine = playerProgress();
  let pos = 1;
  for (const r of RIVALS) if (r.prog > mine) pos++;
  return pos;
}
function seedRivals(base){
  const offs = [0.55, 0.22, -0.30, -0.62, 0.92];
  RIVALS.forEach((r,i)=>{ r.prog = Math.max(0.02, base + offs[i]); });
}
function updateStorm(dt){
  // rivals race the course, laying coloured smoke
  for (const r of RIVALS){
    if (S.mode==="flying") r.prog = Math.min(COURSE.length-1.05, r.prog + r.rate*dt*(0.94+0.10*Math.sin(S.t*0.23+r.bob)));
    const p = rivalPos(r);
    const d = Math.hypot(p.x-S.x, p.z-S.z);
    if (d < 1500 && Math.random() < 0.85){
      spawnParticle({ x:p.x, y:p.y-1.5, z:p.z,
        vx:(Math.random()-0.5)*2, vy:-1.2, vz:(Math.random()-0.5)*2,
        maxLife:1.6+Math.random()*0.9, size:1.9, col:r.smoke, drag:0.5 });
    }
  }
  const w = weatherAt(S.x, S.z);
  S.rain = w.rain; S.weather = w.label;
  S.lightning = lightningPhase();
  if (S.boostT > 0) S.boostT = Math.max(0, S.boostT - dt);
  S.fovKick += ((S.boostT>0 ? 0.17 : 0) - S.fovKick) * Math.min(1, dt*5);
}

/* --- lighthouse on the headland, rotating beam --- */
function drawLighthouse(){
  const gy = terrainHeight(LIGHTHOUSE.x, LIGHTHOUSE.z);
  const base = project(LIGHTHOUSE.x, gy, LIGHTHOUSE.z);
  if (!base || base.z > 3200) return;
  const HGT = 74, SEG = 6;
  // contact shadow cast away from the sun, alpha by depth
  ctx.beginPath();
  ctx.ellipse(base.x-clamp(base.s*30,3,60), base.y+clamp(base.s*5,1,10),
              clamp(base.s*52,5,100), clamp(base.s*11,2,22), 0, 0, TAU);
  ctx.fillStyle = "rgba(34,32,56,"+(0.30*clamp(1.2-base.z/3200,0.3,1))+")"; ctx.fill();
  // rocky islet
  ctx.fillStyle = "rgba(74,66,78,0.9)";
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, clamp(base.s*46,4,90), clamp(base.s*10,2,20), 0, 0, TAU);
  ctx.fill();
  for (let i=0;i<SEG;i++){
    const y0 = gy + HGT*i/SEG, y1 = gy + HGT*(i+1)/SEG;
    const w0 = lerp(13,7.5,i/SEG), w1 = lerp(13,7.5,(i+1)/SEG);
    const pts = [project(LIGHTHOUSE.x-w0,y0,LIGHTHOUSE.z),
                 project(LIGHTHOUSE.x+w0,y0,LIGHTHOUSE.z),
                 project(LIGHTHOUSE.x+w1,y1,LIGHTHOUSE.z),
                 project(LIGHTHOUSE.x-w1,y1,LIGHTHOUSE.z)];
    if (pts.some(p=>!p)) return;
    poly(pts, i%2 ? "#c62b32" : "#fdf3da");
    // sun-side shading strip
    const sh = [project(LIGHTHOUSE.x+w0*0.25,y0,LIGHTHOUSE.z),
                project(LIGHTHOUSE.x+w0,y0,LIGHTHOUSE.z),
                project(LIGHTHOUSE.x+w1,y1,LIGHTHOUSE.z),
                project(LIGHTHOUSE.x+w1*0.25,y1,LIGHTHOUSE.z)];
    if (sh.every(p=>p)) poly(sh, "rgba(255,176,96,0.28)");
  }
  const lampY = gy + HGT + 7;
  const lamp = project(LIGHTHOUSE.x, lampY, LIGHTHOUSE.z);
  const cap  = project(LIGHTHOUSE.x, lampY+11, LIGHTHOUSE.z);
  if (!lamp || !cap) return;
  const lw = clamp(lamp.s*11, 3, 26);
  // rotating double beam, drawn in world space so it sweeps the bay
  const ang = S.t*0.55;
  for (const s of [0, Math.PI]){
    const a = ang + s, reach = 620;
    const ex = LIGHTHOUSE.x + Math.sin(a)*reach;
    const ez = LIGHTHOUSE.z + Math.cos(a)*reach;
    const end = project(ex, lampY-26, ez);
    const end2 = project(ex, lampY+34, ez);
    if (end && end2){
      const g = ctx.createLinearGradient(lamp.x, lamp.y, end.x, end.y);
      g.addColorStop(0,"rgba(255,240,190,0.42)");
      g.addColorStop(1,"rgba(255,240,190,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(lamp.x, lamp.y); ctx.lineTo(end.x, end.y); ctx.lineTo(end2.x, end2.y);
      ctx.closePath(); ctx.fill();
    }
  }
  // gallery + lamp room + cap
  ctx.fillStyle = "#2e3442";
  ctx.beginPath(); ctx.ellipse(lamp.x, lamp.y+lw*0.55, lw*1.25, lw*0.34, 0, 0, TAU); ctx.fill();
  const lg = ctx.createRadialGradient(lamp.x,lamp.y,0.5,lamp.x,lamp.y,lw*3.4);
  lg.addColorStop(0,"rgba(255,250,224,0.98)");
  lg.addColorStop(0.35,"rgba(255,216,140,0.55)");
  lg.addColorStop(1,"rgba(255,200,110,0)");
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(lamp.x,lamp.y,lw*3.4,0,TAU); ctx.fill();
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath(); ctx.roundRect(lamp.x-lw*0.62, lamp.y-lw*0.62, lw*1.24, lw*1.24, 2); ctx.fill();
  ctx.fillStyle = "#8e1c22";
  ctx.beginPath();
  ctx.moveTo(lamp.x-lw*0.95, lamp.y-lw*0.62);
  ctx.lineTo(cap.x, cap.y); ctx.lineTo(lamp.x+lw*0.95, lamp.y-lw*0.62);
  ctx.closePath(); ctx.fill();
  // keeper's cottage
  drawBuilding(LIGHTHOUSE.x-38, LIGHTHOUSE.z+30, 26, 13, 20, [240,230,210], "#8a4438");
}
/* sailboats riding the bay swell */
function drawBoats(){
  for (let i=0;i<7;i++){
    const bx = coastX(1500+i*330) + 190 + hash2(i,61)*420;
    const bz = 1380 + i*330 + hash2(i,62)*160;
    const bob = Math.sin(S.t*0.9+i*2.1)*1.6;
    const p = project(bx, -2+bob, bz);
    if (!p || p.z > 2600) continue;
    const s = clamp(p.s, 0.25, 3.2);
    ctx.beginPath(); ctx.ellipse(p.x-s*9,p.y+s*5.5,s*17,s*3.4,0,0,TAU);
    ctx.fillStyle = "rgba(24,36,60,"+(0.30*clamp(1.2-p.z/2600,0.3,1))+")"; ctx.fill();
    // wake + hull
    ctx.strokeStyle = "rgba(255,240,220,0.35)"; ctx.lineWidth = Math.max(1,s*1.4);
    ctx.beginPath(); ctx.moveTo(p.x-s*16,p.y+s*3); ctx.lineTo(p.x+s*20,p.y+s*3); ctx.stroke();
    ctx.fillStyle = i%2 ? "#7a3a34" : "#33506e";
    ctx.beginPath();
    ctx.moveTo(p.x-s*13,p.y); ctx.lineTo(p.x+s*13,p.y);
    ctx.lineTo(p.x+s*8,p.y+s*5); ctx.lineTo(p.x-s*8,p.y+s*5);
    ctx.closePath(); ctx.fill();
    // mast + sunset sail
    ctx.strokeStyle = "rgba(60,48,40,0.9)"; ctx.lineWidth = Math.max(1,s);
    ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.x,p.y-s*30); ctx.stroke();
    const g = ctx.createLinearGradient(p.x,p.y-s*30,p.x+s*15,p.y);
    g.addColorStop(0,"#fff6e2"); g.addColorStop(1,"#f2c894");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(p.x,p.y-s*30); ctx.lineTo(p.x,p.y-s*2); ctx.lineTo(p.x+s*14,p.y-s*2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,240,220,0.85)";
    ctx.beginPath();
    ctx.moveTo(p.x,p.y-s*27); ctx.lineTo(p.x,p.y-s*2); ctx.lineTo(p.x-s*10,p.y-s*2);
    ctx.closePath(); ctx.fill();
  }
}
/* --- waterfall canyon, west (v7.2): three-tier fall draped
   over a sloped rock massif. Fine rock mesh + water ribbon
   share fallProfile() with the heightfield, side walls occlude
   the ribbon edges, foam where each plunge lands, outflow
   river leaves the plunge pool. Nothing is a billboard. --- */
function drawWaterfall(){
  const {x, z} = WATERFALL;
  const base = project(x+120, 40, z);
  if (!base || base.z > 3400) return;
  const haze = clamp((base.z-500)/2400,0,0.5);
  /* fine rock mesh over the massif */
  const quads=[];
  const DX0=-470,DX1=350,DZ=430,ST=19;
  const Hc=new Map();
  const rockH=(dx,dz)=>{
    const k=dx+","+dz; let h=Hc.get(k);
    if(h===undefined){ h=Math.max(fallRockHeight(x+dx,z+dz),0); Hc.set(k,h); }
    return h;
  };
  for(let dx=DX0;dx<DX1;dx+=ST) for(let dz=-DZ;dz<DZ;dz+=ST){
    const cs=[[dx,dz],[dx+ST,dz],[dx+ST,dz+ST],[dx,dz+ST]];
    const pts=cs.map(([a,b])=>project(x+a,rockH(a,b),z+b));
    if(pts.some(q=>!q)) continue;
    const hs=cs.map(([a,b])=>rockH(a,b));
    const hAvg=(hs[0]+hs[1]+hs[2]+hs[3])/4;
    const slope=Math.max(Math.abs(hs[1]-hs[0]),Math.abs(hs[3]-hs[0]),
                         Math.abs(hs[2]-hs[1]))/ST;
    const prof=fallProfile(dx+ST/2), hw=fallHalfW(dx+ST/2);
    const adz=Math.abs(dz+ST/2);
    // strata rock, wet-dark near the channel, grass on gentle tops
    let col=mix3([108,86,68],[146,116,88],0.5+0.20*Math.sin(hAvg*0.055+dx*0.006)+0.28*(smoothNoise(dx*0.021+9,dz*0.021)-0.5));
    const jit=0.94+smoothNoise(dx*0.045,dz*0.045)*0.12; col=[col[0]*jit,col[1]*jit,col[2]*jit];
    col=mix3(col,[88,72,62],clamp(slope*0.9,0,0.65));
    if(adz<hw+46 && hAvg<prof+30) col=mix3(col,[44,56,56],0.62);   // wet rock
    const grass=sstepC(0.85,0.25,slope)*sstepC(24,80,hAvg);
    col=mix3(col,mix3([66,108,62],[104,140,76],smoothNoise(dx*0.02,dz*0.02)),grass*0.85);
    if(hAvg>225) col=mix3(col,[238,226,210],sstepC(225,285,hAvg)*0.7);
    // slope lighting vs the sun (heightfield normal, VoxelSpace-style)
    const dhx=(rockH(dx+ST,dz)-rockH(dx-ST,dz))/(2*ST);
    const dhz=(rockH(dx,dz+ST)-rockH(dx,dz-ST))/(2*ST);
    let nx=-dhx,ny=1,nz=-dhz; const nl=Math.hypot(nx,ny,nz);
    const lit=0.76+0.34*Math.max(0,(nx*SUN[0]+ny*SUN[1]+nz*SUN[2])/nl);
    col=fogRGB([col[0]*lit,col[1]*lit,col[2]*lit],
               (pts[0].z+pts[2].z)/2);
    quads.push({pts,d:(pts[0].z+pts[1].z+pts[2].z+pts[3].z)/4,col:rgbStr(col)});
  }
  quads.sort((a,b)=>b.d-a.d);
  for(const q of quads) poly(q.pts,q.col);
  /* wet streaks weeping down the inner walls */
  for(const side of [-1,1]){
    for(let dx=-150;dx<118;dx+=16){
      const hw=fallHalfW(dx), prof=fallProfile(dx);
      const pts=[project(x+dx,prof+36,z+side*(hw+34)),
                 project(x+dx+16,fallProfile(dx+16)+36,z+side*(fallHalfW(dx+16)+34)),
                 project(x+dx+16,fallProfile(dx+16)+1,z+side*(fallHalfW(dx+16)+6)),
                 project(x+dx,prof+1,z+side*(hw+6))];
      if(pts.some(q=>!q)) continue;
      poly(pts,"rgba(36,52,54,0.34)");
    }
  }
  /* sunset sheen on the wet inner walls */
  for(const side of [-1,1]) for(let i=0;i<26;i++){
    const dx=-170+hash2(i,181+side)*320, hw=fallHalfW(dx);
    const p=project(x+dx,fallProfile(dx)+8+hash2(i,183)*30,z+side*(hw+16+hash2(i,184)*26));
    if(!p) continue;
    const r=clamp(p.s*(7+hash2(i,185)*13),1.5,26);
    const g=ctx.createRadialGradient(p.x,p.y,0.5,p.x,p.y,r);
    g.addColorStop(0,"rgba(255,205,150,0.20)"); g.addColorStop(1,"rgba(255,205,150,0)");
    ctx.save(); ctx.translate(p.x,p.y); ctx.scale(0.45,1); ctx.translate(-p.x,-p.y);
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(p.x,p.y,r,0,TAU); ctx.fill(); ctx.restore();
  }
  /* water ribbon: cross-sections draped on the profile */
  const rows=[];
  for(let dx=-330;dx<=205;dx+=6){
    const prof=fallProfile(dx);
    const steep=clamp((fallProfile(dx-14)-fallProfile(dx+14))/28,0,1);
    let w=fallHalfW(dx)*0.96;
    if(dx<-150) w=lerp(30,w,sstepC(-330,-150,dx));       // upstream stream
    const row=[];
    for(let cI=0;cI<=22;cI++){
      const u=cI/22*2-1;
      const y=prof+1.8-u*u*2.6+Math.sin(dx*0.09+u*2.6+S.t*2.0)*0.3;
      row.push({p:project(x+dx,y,z+u*w),u});
    }
    rows.push({dx,prof,steep,row});
  }
  /* each row strip filled with a cross-width gradient, so
     colour/alpha vary continuously — no per-quad colour steps */
  const wstrips=[];
  for(let rI=0;rI<rows.length-1;rI++){
    const A=rows[rI],B=rows[rI+1];
    if(A.row.some(q=>!q.p)||B.row.some(q=>!q.p)) continue;
    wstrips.push({A,B,d:(A.row[11].p.z+B.row[11].p.z)/2});
  }
  wstrips.sort((a,b)=>b.d-a.d);
  for(const {A,B} of wstrips){
    const pL=A.row[0].p, pR=A.row[22].p;
    const g=ctx.createLinearGradient(pL.x,pL.y,pR.x,pR.y);
    for(let cI=0;cI<=22;cI+=2){
      const u=cI/22*2-1;
      const edge=Math.pow(Math.max(0,1-u*u),0.55);
      const riv=smoothNoise(A.dx*0.085+4,(u+1)*4.6)*0.5
               +smoothNoise(A.dx*0.011,(u+1)*0.9)*0.5;
      const churn=sstepC(92,150,A.dx)*(1-sstepC(168,205,A.dx));
      const white=clamp(A.steep*0.92+churn*0.36+(riv-0.5)*0.30
                        +(1-Math.abs(u))*0.10,0,1);
      let col=mix3([30,104,122],[86,178,190],clamp(1-A.steep,0,1)*0.8+riv*0.2);
      col=mix3(col,[246,253,255],Math.pow(white,1.35));
      col=mix3(col,[255,206,150],(1-white)*(1-A.steep)*0.20*
               sstepC(0.55,0.9,smoothNoise(A.dx*0.03,u*2+8)));
      const a=(0.30+0.66*Math.max(white,0.38))*edge;
      g.addColorStop(cI/22,"rgba("+col.map(v=>Math.round(v)).join(",")+","+a.toFixed(3)+")");
    }
    ctx.fillStyle=g;
    ctx.beginPath();
    A.row.forEach((q,i)=>i?ctx.lineTo(q.p.x,q.p.y):ctx.moveTo(q.p.x,q.p.y));
    for(let cI=22;cI>=0;cI--) ctx.lineTo(B.row[cI].p.x,B.row[cI].p.y);
    ctx.closePath(); ctx.fill();
  }
  /* soft cylindrical shading: dark wet edges, aerated core */
  for(const [u0,u1,style] of [[-1,-0.55,"rgba(18,64,78,0.26)"],
        [0.55,1,"rgba(18,64,78,0.26)"],[-0.34,0.34,"rgba(255,255,255,0.10)"]]){
    for(let rI=0;rI<rows.length-1;rI++){
      const A=rows[rI],B=rows[rI+1];
      const ci0=Math.round((u0+1)/2*22), ci1=Math.round((u1+1)/2*22);
      const pts=[A.row[ci0].p,A.row[ci1].p,B.row[ci1].p,B.row[ci0].p];
      if(pts.some(q=>!q)) continue;
      poly(pts,style);
    }
  }
  /* flow threads racing down the ribbon */
  ctx.save(); ctx.lineCap="round";
  for(let cI=2;cI<21;cI+=2){
    ctx.strokeStyle="rgba(255,255,255,"+(0.05+hash2(cI,191)*0.08)+")";
    ctx.lineWidth=clamp(base.s*(0.7+hash2(cI,192)*0.9),0.6,2.4);
    ctx.setLineDash([base.s*15+7,base.s*20+10]);
    ctx.lineDashOffset=-S.t*340-cI*43;
    ctx.beginPath(); let started=false;
    for(const r of rows){ const p=r.row[cI].p; if(!p) continue;
      started?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y); started=true; }
    ctx.stroke();
  }
  ctx.restore();
  /* foam where each plunge lands + lip foam */
  function foamBand(dx,n,spread,big){
    const prof=fallProfile(dx), hw=fallHalfW(dx);
    for(let i=0;i<n;i++){
      const fz=(hash2(i,dx)-0.5)*2*hw*0.92;
      const fx=dx+(hash2(dx,i)-0.5)*spread;
      const p=project(x+fx,fallProfile(fx)+2.6+hash2(i,dx+3)*3,z+fz);
      if(!p) continue;
      const r=clamp(p.s*(big*(0.32+Math.pow(hash2(i,dx+5),1.6)*0.85)),0.8,11);
      const g=ctx.createRadialGradient(p.x,p.y,0.5,p.x,p.y,r);
      g.addColorStop(0,"rgba(255,255,255,"+(0.55+hash2(i,dx+7)*0.4)+")");
      g.addColorStop(1,"rgba(220,248,250,0)");
      ctx.fillStyle=g; ctx.beginPath();
      ctx.ellipse(p.x,p.y,r,r*0.52,0,0,TAU); ctx.fill();
    }
  }
  foamBand(-152,44,24,7);    // lip
  foamBand(-56,70,40,9);     // upper plunge lands on ledge
  foamBand(8,36,30,7);       // ledge lip
  foamBand(104,86,48,11);    // lower plunge impact
  foamBand(176,54,52,8);     // rapids churn
  /* plunge pool: world-space disc, foam rings */
  const poolC={x:x+252,y:7.5,z:z};
  for(let ring=22;ring>=0;ring--){
    const pts=[], rr=(ring+1)/23;
    for(let a=0;a<=44;a++){
      const th=a/44*TAU;
      const wob=1+0.05*Math.sin(th*3+1.2)+0.035*Math.sin(th*7+ring*0.2);
      pts.push(project(poolC.x+Math.cos(th)*114*rr*wob,poolC.y,
                       poolC.z+Math.sin(th)*104*rr*wob));
    }
    if(pts.some(q=>!q)) continue;
    let col=mix3([26,92,110],[96,182,188],Math.pow(1-rr,1.4));
    col=mix3(col,[255,205,150],0.14*sstepC(0.4,0.95,rr));  // dusk reflection rim
    poly(pts,"rgba("+col.map(v=>Math.round(v)).join(",")+","+(0.94-rr*0.22)+")");
  }
  // broken foam arcs drifting out from the impact, not target rings
  for(let i=0;i<26;i++){
    const ph=(hash2(i,201)+S.t*0.045)%1;
    const a0=hash2(i,202)*TAU, sweep=0.5+hash2(i,203)*1.1;
    const pts=[];
    for(let a=0;a<=10;a++){
      const th=a0+sweep*a/10;
      pts.push(project(poolC.x-56+Math.cos(th)*(20+ph*82),poolC.y+0.8,
                       poolC.z+Math.sin(th)*(18+ph*76)));
    }
    if(pts.some(q=>!q)) continue;
    ctx.strokeStyle="rgba(242,255,255,"+(0.42*(1-ph)*(0.5+hash2(i,204)*0.5))+")";
    ctx.lineWidth=clamp(base.s*(1+hash2(i,205)*1.6),0.8,3.4); ctx.lineCap="round";
    ctx.beginPath(); pts.forEach((p,j)=>j?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
    ctx.stroke();
  }
  /* outflow river leaving the pool, flow direction east */
  const outPath=[[338,7.2,6],[408,6.8,34],[468,6.2,96],[540,5.7,128],[612,5.2,214],[686,4.7,318],[748,4.3,452]];
  for(const [wdt,col] of [[58,"rgba(52,66,58,0.30)"],[44,"rgba(44,110,128,0.45)"],[32,"rgba(52,140,158,0.72)"],[20,"rgba(110,196,205,0.55)"]]){
    for(let i=0;i<outPath.length-1;i++){
      const [ax,ay,az]=outPath[i],[bx,by,bz]=outPath[i+1];
      const ddx=bx-ax,ddz=bz-az,dl=Math.hypot(ddx,ddz);
      const px=-ddz/dl*wdt/2,pz=ddx/dl*wdt/2;
      const pts=[project(x+ax+px,ay,z+az+pz),project(x+bx+px,by,z+bz+pz),
                 project(x+bx-px,by,z+bz-pz),project(x+ax-px,ay,z+az-pz)];
      if(pts.some(q=>!q)) continue;
      poly(pts,col);
    }
  }
  ctx.save(); ctx.lineCap="round";
  ctx.strokeStyle="rgba(255,244,214,0.34)";
  ctx.lineWidth=clamp(base.s*2.0,1,4);
  ctx.setLineDash([base.s*18+8,base.s*24+12]); ctx.lineDashOffset=-S.t*210;
  ctx.beginPath();
  outPath.forEach(([ax,ay,az],i)=>{ const p=project(x+ax,ay+0.7,z+az);
    if(p) i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y); });
  ctx.stroke();
  ctx.strokeStyle="rgba(255,196,96,0.5)"; ctx.lineWidth=clamp(base.s*1.1,0.8,2.4);
  ctx.setLineDash([base.s*7+4,base.s*16+9]); ctx.lineDashOffset=-S.t*300;
  ctx.beginPath();
  outPath.forEach(([ax,ay,az],i)=>{ const p=project(x+ax+4,ay+0.8,z+az+3);
    if(p) i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y); });
  ctx.stroke(); ctx.restore();
  /* splash crown at the plunge: layered ellipses, cyan highlights */
  const imp=project(x+112,13,z);
  if(imp){
    for(let i=0;i<5;i++){
      const ph=((S.t*0.5)+i/5)%1;
      const rr=clamp(base.s*(16+ph*58),3,120);
      ctx.beginPath(); ctx.ellipse(imp.x,imp.y,rr,rr*0.34,0,0,TAU);
      ctx.strokeStyle="rgba(160,235,245,"+(0.5*(1-ph))+")";
      ctx.lineWidth=clamp(base.s*(2.2-ph*1.2),0.8,3.6); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(imp.x-rr*0.3,imp.y-rr*0.10,rr*0.45,rr*0.16,0,Math.PI*1.05,Math.PI*1.95);
      ctx.strokeStyle="rgba(255,255,255,"+(0.55*(1-ph))+")"; ctx.stroke();
    }
  }
  /* boulders on the rims + pool edge (near side occludes water) */
  const boulders=[];
  for(let i=0;i<26;i++){
    const dx=-210+hash2(i,161)*470;
    const side=i%2?1:-1;
    const dz=side*(fallHalfW(dx)+52+hash2(i,162)*70);
    boulders.push({wx:x+dx,wz:z+dz,r:9+hash2(i,163)*15,seed:i});
  }
  for(let i=0;i<12;i++){
    const th=hash2(i,164)*TAU;
    boulders.push({wx:poolC.x+Math.cos(th)*116,wz:poolC.z+Math.sin(th)*106,
                   r:7+hash2(i,165)*11,seed:40+i});
  }
  const bl=boulders.map(b=>({b,p:project(b.wx,fallRockHeight(b.wx,b.wz)+b.r*0.4,b.wz)}))
                   .filter(o=>o.p).sort((a,b)=>b.p.z-a.p.z);
  for(const {b,p} of bl){
    const r=clamp(p.s*b.r,2,42);
    if(r<3) continue;
    for(let f=0;f<5;f++){
      const a0=f/5*TAU+b.seed, a1=(f+1)/5*TAU+b.seed;
      const lit=0.55+0.5*(Math.cos(a0)*0.5+0.5);
      ctx.beginPath();
      ctx.moveTo(p.x,p.y-r*0.72);
      ctx.lineTo(p.x+Math.cos(a0)*r,p.y+Math.sin(a0)*r*0.42);
      ctx.lineTo(p.x+Math.cos(a1)*r,p.y+Math.sin(a1)*r*0.42);
      ctx.closePath();
      ctx.fillStyle=fogMix([128*lit+30,108*lit+24,92*lit+18],p.z); ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(p.x+r*0.22,p.y-r*0.52,r*0.42,r*0.20,-0.4,0,TAU);
    ctx.fillStyle="rgba(255,226,186,0.35)"; ctx.fill();
  }
  /* pines crowning the rims */
  for(let i=0;i<52;i++){
    const dx=-330+hash2(i,171)*560, side=i%2?1:-1;
    const dz=side*(fallHalfW(dx)+86+hash2(i,172)*120);
    const gy=fallRockHeight(x+dx,z+dz);
    const p=project(x+dx,gy,z+dz);
    if(!p||p.z>2200) continue;
    const hh=clamp(p.s*(11+Math.pow(hash2(i,173),1.5)*24),3,58), ww=hh*0.36;
    for(let tI=0;tI<3;tI++){
      const w=ww*(1-tI*0.26), yB=p.y-hh*(0.08+tI*0.28), yT=yB-hh*0.44;
      ctx.beginPath(); ctx.moveTo(p.x-w/2,yB); ctx.lineTo(p.x+w/2,yB);
      ctx.lineTo(p.x,yT); ctx.closePath();
      ctx.fillStyle=fogMix([40+tI*14,96+tI*16,54+tI*8],p.z); ctx.fill();
    }
  }
  /* splash droplets + mist volume at the base, ledge mist */
  for(let i=0;i<44;i++){
    const cyc=(hash2(i,151)+S.t*(0.55+hash2(i,152)*0.5))%1;
    const ang=hash2(i,153)*TAU, rad=(12+hash2(i,154)*52)*cyc;
    const p=project(x+112+Math.cos(ang)*rad,
                    12+Math.sin(cyc*Math.PI)*(15+hash2(i,155)*32),
                    z+Math.sin(ang)*rad*0.75);
    if(!p) continue;
    ctx.fillStyle="rgba(244,253,255,"+(0.85*(1-cyc))+")";
    ctx.beginPath();
    ctx.arc(p.x,p.y,clamp(p.s*(1.3+hash2(i,156)*1.8),0.8,4.5),0,TAU); ctx.fill();
  }
  for(let i=0;i<22;i++){
    const ledge=i>=16;
    const mx=x+(ledge?-44:150)+(hash2(i,71)-0.5)*(ledge?90:190)
             +Math.sin(S.t*0.45+i)*13;
    const my=(ledge?140:20)+hash2(i,72)*(ledge?26:58)+Math.sin(S.t*0.7+i*1.7)*6;
    const p=project(mx,my,z+(hash2(i,74)-0.5)*90);
    if(!p) continue;
    const r=clamp(p.s*(30+hash2(i,73)*38),4,110);
    const g=ctx.createRadialGradient(p.x,p.y,1,p.x,p.y,r);
    g.addColorStop(0,"rgba(252,244,238,0.17)"); g.addColorStop(0.55,"rgba(248,250,255,0.09)"); g.addColorStop(1,"rgba(248,252,255,0)");
    ctx.save(); ctx.translate(p.x,p.y); ctx.scale(1,0.55); ctx.translate(-p.x,-p.y);
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(p.x,p.y,r,0,TAU); ctx.fill();
    ctx.restore();
  }
  drawRainbowArc(poolC.x-30, 10, z+40, 300, 0.175);   // soft mist bow
  if(haze>0.02){
    const tl=project(x-330,300,z-260), br=project(x+380,0,z+260);
    if(tl&&br){
      const hg=ctx.createLinearGradient(0,tl.y,0,br.y);
      hg.addColorStop(0,"rgba(246,196,164,"+(haze*0.5)+")");
      hg.addColorStop(1,"rgba(246,196,164,"+(haze*0.15)+")");
      ctx.fillStyle=hg;
      ctx.fillRect(Math.min(tl.x,br.x),tl.y,Math.abs(br.x-tl.x),br.y-tl.y);
    }
  }
}
/* --- rainbows: main arc over the bay + mist bow --- */
function drawRainbowArc(wx, wy, wz, radius, alpha){
  const c = project(wx, wy, wz);
  if (!c || c.z > 3400) return;
  const R = clamp(radius*c.s, 30, H*1.15);
  if (c.x < -R || c.x > W+R) return;
  const bands = ["255,92,92","255,170,80","255,230,120","140,230,150","110,190,255","170,140,255"];
  ctx.save(); ctx.lineCap = "round";
  bands.forEach((col,i)=>{
    ctx.beginPath();
    ctx.arc(c.x, c.y, R - i*R*0.022, Math.PI*1.13, Math.PI*1.91); // partial arc
    ctx.strokeStyle = "rgba("+col+","+(alpha*(1-i*0.08))+")";
    ctx.lineWidth = Math.max(2, R*0.020);
    ctx.stroke();
  });
  // faint secondary bow, colours reversed
  bands.forEach((col,i)=>{
    ctx.beginPath();
    ctx.arc(c.x, c.y, R*1.16 + i*R*0.014, Math.PI*1.04, Math.PI*1.96);
    ctx.strokeStyle = "rgba("+col+","+(alpha*0.30)+")";
    ctx.lineWidth = Math.max(1.5, R*0.012);
    ctx.stroke();
  });
  ctx.restore();
}
/* Pre-tinted slate storm sprites (source-in recolour of the
   cumulus sprites, warm rim preserved by a gradient mask). */
const STORM_SPRITES = CLOUD_SPRITES.map(src=>{
  const c=document.createElement("canvas"); c.width=src.width; c.height=src.height;
  const g=c.getContext("2d");
  g.drawImage(src,0,0);
  g.globalCompositeOperation="source-in";
  const gr=g.createLinearGradient(0,0,src.width,src.height);
  gr.addColorStop(0,"rgba(66,72,110,0.97)");
  gr.addColorStop(0.55,"rgba(44,50,84,0.98)");
  gr.addColorStop(1,"rgba(28,32,60,1)");
  g.fillStyle=gr; g.fillRect(0,0,src.width,src.height);
  g.globalCompositeOperation="source-over";
  const rim=g.createRadialGradient(src.width*0.72,src.height*0.30,8,
                                   src.width*0.72,src.height*0.30,src.width*0.42);
  rim.addColorStop(0,"rgba(255,196,130,0.22)"); rim.addColorStop(1,"rgba(255,196,130,0)");
  g.fillStyle=rim; g.fillRect(0,0,src.width,src.height);
  return c;
});
/* --- storm cell: dark tower, rain shaft, lightning --- */
function drawStormCell(){
  const c = stormCentre();
  const top = project(c.x, 470, c.z);
  const ground = project(c.x, 0, c.z);
  if (!top || !ground || top.z > 3400) return;
  // rain shaft
  const wTop = clamp(top.s*330, 30, W*0.7), wBot = clamp(ground.s*430, 40, W*0.9);
  const g = ctx.createLinearGradient(0, top.y, 0, ground.y);
  g.addColorStop(0,"rgba(96,110,150,0.34)");
  g.addColorStop(0.75,"rgba(120,140,180,0.22)");
  g.addColorStop(1,"rgba(150,170,205,0.05)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(top.x-wTop, top.y); ctx.lineTo(top.x+wTop, top.y);
  ctx.lineTo(ground.x+wBot, ground.y); ctx.lineTo(ground.x-wBot, ground.y);
  ctx.closePath(); ctx.fill();
  // streaks inside the shaft
  ctx.strokeStyle = "rgba(205,225,250,0.34)"; ctx.lineWidth = 1.3; ctx.lineCap = "round";
  ctx.beginPath();
  for (let i=0;i<70;i++){
    const f = hash2(i,81), fall = (hash2(i,82) + S.t*0.55) % 1;
    const sx = lerp(top.x-wTop, top.x+wTop, f) + fall*(ground.x-top.x)*0.4 - fall*26;
    const sy = lerp(top.y, ground.y, fall);
    ctx.moveTo(sx, sy); ctx.lineTo(sx-4, sy+15);
  }
  ctx.stroke();
  // dark anvil tower from cloud sprites, tinted slate
  for (let i=0;i<5;i++){
    const px = c.x + (i-2)*190, py = 430 + (i%2)*70 + Math.sin(S.t*0.2+i)*8;
    const p = project(px, py, c.z + (i%3-1)*90);
    if (!p) continue;
    const w = clamp(p.s*560, 60, W*0.85);
    ctx.globalAlpha = 0.97;
    ctx.drawImage(STORM_SPRITES[i%4], p.x-w/2, p.y-w*0.25, w, w*0.5);
  }
  ctx.globalAlpha = 1;
  // lightning bolt
  if (S.lightning > 0.02){
    const seed = Math.floor(S.t/6.3);
    const bx = c.x + (hash2(seed,91)-0.5)*420;
    let px = bx, py = 400;
    const pts = [project(px,py,c.z)];
    for (let i=1;i<=7;i++){
      px += (hash2(seed,i)-0.5)*95; py -= 400/7;
      pts.push(project(px, Math.max(py,2), c.z));
    }
    if (pts.every(p=>p)){
      ctx.save();
      ctx.shadowColor = "rgba(190,215,255,0.95)";
      ctx.shadowBlur = 26*S.lightning;
      ctx.strokeStyle = "rgba(245,250,255,"+(0.95*S.lightning)+")";
      ctx.lineWidth = 3.2; ctx.lineJoin = "round";
      ctx.beginPath();
      pts.forEach((p,i)=> i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
      ctx.stroke();
      ctx.strokeStyle = "rgba(170,205,255,"+(0.6*S.lightning)+")";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const mid = pts[3];
      ctx.moveTo(mid.x,mid.y); ctx.lineTo(mid.x+34,mid.y+52); ctx.lineTo(mid.x+22,mid.y+96);
      ctx.stroke();
      ctx.restore();
    }
  }
}
/* --- fireworks + festival lanterns over the village --- */
function drawFireworks(){
  const launchers = [{x:-210,z:300,ph:0},{x:230,z:210,ph:1.6},{x:-120,z:520,ph:3.1}];
  const cols = ["255,120,150","255,205,90","120,225,255","170,255,170","220,160,255"];
  for (const L of launchers){
    const cycle = 4.6, ph = ((S.t + L.ph) % cycle) / cycle;
    const burstY = 255 + hash2(L.ph,3)*70;
    if (ph < 0.22){  // rising shell
      const f = ph/0.22;
      const p = project(L.x, lerp(6,burstY,f), L.z);
      if (p){
        ctx.fillStyle = "rgba(255,230,180,0.95)";
        ctx.beginPath(); ctx.arc(p.x,p.y,clamp(p.s*1.6,1.5,5),0,TAU); ctx.fill();
        ctx.strokeStyle = "rgba(255,200,130,0.4)"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.x,p.y+clamp(p.s*22,6,40)); ctx.stroke();
      }
      continue;
    }
    const f = (ph-0.22)/0.78;
    const c = project(L.x, burstY - f*f*36, L.z);
    if (!c || c.z > 3000) continue;
    const R = clamp(c.s*150, 10, 330) * (0.25+0.75*Math.min(1,f*2.2));
    const col = cols[Math.floor(hash2(L.ph,Math.floor((S.t+L.ph)/cycle))*cols.length)%cols.length];
    const fade = Math.max(0, 1-f*1.15);
    ctx.lineCap = "round";
    for (let i=0;i<34;i++){
      const a = i/34*TAU + hash2(i,L.ph)*0.16;
      const rr = R*(0.72+hash2(i,L.ph+9)*0.34);
      const x1 = c.x+Math.cos(a)*rr*0.55, y1 = c.y+Math.sin(a)*rr*0.55 + f*f*22;
      const x2 = c.x+Math.cos(a)*rr,       y2 = c.y+Math.sin(a)*rr + f*f*34;
      ctx.strokeStyle = "rgba("+col+","+(0.85*fade)+")";
      ctx.lineWidth = clamp(c.s*1.5,1,3.4);
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
      ctx.fillStyle = "rgba(255,250,235,"+(0.9*fade)+")";
      ctx.beginPath(); ctx.arc(x2,y2,clamp(c.s*1.3,1,3.6),0,TAU); ctx.fill();
    }
    const g = ctx.createRadialGradient(c.x,c.y,1,c.x,c.y,R*0.7);
    g.addColorStop(0,"rgba("+col+","+(0.30*fade)+")");
    g.addColorStop(1,"rgba("+col+",0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(c.x,c.y,R*0.7,0,TAU); ctx.fill();
  }
  // paper lanterns drifting up from the festival village
  for (let i=0;i<26;i++){
    const rise = (hash2(i,95) + S.t*0.008*(0.7+hash2(i,96))) % 1;
    const lx = -300 + hash2(i,97)*560 + Math.sin(S.t*0.4+i*2.2)*16;
    const lz = 90 + hash2(i,98)*620;
    const ly = 16 + rise*190;
    const p = project(lx, ly, lz);
    if (!p || p.z > 2600) continue;
    const r = clamp(p.s*3.4, 1.6, 11);
    const g = ctx.createRadialGradient(p.x,p.y,0.4,p.x,p.y,r*3.2);
    g.addColorStop(0,"rgba(255,196,110,0.85)");
    g.addColorStop(0.4,"rgba(255,150,70,0.35)");
    g.addColorStop(1,"rgba(255,140,60,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x,p.y,r*3.2,0,TAU); ctx.fill();
    ctx.fillStyle = i%3 ? "#ffb85c" : "#ff8a6a";
    ctx.beginPath(); ctx.ellipse(p.x,p.y,r*0.82,r,0,0,TAU); ctx.fill();
    ctx.strokeStyle = "rgba(150,80,40,0.55)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(p.x,p.y,r*0.82,r,0,0,TAU); ctx.stroke();
  }
}
/* --- rival aircraft sprites --- */
function drawRival(r,showLabel){
  const pos = rivalPos(r);
  const p = project(pos.x, pos.y, pos.z);
  if (!p || p.z > 2700 || p.z < 14) return;
  const u = clamp(p.s*13.5, 3.5, 120);          // half-wingspan in px
  const rel = pos.heading - S.heading;
  ctx.save(); ctx.translate(p.x,p.y);
  ctx.rotate(clamp(Math.sin(rel)*0.5,-0.6,0.6) + Math.sin(S.t*1.3+r.bob)*0.10);
  const squash = 0.42 + 0.58*Math.abs(Math.cos(rel));   // foreshorten head-on
  ctx.scale(1, squash);
  // wing with coloured tips
  ctx.fillStyle = "#fdf3da";
  ctx.beginPath();
  ctx.moveTo(-u,0); ctx.quadraticCurveTo(0,-u*0.34,u,0);
  ctx.quadraticCurveTo(0,u*0.30,-u,0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = r.col;
  ctx.beginPath(); ctx.ellipse(-u*0.88,0,u*0.16,u*0.13,0,0,TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse( u*0.88,0,u*0.16,u*0.13,0,0,TAU); ctx.fill();
  // fuselage + tail
  const g = ctx.createLinearGradient(-u*0.2,0,u*0.2,0);
  g.addColorStop(0,"#cdbb96"); g.addColorStop(0.55,"#fffaf0"); g.addColorStop(1,r.col);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0,0,u*0.17,u*0.78,0,0,TAU); ctx.fill();
  ctx.fillStyle = r.col;
  ctx.beginPath();
  ctx.moveTo(-u*0.42,u*0.66); ctx.lineTo(u*0.42,u*0.66); ctx.lineTo(0,u*0.44);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2e4a72";                    // canopy
  ctx.beginPath(); ctx.ellipse(0,-u*0.16,u*0.11,u*0.30,0,0,TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,240,210,0.8)";
  ctx.beginPath(); ctx.ellipse(u*0.04,-u*0.26,u*0.045,u*0.16,0.3,0,TAU); ctx.fill();
  // prop blur at the nose
  ctx.strokeStyle = "rgba(60,50,44,0.4)"; ctx.lineWidth = Math.max(1,u*0.05);
  ctx.beginPath(); ctx.ellipse(0,-u*0.80,u*0.52,u*0.10,0,0,TAU); ctx.stroke();
  ctx.restore();
  // name capsule only for the two nearest rivals; the rest
  // get a small coloured arrow so the sky stays readable
  if (!showLabel && p.z < 1500){
    ctx.fillStyle=r.col;
    ctx.beginPath();
    ctx.moveTo(p.x,p.y-u-14); ctx.lineTo(p.x-6,p.y-u-24); ctx.lineTo(p.x+6,p.y-u-24);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle="rgba(255,248,235,0.8)"; ctx.lineWidth=1; ctx.stroke();
  }
  if (showLabel && p.z < 1100){
    ctx.font = "800 "+clamp(p.s*6.5,9,14)+"px 'Segoe UI',sans-serif";
    ctx.textAlign = "center";
    const tw = ctx.measureText(r.name).width + 14;
    ctx.fillStyle = "rgba(15,20,32,0.72)";
    ctx.beginPath(); ctx.roundRect(p.x-tw/2, p.y-u-24, tw, 18, 6); ctx.fill();
    ctx.strokeStyle="rgba(255,240,214,0.45)"; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle = r.col;
    ctx.beginPath(); ctx.arc(p.x-tw/2+10, p.y-u-15, 3.4, 0, TAU); ctx.fill();
    ctx.fillStyle = "#fff3da";
    ctx.fillText(r.name, p.x+6, p.y-u-11);
  }
}
function drawStormWorld(){
  drawRainbowArc(coastX(2450)+430, 6, 2450, 640, 0.215); // rainbow -20%
  drawStormCell();
  drawWaterfall();
  drawLighthouse();
  drawBoats();
  drawFireworks();
  const sorted = RIVALS.slice().sort((a,b)=>{
    const pa = rivalPos(a), pb = rivalPos(b);
    return Math.hypot(pb.x-cam.x,pb.z-cam.z) - Math.hypot(pa.x-cam.x,pa.z-cam.z);
  });
  const labelled=new Set(RIVALS.map(r=>{
      const pp=rivalPos(r), pr=project(pp.x,pp.y,pp.z);
      return {r, z:pr?pr.z:1e9};
    }).filter(o=>o.z>14&&o.z<1150).sort((a,b)=>a.z-b.z).slice(0,2).map(o=>o.r));
  for (const r of sorted) drawRival(r, labelled.has(r));
}
/* screen-space weather: rain streaks, windshield drops, flash */
function drawWeatherOverlay(){
  if (S.lightning > 0.02){
    ctx.fillStyle = "rgba(210,228,255,"+(0.20*S.lightning)+")";
    ctx.fillRect(0,0,W,H);
  }
  const rain = S.rain || 0;
  if (rain < 0.04 || S.mode === "title") return;
  ctx.strokeStyle = "rgba(215,232,252,"+(0.07+rain*0.15)+")"; // less windshield fog
  ctx.lineWidth = 1.4; ctx.lineCap = "round";
  ctx.beginPath();
  const n = Math.floor(40 + rain*110);
  for (let i=0;i<n;i++){
    const x = ((hash2(i,101)*1.3 + S.t*0.55*(0.6+hash2(i,102))) % 1.3 - 0.15) * W;
    const y = ((hash2(i,103) + S.t*(0.9+hash2(i,104)*0.7)) % 1) * H;
    const len = 13 + rain*22 + hash2(i,105)*12;
    ctx.moveTo(x,y); ctx.lineTo(x-len*0.36, y+len);
  }
  ctx.stroke();
  if (S.cam === "cockpit"){
    // droplets beading and crawling on the windshield
    for (let i=0;i<26;i++){
      const x = hash2(i,111)*W;
      const y = ((hash2(i,112) + S.t*0.012*(1+hash2(i,113)*2)) % 1) * H*0.72;
      const r = 1.6 + hash2(i,114)*3.4;
      const g = ctx.createRadialGradient(x-r*0.3,y-r*0.3,0.3,x,y,r);
      g.addColorStop(0,"rgba(255,255,255,0.55)");
      g.addColorStop(0.6,"rgba(190,220,250,0.30)");
      g.addColorStop(1,"rgba(170,205,245,0.05)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x,y,r,0,TAU); ctx.fill();
      if (hash2(i,115) > 0.72){
        ctx.strokeStyle = "rgba(205,230,252,0.35)"; ctx.lineWidth = r*0.5;
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-r*1.6, y+r*5); ctx.stroke();
      }
    }
  }
}
