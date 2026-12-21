/* ---------------- camera & projection ---------------- */
let cam={x:0,y:140,z:0}, F={x:0,y:0,z:1}, R={x:1,y:0,z:0}, U={x:0,y:1,z:0};
let camRoll=0, focal=600;
function setupCamera(){
  const chase = S.cam==="chase" || S.mode==="title";
  const cp = chase ? S.pitch*0.45-0.10 : S.pitch;
  const sh=Math.sin(S.heading), ch=Math.cos(S.heading);
  F={x:sh*Math.cos(cp), y:Math.sin(cp), z:ch*Math.cos(cp)};
  R={x:ch, y:0, z:-sh};
  U={x:F.y*R.z-F.z*R.y, y:F.z*R.x-F.x*R.z, z:F.x*R.y-F.y*R.x};
  if (chase){
    cam={ x:S.x-F.x*34, y:S.y-F.y*34+11, z:S.z-F.z*34 };
    camRoll=S.roll*0.55;
  } else {
    cam={ x:S.x+F.x*2, y:S.y+2.6, z:S.z+F.z*2 };
    camRoll=S.roll*0.92;
  }
  focal=H*0.92;
}
function project(x,y,z){
  const dx=x-cam.x, dy=y-cam.y, dz=z-cam.z;
  const cz=dx*F.x+dy*F.y+dz*F.z;
  if (cz<2.5) return null;
  let sx=(dx*R.x+dy*R.y+dz*R.z)/cz*focal;
  let sy=-(dx*U.x+dy*U.y+dz*U.z)/cz*focal;
  const cr=Math.cos(camRoll), sr=Math.sin(camRoll);
  const rx=sx*cr-sy*sr, ry=sx*sr+sy*cr;
  return { x:W/2+rx, y:H/2+ry, z:cz, s:focal/cz };
}
function poly(pts, fill){
  ctx.beginPath();
  ctx.moveTo(pts[0].x,pts[0].y);
  for(let i=1;i<pts.length;i++) ctx.lineTo(pts[i].x,pts[i].y);
  ctx.closePath(); ctx.fillStyle=fill; ctx.fill();
}
function fogMix(rgb, dist){
  const f=clamp((dist-420)/1750,0,0.86);
  return "rgb("+Math.round(lerp(rgb[0],FOG[0],f))+","+Math.round(lerp(rgb[1],FOG[1],f))+","+
         Math.round(lerp(rgb[2],FOG[2],f))+")";
}

/* ---------------- sky, sun, ridges ---------------- */
function drawSky(){
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,"#2e4a7d"); g.addColorStop(0.30,"#6d7cae");
  g.addColorStop(0.52,"#c98d8e"); g.addColorStop(0.66,"#f2a868");
  g.addColorStop(0.78,"#ffd9a0"); g.addColorStop(1,"#f7c489");
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  // low warm sun with layered glow, parallaxes with heading
  const rel=((SUN_BEARING-S.heading)%TAU+TAU)%TAU;
  const relS=rel>Math.PI?rel-TAU:rel;
  if (Math.abs(relS)<1.45){
    const sx=W/2+Math.tan(relS)*focal*0.92;
    const sy=H*0.40 - S.pitch*H*0.55;
    let glow=ctx.createRadialGradient(sx,sy,4,sx,sy,H*0.62);
    glow.addColorStop(0,"rgba(255,196,110,0.55)");
    glow.addColorStop(0.35,"rgba(255,150,80,0.22)");
    glow.addColorStop(1,"rgba(255,150,80,0)");
    ctx.fillStyle=glow; ctx.fillRect(sx-H*0.62,sy-H*0.62,H*1.24,H*1.24);
    glow=ctx.createRadialGradient(sx,sy,2,sx,sy,H*0.16);
    glow.addColorStop(0,"rgba(255,246,220,0.98)");
    glow.addColorStop(0.25,"rgba(255,214,140,0.75)");
    glow.addColorStop(1,"rgba(255,190,110,0)");
    ctx.fillStyle=glow; ctx.fillRect(sx-H*0.16,sy-H*0.16,H*0.32,H*0.32);
    ctx.beginPath(); ctx.arc(sx,sy,H*0.026,0,TAU);
    ctx.fillStyle="#fff0d0"; ctx.fill();
  }
  // three hazy mountain silhouette layers
  const layers=[
    {amp:0.040,base:0.545,col:"rgba(150,130,170,0.45)",seed:1.7,par:0.35},
    {amp:0.062,base:0.580,col:"rgba(116,102,150,0.60)",seed:4.3,par:0.55},
    {amp:0.092,base:0.615,col:"rgba(84,78,122,0.78)",seed:8.1,par:0.8}];
  for (const layer of layers){
    ctx.beginPath(); ctx.moveTo(-4,H);
    for(let x=-4;x<=W+8;x+=12){
      const a=S.heading*layer.par + x/W*1.6 + layer.seed;
      const hgt=(Math.sin(a*2.7)*0.5+Math.sin(a*6.1+1.4)*0.33+Math.sin(a*11.9)*0.17)*layer.amp;
      const y=H*(layer.base-Math.abs(hgt)-layer.amp*0.3)
              + S.pitch*H*0.34 + camRoll*(x-W/2)*0.55;
      ctx.lineTo(x,y);
    }
    ctx.lineTo(W+4,H); ctx.closePath(); ctx.fillStyle=layer.col; ctx.fill();
  }
}

/* ---------------- clouds: pre-rendered cumulus sprites ---------------- */
function makeCloudSprite(seed){
  const c=document.createElement("canvas"); c.width=512; c.height=256;
  const g=c.getContext("2d");
  const puffs=[];
  const n=15;
  for(let i=0;i<n;i++){
    const t=i/(n-1);
    const px=70+t*372+(hash2(seed,i)-0.5)*46;
    const dome=Math.sin(t*Math.PI);
    const py=168-dome*(58+hash2(i,seed)*44)+(hash2(seed,i+30)-0.5)*20;
    const r=34+dome*44+hash2(seed,i+60)*26;
    puffs.push({px,py,r});
  }
  // shadowed body first (grey-blue underside)
  for(const p of puffs){
    const gr=g.createRadialGradient(p.px,p.py-p.r*0.45,p.r*0.12,p.px,p.py,p.r);
    gr.addColorStop(0,"rgba(255,240,222,0.96)");
    gr.addColorStop(0.55,"rgba(238,214,205,0.88)");
    gr.addColorStop(0.85,"rgba(158,152,182,0.55)");
    gr.addColorStop(1,"rgba(140,140,175,0)");
    g.fillStyle=gr;
    g.beginPath(); g.ellipse(p.px,p.py,p.r*1.28,p.r*0.82,0,0,TAU); g.fill();
  }
  // flat-ish base shadow
  const bg=g.createLinearGradient(0,150,0,215);
  bg.addColorStop(0,"rgba(120,118,160,0)");
  bg.addColorStop(1,"rgba(110,108,152,0.38)");
  g.fillStyle=bg;
  g.beginPath(); g.ellipse(256,182,205,34,0,0,TAU); g.fill();
  // warm sunlit crowns, offset toward the sun (right)
  for(const p of puffs){
    const gr=g.createRadialGradient(p.px+p.r*0.34,p.py-p.r*0.52,2,
                                    p.px+p.r*0.2,p.py-p.r*0.3,p.r*0.85);
    gr.addColorStop(0,"rgba(255,252,240,0.95)");
    gr.addColorStop(0.6,"rgba(255,226,190,0.45)");
    gr.addColorStop(1,"rgba(255,214,170,0)");
    g.fillStyle=gr;
    g.beginPath(); g.ellipse(p.px+p.r*0.16,p.py-p.r*0.34,p.r*0.95,p.r*0.58,0,0,TAU); g.fill();
  }
  return c;
}
function makeCirrusSprite(){
  const c=document.createElement("canvas"); c.width=640; c.height=96;
  const g=c.getContext("2d");
  for(let i=0;i<26;i++){
    const y=18+hash2(i,5)*58, len=180+hash2(i,6)*380, x=hash2(i,7)*220;
    const gr=g.createLinearGradient(x,0,x+len,0);
    gr.addColorStop(0,"rgba(255,232,214,0)");
    gr.addColorStop(0.5,"rgba(255,236,220,"+(0.10+hash2(i,8)*0.16)+")");
    gr.addColorStop(1,"rgba(255,232,214,0)");
    g.fillStyle=gr;
    g.beginPath(); g.ellipse(x+len/2,y,len/2,3.5+hash2(i,9)*6,0,0,TAU); g.fill();
  }
  return c;
}
const CLOUD_SPRITES=[makeCloudSprite(3),makeCloudSprite(17),makeCloudSprite(29),makeCloudSprite(43)];
const CIRRUS=makeCirrusSprite();
const CLOUDS=[];
for(let i=0;i<30;i++){
  const far=i>=20;
  CLOUDS.push({ x:(hash2(i,11)-0.5)*(far?9000:5600),
                y:far?520+hash2(i,12)*220:350+hash2(i,12)*200,
                z:hash2(i,13)*6800-700, s:(far?340:170)+hash2(i,14)*(far?300:190),
                spr:i%4, drift:0.6+hash2(i,15)*0.9 });
}
function drawClouds(){
  // thin high cirrus, slow parallax
  for(let i=0;i<5;i++){
    const rel=((i*1.37+0.4-S.heading*0.85)%TAU+TAU)%TAU;
    const rs=rel>Math.PI?rel-TAU:rel;
    if (Math.abs(rs)>1.3) continue;
    const x=W/2+Math.tan(rs)*focal*0.9, y=H*(0.10+i*0.055)+S.pitch*H*0.3;
    const w=W*0.62;
    ctx.globalAlpha=0.75;
    ctx.drawImage(CIRRUS,x-w/2,y-w*0.075,w,w*0.15);
    ctx.globalAlpha=1;
  }
  const list=[];
  for(const c of CLOUDS){
    let cz=c.z+S.t*c.drift*3;
    while (cz<S.z-800) cz+=6800;
    while (cz>S.z+6000) cz-=6800;
    const p=project(c.x,c.y,cz);
    if (p) list.push({p,c});
  }
  list.sort((a,b)=>b.p.z-a.p.z);
  for(const {p,c} of list){
    const w=c.s*p.s*2.1;
    if (w<26||p.x<-w||p.x>W+w) continue;
    ctx.globalAlpha=clamp(1.2-p.z/4200,0.18,0.94);
    ctx.drawImage(CLOUD_SPRITES[c.spr],p.x-w/2,p.y-w*0.25,w,w*0.5);
  }
  ctx.globalAlpha=1;
}

/* ---------------- terrain: triangle-lit, geographic zoning ---------------- */
const FIELD_COLS=[[122,148,78],[142,158,84],[104,138,72],[196,170,96],[206,152,86],
                  [152,168,92],[176,140,92],[112,146,88],[214,188,116],[130,152,76]];
function groundColor(x,z,h){
  const rd=Math.abs(x-riverX(z));
  if (rd<40){ // river: deep teal centre, sun-glitter band on sun side
    const edge=rd/40;
    let c=mix3([30,96,128],[74,150,168],edge);
    const glitter=smoothNoise(x*0.05,z*0.05+S.t*0.7);
    if (rd>12&&rd<30&&glitter>0.62) c=mix3(c,[255,214,150],0.45);
    return c;
  }
  if (rd<60) return mix3([206,182,138],[188,164,118],smoothNoise(x*0.02,z*0.02));
  const slopeN=smoothNoise(x*0.003+51,z*0.003+23);
  if (h>215) return mix3([196,178,168],[238,224,210],clamp((h-215)/130,0,1)); // warm peaks
  if (h>140) return mix3([128,116,104],[168,148,130],slopeN);
  if (h>102) return mix3([92,116,84],[122,132,92],slopeN);
  const forest=smoothNoise(x*0.0016+31,z*0.0016+17);
  const jitter=0.92+smoothNoise(x*0.012,z*0.012)*0.16;
  if (forest>0.64){
    const c=mix3([44,92,58],[66,116,66],smoothNoise(x*0.008,z*0.008));
    return [c[0]*jitter,c[1]*jitter,c[2]*jitter];
  }
  // large field parcels, colour eased by noise so no checkerboard
  const px=Math.floor(x/340), pz=Math.floor(z/340);
  const c1=FIELD_COLS[Math.floor(hash2(px,pz)*FIELD_COLS.length)%FIELD_COLS.length];
  const c2=FIELD_COLS[Math.floor(hash2(px+7,pz+3)*FIELD_COLS.length)%FIELD_COLS.length];
  const blend=smoothNoise(x*0.0011+90,z*0.0011+40);
  const c=mix3(c1,c2,blend*0.55);
  return [c[0]*jitter,c[1]*jitter,c[2]*jitter];
}
function triShade(a,b,c){
  // a,b,c: [x,h,z] corners; per-triangle normal vs sun
  const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2];
  const vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
  let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
  const l=Math.hypot(nx,ny,nz)||1; nx/=l; ny/=l; nz/=l;
  if (ny<0){ nx=-nx; ny=-ny; nz=-nz; }
  const d=Math.max(0,nx*SUN[0]+ny*SUN[1]+nz*SUN[2]);
  return 0.58+0.62*d;
}
function drawTerrain(){
  const step=56, ext=1750;
  const gx=Math.round(cam.x/step)*step, gz=Math.round(cam.z/step)*step;
  const tris=[];
  for(let ix=-ext;ix<ext;ix+=step){
    for(let iz=-ext*0.35;iz<ext;iz+=step){
      const x=gx+ix, z=gz+iz;
      const dx=x-cam.x, dz=z-cam.z;
      if (dx*dx+dz*dz>ext*ext) continue;
      const cs=[[x,z],[x+step,z],[x+step,z+step],[x,z+step]];
      const hs=cs.map(([cx,cz])=>terrainHeight(cx,cz));
      const pts=[]; let ok=true;
      for(let i=0;i<4;i++){
        const p=project(cs[i][0],hs[i],cs[i][1]);
        if(!p){ ok=false; break; }
        pts.push(p);
      }
      if(!ok) continue;
      // alternate diagonal by hash so the mesh reads organic
      const flip=hash2(x/step,z/step)>0.5;
      const idx=flip?[[0,1,3],[1,2,3]]:[[0,1,2],[0,2,3]];
      for(const [ia,ib,ic] of idx){
        const mx=(cs[ia][0]+cs[ib][0]+cs[ic][0])/3;
        const mz=(cs[ia][1]+cs[ib][1]+cs[ic][1])/3;
        const mh=(hs[ia]+hs[ib]+hs[ic])/3;
        const d=(pts[ia].z+pts[ib].z+pts[ic].z)/3;
        let col=groundColor(mx,mz,mh);
        let shade=triShade([cs[ia][0],hs[ia],cs[ia][1]],
                           [cs[ib][0],hs[ib],cs[ib][1]],
                           [cs[ic][0],hs[ic],cs[ic][1]]);
        // field furrows, fading with distance
        if (mh<102 && Math.abs(mx-riverX(mz))>62 && d<820){
          const parcel=hash2(Math.floor(mx/340),Math.floor(mz/340));
          const ang=parcel*Math.PI;
          const fur=Math.sin((mx*Math.cos(ang)+mz*Math.sin(ang))*0.42);
          shade*=1+fur*0.045*(1-d/820);
        }
        // warm sun-kiss on high ground
        if (mh>120) col=mix3(col,[255,196,140],clamp((mh-120)/300,0,0.35));
        tris.push({pts:[pts[ia],pts[ib],pts[ic]],d,
          fill:fogMix([clamp(col[0]*shade,0,255),clamp(col[1]*shade,0,255),
                       clamp(col[2]*shade,0,255)],d)});
      }
    }
  }
  tris.sort((a,b)=>b.d-a.d);
  for(const t of tris){ poly(t.pts,t.fill);
    ctx.strokeStyle=t.fill; ctx.lineWidth=1.1;
    ctx.beginPath(); ctx.moveTo(t.pts[0].x,t.pts[0].y);
    ctx.lineTo(t.pts[1].x,t.pts[1].y); ctx.lineTo(t.pts[2].x,t.pts[2].y);
    ctx.closePath(); ctx.stroke(); }
  drawCloudShadows();
  drawRunway(); drawObjects();
}
function drawCloudShadows(){
  for(let i=0;i<8;i++){
    let x=((hash2(i,21)*4200-2100)+S.t*(6+i))%4200-2100+S.x*0.92;
    let z=((hash2(i,22)*4200-900)+S.t*2.2)%4200-900+Math.floor(S.z/4200)*4200;
    if (z<S.z-900) z+=4200;
    const p=project(x,terrainHeight(x,z)+1.2,z);
    if(!p||p.z>1900) continue;
    const r=clamp(p.s*230,20,420);
    const g=ctx.createRadialGradient(p.x,p.y,r*0.1,p.x,p.y,r);
    g.addColorStop(0,"rgba(38,34,66,0.20)");
    g.addColorStop(0.7,"rgba(38,34,66,0.10)");
    g.addColorStop(1,"rgba(38,34,66,0)");
    ctx.save(); ctx.translate(p.x,p.y); ctx.scale(1,0.36); ctx.translate(-p.x,-p.y);
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(p.x,p.y,r,0,TAU); ctx.fill();
    ctx.restore();
  }
}
function groundQuad(x0,z0,x1,z1,yOff,col){
  const pts=[];
  for(const [x,z] of [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]){
    const p=project(x,terrainHeight(x,z)+yOff,z);
    if(!p) return; pts.push(p);
  }
  poly(pts,col);
}
function drawRunway(){
  const d=Math.hypot(cam.x,cam.z-200);
  if (d>2400) return;
  groundQuad(-RUNWAY.halfW-7,RUNWAY.z0-14,RUNWAY.halfW+7,RUNWAY.z1+14,0.25,"#6d7a5e");
  groundQuad(-RUNWAY.halfW,RUNWAY.z0,RUNWAY.halfW,RUNWAY.z1,0.45,"#3a3f47");
  groundQuad(-RUNWAY.halfW,RUNWAY.z0,-RUNWAY.halfW+1.6,RUNWAY.z1,0.6,"#e8e2d2");
  groundQuad(RUNWAY.halfW-1.6,RUNWAY.z0,RUNWAY.halfW,RUNWAY.z1,0.6,"#e8e2d2");
  for(let z=RUNWAY.z0+26;z<RUNWAY.z1-20;z+=44)
    groundQuad(-1.1,z,1.1,z+22,0.6,"#f6ecd2");
  for(let i=-3;i<=3;i++)
    groundQuad(i*5.6-1.5,RUNWAY.z0+7,i*5.6+1.5,RUNWAY.z0+34,0.6,"#fff6e0");
  for(let i=-3;i<=3;i++)
    groundQuad(i*5.6-1.5,RUNWAY.z1-34,i*5.6+1.5,RUNWAY.z1-7,0.6,"#fff6e0");
  // touchdown zone marks
  for(const zz of [RUNWAY.z0+70,RUNWAY.z0+110])
    for(const sx of [-8,8]) groundQuad(sx-2.4,zz,sx+2.4,zz+26,0.6,"rgba(255,246,224,0.85)");
  for(let z=RUNWAY.z0;z<=RUNWAY.z1;z+=64){
    for(const sx of [-RUNWAY.halfW-2.5,RUNWAY.halfW+2.5]){
      const p=project(sx,1.2,z); if(!p) continue;
      const r=clamp(p.s*0.55,1,4.5);
      ctx.beginPath(); ctx.arc(p.x,p.y,r*2.6,0,TAU);
      ctx.fillStyle="rgba(255,196,110,0.22)"; ctx.fill();
      ctx.beginPath(); ctx.arc(p.x,p.y,r,0,TAU);
      ctx.fillStyle="#ffe2a0"; ctx.fill();
    }
  }
  drawBuilding(70,60,44,15,70,[186,178,164],"#8a4a3a");
  drawBuilding(96,190,30,20,30,[216,204,182],"#5a6a7a");
  drawBuilding(-84,120,36,12,54,[200,180,148],"#7a4a34");
  drawBuilding(-70,300,26,10,34,[226,216,196],"#96503c");
  drawBuilding(120,330,40,13,58,[174,182,188],"#6a7c8c");
  drawWindsock();
}
function drawBuilding(x,z,w,h,d,wall,roof){
  const y0=terrainHeight(x,z);
  const c=[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
  const faces=[];
  for(let i=0;i<4;i++){
    const [ax,az]=c[i],[bx,bz]=c[(i+1)%4];
    const pts=[project(ax,y0,az),project(bx,y0,bz),project(bx,y0+h,bz),project(ax,y0+h,az)];
    if (pts.some(p=>!p)) continue;
    // shade by face normal vs sun
    const nx=(bz-az), nz=-(bx-ax), nl=Math.hypot(nx,nz)||1;
    const lit=0.55+0.6*Math.max(0,(nx/nl)*SUN[0]+(nz/nl)*SUN[2]);
    faces.push({pts,d:pts[0].z,shade:lit});
  }
  faces.sort((a,b)=>b.d-a.d);
  for(const f of faces)
    poly(f.pts,fogMix([wall[0]*f.shade,wall[1]*f.shade,wall[2]*f.shade],f.d));
  const top=c.map(([cx,cz])=>project(cx,y0+h,cz));
  if (top.every(p=>p)) poly(top,roof);
  ctx.fillStyle="rgba(255,216,140,0.95)";
  for(let i=0;i<5;i++){
    const p=project(x-w/2+(i+0.5)*w/5, y0+h*0.55, z-d/2-0.2);
    if(p) ctx.fillRect(p.x-1.6,p.y-2.2,3.2,4.4);
  }
}
function drawWindsock(){
  const x=44,z=150,y0=terrainHeight(x,z);
  const base=project(x,y0,z), top=project(x,y0+17,z);
  if(!base||!top) return;
  ctx.strokeStyle="rgba(240,240,235,0.9)"; ctx.lineWidth=clamp(top.s*0.5,1,3);
  ctx.beginPath(); ctx.moveTo(base.x,base.y); ctx.lineTo(top.x,top.y); ctx.stroke();
  // sock streams downwind, droop inversely with wind speed
  const droop=clamp(1.15-S.windSpd*0.085,0.12,1);
  const len=15, dir=S.windDir+Math.PI;   // blows toward
  const pts=[];
  for(let i=0;i<=4;i++){
    const f=i/4, flap=Math.sin(S.t*6+f*5)*1.6*f;
    const px=x+Math.sin(dir)*len*f, pz=z+Math.cos(dir)*len*f;
    const py=y0+17-droop*7*f*f+flap*0.4;
    const p=project(px,py,pz); if(!p) return;
    pts.push({p,r:clamp(top.s*(1.7-f*1.1),1,7)});
  }
  for(let i=0;i<4;i++){
    ctx.strokeStyle=i%2?"#f4f0e4":"#ff7a3d";
    ctx.lineWidth=pts[i].r*1.7; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(pts[i].p.x,pts[i].p.y);
    ctx.lineTo(pts[i+1].p.x,pts[i+1].p.y); ctx.stroke();
  }
}
function drawObjects(){
  const trees=[];
  const cell=64, ext=1050;
  const gx=Math.round(cam.x/cell)*cell, gz=Math.round(cam.z/cell)*cell;
  for(let ix=-ext;ix<ext;ix+=cell) for(let iz=-ext*0.3;iz<ext;iz+=cell){
    const x=gx+ix+(hash2(ix,gz+iz)-0.5)*44, z=gz+iz+(hash2(gx+ix,iz)-0.5)*44;
    if (Math.abs(x)<95 && z>-220 && z<640) continue;
    if (Math.abs(x-riverX(z))<52) continue;
    const density=smoothNoise(x*0.0016+31,z*0.0016+17);
    if (hash2(x*0.37,z*0.37) > density*0.95) continue;
    const p=project(x,terrainHeight(x,z),z);
    if (p && p.z<1150) trees.push({x,z,p,h:13+hash2(z,x)*11});
  }
  trees.sort((a,b)=>b.p.z-a.p.z);
  for(const t of trees){
    const s=t.p.s, hh=t.h*s, ww=hh*0.34;
    if (hh<3) continue;
    // long golden-hour shadow away from sun
    ctx.strokeStyle="rgba(40,36,60,0.28)"; ctx.lineWidth=Math.max(1,ww*0.16);
    ctx.beginPath(); ctx.moveTo(t.p.x,t.p.y);
    ctx.lineTo(t.p.x-hh*0.85,t.p.y+hh*0.16); ctx.stroke();
    ctx.fillStyle="rgba(70,48,32,0.9)";
    ctx.fillRect(t.p.x-ww*0.07,t.p.y-hh*0.16,ww*0.14,hh*0.16);
    for(let i=0;i<3;i++){
      const w=ww*(1-i*0.26), yBase=t.p.y-hh*(0.10+i*0.27), yTop=yBase-hh*0.42;
      const shade=0.66+i*0.18;
      // lit right half, shaded left half
      ctx.beginPath();
      ctx.moveTo(t.p.x-w/2,yBase); ctx.lineTo(t.p.x,yBase); ctx.lineTo(t.p.x,yTop);
      ctx.closePath();
      ctx.fillStyle=fogMix([30*shade+14,84*shade+12,44*shade+8],t.p.z); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(t.p.x,yBase); ctx.lineTo(t.p.x+w/2,yBase); ctx.lineTo(t.p.x,yTop);
      ctx.closePath();
      ctx.fillStyle=fogMix([52*shade+26,122*shade+20,58*shade+12],t.p.z); ctx.fill();
    }
  }
  drawRings();
}
function drawRings(){
  const order=RINGS.map((r,i)=>({r,i})).sort((a,b)=>
    Math.hypot(b.r.x-cam.x,b.r.z-cam.z)-Math.hypot(a.r.x-cam.x,a.r.z-cam.z));
  for(const {r,i} of order){
    if (i<S.ring) continue;
    const centre=project(r.x,r.y,r.z);
    if(!centre || centre.z>2600) continue;
    const active = i===S.ring;
    if (active){
      // light pillar beacon to the ground
      const gy=terrainHeight(r.x,r.z);
      const gp=project(r.x,gy,r.z);
      if (gp){
        const wTop=clamp(centre.s*7,3,26), wBot=clamp(gp.s*16,4,60);
        const lg=ctx.createLinearGradient(0,centre.y,0,gp.y);
        lg.addColorStop(0,"rgba(255,205,90,0.34)");
        lg.addColorStop(1,"rgba(255,205,90,0.02)");
        ctx.fillStyle=lg;
        ctx.beginPath();
        ctx.moveTo(centre.x-wTop,centre.y); ctx.lineTo(centre.x+wTop,centre.y);
        ctx.lineTo(gp.x+wBot,gp.y); ctx.lineTo(gp.x-wBot,gp.y);
        ctx.closePath(); ctx.fill();
      }
      // dashed guide path from aircraft to ring
      ctx.fillStyle="rgba(255,222,150,0.75)";
      for(let k=1;k<=7;k++){
        const f=k/8;
        const p=project(lerp(S.x,r.x,f),lerp(S.y,r.y,f)+Math.sin(f*Math.PI)*6,lerp(S.z,r.z,f));
        if(!p) continue;
        ctx.beginPath(); ctx.arc(p.x,p.y,clamp(p.s*0.85,1.2,4.5),0,TAU); ctx.fill();
      }
    }
    const pts=[];
    for(let a=0;a<=56;a++){
      const th=a/56*TAU;
      const p=project(r.x+Math.cos(th)*RING_R, r.y+Math.sin(th)*RING_R, r.z);
      if(p) pts.push(p);
    }
    if (pts.length<10) continue;
    const lw=clamp(centre.s*2.7,2,15);
    const pulse=active?0.78+0.22*Math.sin(S.t*5):0.6;
    ctx.lineJoin="round";
    const trace=()=>{ ctx.beginPath();
      pts.forEach((p,j)=> j?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
      ctx.closePath(); };
    // outer glow
    ctx.save();
    ctx.shadowColor=active?"rgba(255,180,40,0.9)":"rgba(90,215,245,0.7)";
    ctx.shadowBlur=active?26:12;
    trace(); ctx.lineWidth=lw*1.5;
    ctx.strokeStyle=active?"rgba(255,176,32,"+(0.35*pulse)+")":"rgba(64,200,235,0.20)";
    ctx.stroke();
    ctx.restore();
    // tube body + rotating dashes + hot core highlight
    trace(); ctx.lineWidth=lw;
    ctx.strokeStyle=active?"rgba(255,190,44,"+pulse+")":"rgba(96,212,242,0.8)";
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([lw*2.2,lw*1.5]);
    ctx.lineDashOffset=-S.t*(active?46:16);
    trace(); ctx.lineWidth=lw*0.62;
    ctx.strokeStyle=active?"rgba(255,232,170,"+pulse+")":"rgba(220,250,255,0.8)";
    ctx.stroke();
    ctx.restore();
    trace(); ctx.lineWidth=Math.max(1,lw*0.20);
    ctx.strokeStyle=active?"rgba(255,252,235,"+pulse+")":"rgba(240,254,255,0.9)";
    ctx.stroke();
    if (active){
      ctx.fillStyle="rgba(255,210,80,"+pulse+")";
      const cx=centre.x, cy=centre.y-RING_R*centre.s-lw*2.4, s=clamp(centre.s*5,6,20);
      ctx.beginPath(); ctx.moveTo(cx-s,cy-s); ctx.lineTo(cx+s,cy-s); ctx.lineTo(cx,cy+s*0.4);
      ctx.closePath(); ctx.fill();
      ctx.font="700 "+clamp(centre.s*7,11,18)+"px 'Segoe UI',sans-serif";
      ctx.textAlign="center";
      ctx.fillStyle="rgba(30,26,48,0.55)";
      const label=Math.round(Math.hypot(r.x-S.x,r.z-S.z))+" m";
      const tw=ctx.measureText(label).width+16;
      ctx.beginPath(); ctx.roundRect(cx-tw/2,cy+s*0.7,tw,23,7); ctx.fill();
      ctx.fillStyle="#ffe9a3"; ctx.fillText(label,cx,cy+s*0.7+16);
    }
  }
}
