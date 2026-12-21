/* ---------------- camera & projection ---------------- */
let cam={x:0,y:140,z:0}, F={x:0,y:0,z:1}, R={x:1,y:0,z:0}, U={x:0,y:1,z:0};
let camRoll=0, focal=600, smCp=null, smRoll=null;
function setupCamera(){
  const chase = S.cam==="chase" || S.mode==="title";
  // chase camera pitches gentler than the plane and follows
  // on a spring, so attitude changes feel damped, not locked
  let cpT = chase ? S.pitch*0.36-0.08 : S.pitch;
  if (smCp==null||Math.abs(smCp-cpT)>0.6) smCp=cpT;
  smCp+=(cpT-smCp)*(chase?0.10:0.35);
  const cp=smCp;
  const sh=Math.sin(S.heading), ch=Math.cos(S.heading);
  F={x:sh*Math.cos(cp), y:Math.sin(cp), z:ch*Math.cos(cp)};
  R={x:ch, y:0, z:-sh};
  U={x:F.y*R.z-F.z*R.y, y:F.z*R.x-F.x*R.z, z:F.x*R.y-F.y*R.x};
  if (chase){
    cam={ x:S.x-F.x*34, y:S.y-F.y*34+11, z:S.z-F.z*34 };
    const rollT=S.roll*0.55;
    if (smRoll==null||Math.abs(smRoll-rollT)>0.9) smRoll=rollT;
    smRoll+=(rollT-smRoll)*0.10; camRoll=smRoll;
  } else {
    cam={ x:S.x+F.x*2, y:S.y+2.6, z:S.z+F.z*2 };
    camRoll=S.roll*0.92;
  }
  focal=H*(0.92+(S.fovKick||0));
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
  const f=clamp((dist-540)/1750,0,0.76);
  const e=f*f*(3-2*f);   // haze eases in, no visible onset line
  return "rgb("+Math.round(lerp(rgb[0],FOG[0],e))+","+Math.round(lerp(rgb[1],FOG[1],e))+","+
         Math.round(lerp(rgb[2],FOG[2],e))+")";
}
function fogRGB(rgb, dist){
  const f=clamp((dist-540)/1750,0,0.76);
  const e=f*f*(3-2*f);
  return [lerp(rgb[0],FOG[0],e),lerp(rgb[1],FOG[1],e),lerp(rgb[2],FOG[2],e)];
}
function rgbStr(c){
  return "rgb("+Math.round(clamp(c[0],0,255))+","+Math.round(clamp(c[1],0,255))+","+
         Math.round(clamp(c[2],0,255))+")";
}

/* ---------------- sky, sun, ridges ---------------- */
function drawSky(){
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,"#141f47"); g.addColorStop(0.20,"#31427c");
  g.addColorStop(0.40,"#71588c"); g.addColorStop(0.58,"#c96a72");
  g.addColorStop(0.72,"#f08a5c"); g.addColorStop(0.86,"#ffb877");
  g.addColorStop(1,"#f2b183");
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  // first stars near the zenith, twinkling, parallaxed by heading
  for(let i=0;i<130;i++){
    const sx=((hash2(i,41)-S.heading*0.06)%1+1)%1*W;
    const sy=hash2(i,42)*H*0.34;
    const tw=0.35+0.65*Math.abs(Math.sin(S.t*1.7+i*2.3));
    ctx.fillStyle="rgba(255,246,226,"+(tw*(1-sy/(H*0.38))*0.85)+")";
    const r=hash2(i,43)>0.92?1.9:1.1;
    ctx.beginPath(); ctx.arc(sx,sy,r,0,TAU); ctx.fill();
  }
  // low warm sun with layered glow, parallaxes with heading
  const rel=((SUN_BEARING-S.heading)%TAU+TAU)%TAU;
  const relS=rel>Math.PI?rel-TAU:rel;
  if (Math.abs(relS)<1.45){
    const sx=W/2+Math.tan(relS)*focal*0.92;
    const sy=H*0.40 - S.pitch*H*0.55;
    let glow=ctx.createRadialGradient(sx,sy,4,sx,sy,H*0.62);
    glow.addColorStop(0,"rgba(255,190,104,0.48)");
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
    // anamorphic streak + ghost orbs toward frame centre (lens flare)
    const streak=ctx.createLinearGradient(sx-W*0.30,sy,sx+W*0.30,sy);
    streak.addColorStop(0,"rgba(255,190,110,0)");
    streak.addColorStop(0.5,"rgba(255,224,170,0.24)");
    streak.addColorStop(1,"rgba(255,190,110,0)");
    ctx.fillStyle=streak; ctx.fillRect(sx-W*0.30,sy-2.2,W*0.60,4.4);
    for(const [f,r,col] of [[0.34,30,"rgba(255,170,120,0.10)"],
                            [0.58,18,"rgba(150,205,255,0.07)"],
                            [0.82,44,"rgba(255,205,140,0.07)"]]){
      const gx=lerp(sx,W/2,f), gy=lerp(sy,H*0.46,f);
      const og=ctx.createRadialGradient(gx,gy,1,gx,gy,r);
      og.addColorStop(0,col); og.addColorStop(1,"rgba(255,190,110,0)");
      ctx.fillStyle=og; ctx.beginPath(); ctx.arc(gx,gy,r,0,TAU); ctx.fill();
    }
    // soft light shafts fanning down from the sun
    ctx.save(); ctx.translate(sx,sy);
    for(let i=0;i<5;i++){
      const a=0.55+i*0.24+Math.sin(S.t*0.11+i)*0.02;
      const lg=ctx.createLinearGradient(0,0,Math.cos(a)*H*0.85,Math.sin(a)*H*0.85);
      lg.addColorStop(0,"rgba(255,205,130,0.13)");
      lg.addColorStop(1,"rgba(255,205,130,0)");
      ctx.fillStyle=lg;
      ctx.beginPath(); ctx.moveTo(0,0);
      ctx.lineTo(Math.cos(a-0.045)*H*0.85,Math.sin(a-0.045)*H*0.85);
      ctx.lineTo(Math.cos(a+0.045)*H*0.85,Math.sin(a+0.045)*H*0.85);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // three hazy mountain silhouette layers
  const layers=[
    {amp:0.040,base:0.545,col:"rgba(150,130,170,0.45)",seed:1.7,par:0.35},
    {amp:0.062,base:0.580,col:"rgba(116,102,150,0.60)",seed:4.3,par:0.55},
    {amp:0.092,base:0.615,col:"rgba(84,78,122,0.78)",seed:8.1,par:0.8}];
  for (const layer of layers){
    const ridge=[];
    ctx.beginPath(); ctx.moveTo(-4,H);
    for(let x=-4;x<=W+8;x+=12){
      const a=S.heading*layer.par + x/W*1.6 + layer.seed;
      const hgt=(Math.sin(a*2.7)*0.5+Math.sin(a*6.1+1.4)*0.33+Math.sin(a*11.9)*0.17)*layer.amp;
      const y=H*(layer.base-Math.abs(hgt)-layer.amp*0.3)
              + S.pitch*H*0.34 + camRoll*(x-W/2)*0.55;
      ridge.push([x,y]); ctx.lineTo(x,y);
    }
    ctx.lineTo(W+4,H); ctx.closePath(); ctx.fillStyle=layer.col; ctx.fill();
    // snow-dusted crest catching the last light
    ctx.strokeStyle="rgba(255,238,224,0.30)"; ctx.lineWidth=1.4; ctx.lineJoin="round";
    ctx.beginPath();
    ridge.forEach(([x,y],i)=> i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.stroke();
    ctx.fillStyle="rgba(255,246,236,0.55)";
    for(let i=2;i<ridge.length-2;i++){
      const [x,y]=ridge[i];
      if (y<ridge[i-2][1]-7 && y<ridge[i+2][1]-7){
        ctx.beginPath();
        ctx.moveTo(x-13,y+11); ctx.lineTo(x,y-1); ctx.lineTo(x+13,y+11);
        ctx.lineTo(x+5,y+7); ctx.lineTo(x,y+12); ctx.lineTo(x-6,y+7);
        ctx.closePath(); ctx.fill();
      }
    }
  }
}

/* ---------------- clouds: pre-rendered cumulus sprites ---------------- */
function makeCloudSprite(seed){
  const c=document.createElement("canvas"); c.width=1024; c.height=512;
  const g=c.getContext("2d"); g.scale(2,2);   // 2x sprite: crisp at SS/DPR
  g.imageSmoothingEnabled=true; g.imageSmoothingQuality="high";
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
    gr.addColorStop(0.85,"rgba(92,88,148,0.78)"); // dark cloud base
    gr.addColorStop(1,"rgba(104,98,158,0)");
    g.fillStyle=gr;
    g.beginPath(); g.ellipse(p.px,p.py,p.r*1.28,p.r*0.82,0,0,TAU); g.fill();
  }
  // flat-ish base shadow
  const bg=g.createLinearGradient(0,150,0,215);
  bg.addColorStop(0,"rgba(120,118,160,0)");
  bg.addColorStop(1,"rgba(70,66,128,0.66)");
  g.fillStyle=bg;
  g.beginPath(); g.ellipse(256,182,205,34,0,0,TAU); g.fill();
  // warm sunlit crowns, offset toward the sun (right)
  for(const p of puffs){
    const gr=g.createRadialGradient(p.px+p.r*0.34,p.py-p.r*0.52,2,
                                    p.px+p.r*0.2,p.py-p.r*0.3,p.r*0.85);
    gr.addColorStop(0,"rgba(255,255,248,1)"); // sharp lit crown edge
    gr.addColorStop(0.6,"rgba(244,184,154,0.55)");
    gr.addColorStop(1,"rgba(255,214,170,0)");
    g.fillStyle=gr;
    g.beginPath(); g.ellipse(p.px+p.r*0.16,p.py-p.r*0.34,p.r*0.95,p.r*0.58,0,0,TAU); g.fill();
  }
  return c;
}
function makeCirrusSprite(){
  const c=document.createElement("canvas"); c.width=1280; c.height=192;
  const g=c.getContext("2d"); g.scale(2,2);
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
    ctx.globalAlpha=0.34;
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

/* ---------------- terrain: vertex-colour (Gouraud) ground ----
   Every colour zone blends into its neighbours: field parcels
   cross-fade at noise-wobbled borders with soft hedgerow lines,
   forest, altitude bands and the river bank are smoothstep
   mixes, and each triangle is gradient-filled between its
   vertex colours so no hard facet edge survives. */
const FIELD_COLS=[[110,150,70],[132,164,76],[92,138,64],[208,172,88],[216,150,78],
                  [146,172,84],[188,142,84],[100,150,82],[226,192,108],[118,156,68]];
function sstep(a,b,v){ const t=clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); }
function parcelCol(px,pz){
  return FIELD_COLS[Math.floor(hash2(px,pz)*FIELD_COLS.length)%FIELD_COLS.length];
}
function fieldColor(x,z){
  // bilinear cross-fade between parcel colours, sharpened so each
  // field keeps a pure heart and melts into the next at its border
  const P=340;
  const fx=x/P, fz=z/P;
  const px=Math.floor(fx), pz=Math.floor(fz);
  const wob=(smoothNoise(x*0.004+7,z*0.004+3)-0.5)*0.36;   // wobbled borders
  const ux=sstep(0.36,0.64,fx-px+wob), uz=sstep(0.36,0.64,fz-pz-wob);
  let c=mix3(mix3(parcelCol(px,pz),parcelCol(px+1,pz),ux),
             mix3(parcelCol(px,pz+1),parcelCol(px+1,pz+1),ux),uz);
  // within-field life: broad tonal drift + faint mowing bands
  const drift=0.94+smoothNoise(x*0.0035+21,z*0.0035+13)*0.12;
  const ang=hash2(px,pz)*Math.PI;
  const band=1+Math.sin((x*Math.cos(ang)+z*Math.sin(ang))*0.055)*0.028;
  c=[c[0]*drift*band,c[1]*drift*band,c[2]*drift*band];
  // soft hedgerow: a deep-green breath along the parcel border
  const dbx=Math.min(fx-px,1-(fx-px))*P, dbz=Math.min(fz-pz,1-(fz-pz))*P;
  const db=Math.min(dbx,dbz)+(smoothNoise(x*0.01+4,z*0.01+8)-0.5)*26;
  const hedge=Math.exp(-(db*db)/(2*17*17))*0.50;
  return mix3(c,[52,86,52],hedge);
}
function groundColor(x,z,h){
  const slopeN=smoothNoise(x*0.003+51,z*0.003+23);
  const jitter=0.97+smoothNoise(x*0.004,z*0.004)*0.06;
  // lowland: fields melting into forest by a soft density front
  let c=fieldColor(x,z);
  const forest=smoothNoise(x*0.0016+31,z*0.0016+17);
  const fMix=sstep(0.56,0.74,forest+(smoothNoise(x*0.01+2,z*0.01+6)-0.5)*0.08);
  if (fMix>0){
    const fc=mix3([44,92,58],[72,120,68],smoothNoise(x*0.008,z*0.008));
    c=mix3(c,fc,fMix);
  }
  // altitude bands cross-fade instead of stepping
  c=mix3(c,mix3([92,116,84],[124,134,92],slopeN),sstep(88,128,h));
  c=mix3(c,mix3([128,116,104],[170,150,132],slopeN),sstep(126,172,h));
  c=mix3(c,mix3([196,178,168],[240,226,212],clamp((h-205)/130,0,1)),sstep(188,248,h));
  c=[c[0]*jitter,c[1]*jitter,c[2]*jitter];
  // sunset bay: deep water -> glitter path -> foam -> wet sand
  const dSea = x - coastX(z) + (smoothNoise(x*0.006+3,z*0.006+11)-0.5)*36;
  if (dSea > -120){
    let sea = mix3([24,86,128],[64,150,178],clamp(dSea/420,0,1));
    const glit = smoothNoise(x*0.045,z*0.045+S.t*0.9);
    const spark = smoothNoise(x*0.15+4,z*0.15-S.t*1.6);
    // molten sun-glitter lane where the light strikes the bay
    const lane = Math.exp(-Math.pow((z-2450)/900,2));
    if (glit>0.50) sea = mix3(sea,[255,190,105],(0.25+0.55*lane)*(glit-0.50)/0.50);
    if (spark>0.76) sea = mix3(sea,[255,246,214],0.75);
    const foam = Math.exp(-Math.pow(dSea-6,2)/(2*16*16));
    sea = mix3(sea,[252,248,236],foam*0.85);
    const sand = mix3([226,198,150],[202,176,128],smoothNoise(x*0.02,z*0.02));
    const shore = mix3(sand, c, clamp((-dSea-34)/86,0,1));
    c = mix3(shore, sea, clamp((dSea+26)/52,0,1));
    if (dSea > 30) return c;
  }
  // river: water -> wet sand -> grassy bank, all gradient, edge
  // wobbled by noise so the shoreline meanders
  const rd=Math.abs(x-riverX(z))+(smoothNoise(x*0.008+15,z*0.008+1)-0.5)*22;
  if (rd<96){
    const edge=clamp(rd/46,0,1);
    let water=mix3([26,88,124],[88,164,178],edge);
    const glitter=smoothNoise(x*0.055,z*0.055+S.t*0.8);
    const sparkle=smoothNoise(x*0.16+9,z*0.16-S.t*1.4);
    const bands=0.5+0.5*Math.sin(z*0.021+S.t*1.3);   // alternating reflection bands
    if (glitter>0.55) water=mix3(water,[255,196,116],(0.22+0.5*bands)*(glitter-0.55)/0.45);
    if (sparkle>0.78) water=mix3(water,[255,244,210],0.7);
    const foamEdge=Math.exp(-Math.pow(rd-40,2)/(2*7*7))*
                   (0.35+0.65*smoothNoise(x*0.09,z*0.09+S.t*0.7));
    water=mix3(water,[248,252,246],foamEdge*0.75);
    const sand=mix3([214,190,144],[192,170,124],smoothNoise(x*0.02,z*0.02));
    const bank=mix3(sand,[118,142,84],sstep(58,96,rd));
    c=mix3(water,bank,sstep(34,54,rd));
  }
  return c;
}
function vertexShade(x,z){
  // smooth normal from the height field: lighting flows across
  // the mesh instead of snapping per triangle
  const e=30;
  const dx=terrainHeight(x+e,z)-terrainHeight(x-e,z);
  const dz=terrainHeight(x,z+e)-terrainHeight(x,z-e);
  let nx=-dx/(2*e), ny=1, nz=-dz/(2*e);
  const l=Math.hypot(nx,ny,nz); nx/=l; ny/=l; nz/=l;
  const d=Math.max(0,nx*SUN[0]+ny*SUN[1]+nz*SUN[2]);
  return 0.66+0.46*d;   // stronger hill shading: crests glow, lee slopes cool
}
function drawTerrain(){
  const dl=detailLevel();
  const step=dl>=2?36:dl===1?42:48, ext=1750;   // finer mesh at high quality
  const gx=Math.round(cam.x/step)*step, gz=Math.round(cam.z/step)*step;
  // shared vertex cache: colour, shade and haze are computed once
  // per grid vertex, so neighbouring triangles agree on the edge
  const cache=new Map();
  function vertex(x,z){
    const key=x+","+z;
    let v=cache.get(key);
    if (v) return v;
    const h=terrainHeight(x,z);
    const p=project(x,h,z);
    if (!p){ cache.set(key,null); return null; }
    let col=groundColor(x,z,h);
    const desat=clamp((p.z-520)/1350,0,1)*0.46; // mid desaturate, far blue-purple haze      // far ground desaturates
    const grey=(col[0]+col[1]+col[2])/3;
    col=mix3(col,[grey*0.90,grey*0.90,grey*1.14],desat);
    if (h>120) col=mix3(col,[255,196,140],clamp((h-120)/300,0,0.35));
    const shade=vertexShade(x,z);
    col=fogRGB([col[0]*shade,col[1]*shade,col[2]*shade],p.z);
    v={p,col};
    cache.set(key,v);
    return v;
  }
  const tris=[];
  for(let ix=-ext;ix<ext;ix+=step){
    for(let iz=-ext*0.35;iz<ext;iz+=step){
      const x=gx+ix, z=gz+iz;
      const dx=x-cam.x, dz=z-cam.z;
      if (dx*dx+dz*dz>ext*ext) continue;
      const vs=[vertex(x,z),vertex(x+step,z),vertex(x+step,z+step),vertex(x,z+step)];
      if (vs.some(v=>!v)) continue;
      const flip=hash2(x/step,z/step)>0.5;
      const idx=flip?[[0,1,3],[1,2,3]]:[[0,1,2],[0,2,3]];
      for(const [ia,ib,ic] of idx){
        const d=(vs[ia].p.z+vs[ib].p.z+vs[ic].p.z)/3;
        tris.push({a:vs[ia],b:vs[ib],c:vs[ic],d});
      }
    }
  }
  tris.sort((a,b)=>b.d-a.d);
  // Near triangles are subdivided with barycentric colour
  // interpolation (exact Gouraud); far ones take a gradient fill.
  function midV(u,v){
    return {p:{x:(u.p.x+v.p.x)/2,y:(u.p.y+v.p.y)/2},
            col:[(u.col[0]+v.col[0])/2,(u.col[1]+v.col[1])/2,(u.col[2]+v.col[2])/2]};
  }
  function fillTri(a,b,c,depth){
    if (depth>0){
      const ab=midV(a,b), bc=midV(b,c), ca=midV(c,a);
      fillTri(a,ab,ca,depth-1); fillTri(ab,b,bc,depth-1);
      fillTri(ca,bc,c,depth-1); fillTri(ab,bc,ca,depth-1);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(a.p.x,a.p.y); ctx.lineTo(b.p.x,b.p.y); ctx.lineTo(c.p.x,c.p.y);
    ctx.closePath();
    const fill=rgbStr([(a.col[0]+b.col[0]+c.col[0])/3,
                       (a.col[1]+b.col[1]+c.col[1])/3,
                       (a.col[2]+b.col[2]+c.col[2])/3]);
    ctx.fillStyle=fill; ctx.fill();
    ctx.strokeStyle=fill; ctx.lineWidth=1.15; ctx.stroke();
  }
  for(const t of tris){
    const {a,b,c}=t;
    const near2=dl>=2?620:480, near1=dl>=2?1150:950;
    if (t.d<near2){ fillTri(a,b,c,2); continue; }
    if (t.d<near1){ fillTri(a,b,c,1); continue; }
    ctx.beginPath();
    ctx.moveTo(a.p.x,a.p.y); ctx.lineTo(b.p.x,b.p.y); ctx.lineTo(c.p.x,c.p.y);
    ctx.closePath();
    const spread=Math.max(
      Math.abs(a.col[0]-b.col[0]),Math.abs(a.col[1]-b.col[1]),
      Math.abs(b.col[0]-c.col[0]),Math.abs(b.col[1]-c.col[1]),
      Math.abs(a.col[0]-c.col[0]),Math.abs(a.col[1]-c.col[1]));
    let fill;
    if (spread<5){
      fill=rgbStr([(a.col[0]+b.col[0]+c.col[0])/3,
                   (a.col[1]+b.col[1]+c.col[1])/3,
                   (a.col[2]+b.col[2]+c.col[2])/3]);
    } else {
      const mx=(b.p.x+c.p.x)/2, my=(b.p.y+c.p.y)/2;
      const g=ctx.createLinearGradient(a.p.x,a.p.y,mx,my);
      g.addColorStop(0,rgbStr(a.col));
      g.addColorStop(0.5,rgbStr([(a.col[0]+b.col[0]+c.col[0])/3,
                                 (a.col[1]+b.col[1]+c.col[1])/3,
                                 (a.col[2]+b.col[2]+c.col[2])/3]));
      g.addColorStop(1,rgbStr([(b.col[0]+c.col[0])/2,
                               (b.col[1]+c.col[1])/2,
                               (b.col[2]+c.col[2])/2]));
      fill=g;
    }
    ctx.fillStyle=fill; ctx.fill();
    ctx.strokeStyle=fill; ctx.lineWidth=1.15; ctx.stroke();
  }
  drawCloudShadows();
  drawGroundStrips();
  drawRunway(); drawObjects();
  drawStormWorld();
}
/* elongated ground-detail strips streaming under the plane:
   hedgerow / furrow hints that sell speed at low altitude */
function drawGroundStrips(){
  const alt=S.y-terrainHeight(S.x,S.z);
  if (alt>280||S.mode==="title") return;
  const sh=Math.sin(S.heading), ch=Math.cos(S.heading);
  ctx.lineCap="round";
  for(let i=0;i<46;i++){
    const along=-160+((hash2(i,131)*760+S.t*0)%760);
    const lat=(hash2(i,132)-0.5)*560;
    if (Math.abs(lat)<26) continue;
    const wx=S.x+sh*along+ch*lat, wz=S.z+ch*along-sh*lat;
    const len=46+hash2(i,133)*80;
    const a=project(wx,terrainHeight(wx,wz)+0.7,wz);
    const b=project(wx+sh*len,terrainHeight(wx+sh*len,wz+ch*len)+0.7,wz+ch*len);
    if(!a||!b||a.z>900) continue;
    const fade=clamp(1-a.z/900,0,1)*clamp(1-alt/280,0,1);
    ctx.strokeStyle=hash2(i,134)>0.5
      ? "rgba(255,232,190,"+(0.20*fade)+")"
      : "rgba(40,52,40,"+(0.24*fade)+")";
    ctx.lineWidth=clamp(a.s*2.4,1,5);
    ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
  }
}
function drawCloudShadows(){
  for(let i=0;i<8;i++){
    let x=((hash2(i,21)*4200-2100)+S.t*(6+i))%4200-2100+S.x*0.92;
    let z=((hash2(i,22)*4200-900)+S.t*2.2)%4200-900+Math.floor(S.z/4200)*4200;
    if (z<S.z-900) z+=4200;
    const p=project(x,terrainHeight(x,z)+1.2,z);
    if(!p||p.z>1900) continue;
    const r=clamp(p.s*260,20,460);
    const g=ctx.createRadialGradient(p.x,p.y,r*0.05,p.x,p.y,r);
    g.addColorStop(0,"rgba(38,34,66,0.16)");
    g.addColorStop(0.55,"rgba(38,34,66,0.09)");
    g.addColorStop(0.85,"rgba(38,34,66,0.03)");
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
  // apron melts into the grass in stacked translucent fringes
  groundQuad(-RUNWAY.halfW-26,RUNWAY.z0-34,RUNWAY.halfW+26,RUNWAY.z1+34,0.18,"rgba(109,122,94,0.35)");
  groundQuad(-RUNWAY.halfW-15,RUNWAY.z0-22,RUNWAY.halfW+15,RUNWAY.z1+22,0.22,"rgba(109,122,94,0.55)");
  groundQuad(-RUNWAY.halfW-7,RUNWAY.z0-14,RUNWAY.halfW+7,RUNWAY.z1+14,0.25,"#6d7a5e");
  groundQuad(-RUNWAY.halfW,RUNWAY.z0,RUNWAY.halfW,RUNWAY.z1,0.45,"#3a3f47");
  groundQuad(-RUNWAY.halfW,RUNWAY.z0,-RUNWAY.halfW+1.6,RUNWAY.z1,0.6,"#e8e2d2");
  groundQuad(RUNWAY.halfW-1.6,RUNWAY.z0,RUNWAY.halfW,RUNWAY.z1,0.6,"#e8e2d2");
  for(let z=RUNWAY.z0+26;z<RUNWAY.z1-20;z+=44)
    groundQuad(-1.5,z,1.5,z+22,0.6,"#fff3d4"); // bold centreline anchor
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
  // approach light row + PAPI: runway reads from far out
  for(let i=1;i<=6;i++){
    const p=project(0,1.4,RUNWAY.z0-i*46); if(!p) continue;
    const r=clamp(p.s*0.8,1.2,5);
    ctx.beginPath(); ctx.arc(p.x,p.y,r*3,0,TAU);
    ctx.fillStyle="rgba(255,240,200,0.20)"; ctx.fill();
    ctx.beginPath(); ctx.arc(p.x,p.y,r,0,TAU);
    ctx.fillStyle="#fff6dc"; ctx.fill();
  }
  for(let i=0;i<4;i++){
    const p=project(-RUNWAY.halfW-9-i*4.5,1.6,RUNWAY.z0+96); if(!p) continue;
    ctx.beginPath(); ctx.arc(p.x,p.y,clamp(p.s*0.7,1.2,4),0,TAU);
    ctx.fillStyle=i<2?"#ffffff":"#ff5040"; ctx.fill();
  }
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
/* Riverside village: cottage clusters with lit windows and a
   church spire, strung along the river bend. */
const VILLAGES=[{z:1180,side:-1},{z:2380,side:1},{z:3560,side:-1},{z:4620,side:1}];
function drawVillage(v){
  const cx=riverX(v.z)+v.side*105;
  if (Math.hypot(cx-cam.x,v.z-cam.z)>1900) return;
  for(let i=0;i<14;i++){
    const hx=cx+(hash2(i,v.z)-0.5)*230, hz=v.z+(hash2(v.z,i)-0.5)*300;
    if (Math.abs(hx-riverX(hz))<58) continue;
    const w=17+hash2(i,7)*15, h=10+hash2(i,8)*8, d=15+hash2(i,9)*12;
    const walls=[[238,224,198],[226,204,172],[240,232,214],[222,190,158]][i%4];
    const roofs=["#8a4438","#6e4a3a","#96503c","#5f6a72"][i%4];
    drawBuilding(hx,hz,w,h,d,walls,roofs);
    // chimney smoke curling into the dusk
    if (i%4===0){
      const gy=terrainHeight(hx,hz)+h;
      for(let k=0;k<4;k++){
        const p=project(hx+Math.sin(S.t*0.9+k*1.4+i)*2.2+k*2.6,
                        gy+4+k*5.2, hz+k*1.8);
        if(!p) continue;
        ctx.beginPath(); ctx.arc(p.x,p.y,clamp(p.s*(2.4+k*1.7),1.5,13),0,TAU);
        ctx.fillStyle="rgba(238,228,222,"+(0.30-k*0.06)+")"; ctx.fill();
      }
    }
  }
  // church: tall nave + spire + glowing rose window
  const gx=cx+v.side*36, gz=v.z+24, gy=terrainHeight(gx,gz);
  drawBuilding(gx,gz,24,26,42,[242,234,218],"#7a4034");
  const spireBase=project(gx,gy+26,gz-12), spireTip=project(gx,gy+58,gz-12);
  const spireL=project(gx-9,gy+26,gz-12), spireR=project(gx+9,gy+26,gz-12);
  if (spireBase&&spireTip&&spireL&&spireR){
    poly([spireL,spireR,spireTip],"#4c5468");
    ctx.strokeStyle="rgba(255,220,170,0.8)"; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.moveTo(spireTip.x,spireTip.y-7);
    ctx.lineTo(spireTip.x,spireTip.y+2);
    ctx.moveTo(spireTip.x-4,spireTip.y-4); ctx.lineTo(spireTip.x+4,spireTip.y-4);
    ctx.stroke();
  }
  const rose=project(gx,gy+17,gz-21.4);
  if (rose){
    const rr=clamp(rose.s*3.4,2,11);
    const rg=ctx.createRadialGradient(rose.x,rose.y,0.5,rose.x,rose.y,rr*2.6);
    rg.addColorStop(0,"rgba(255,214,140,0.95)");
    rg.addColorStop(1,"rgba(255,180,90,0)");
    ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(rose.x,rose.y,rr*2.6,0,TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(rose.x,rose.y,rr,0,TAU);
    ctx.fillStyle="#ffd98a"; ctx.fill();
  }
}
/* Hot-air balloons drifting on the evening wind. */
const BALLOONS=[
  {x:-980,y:360,z:2250,cols:["#c62b32","#f6e8cc","#e8a83e"],ph:0},
  {x:640,y:400,z:2950,cols:["#2e6a8e","#f2e4c8","#59b8a6"],ph:2.1},
  {x:-760,y:370,z:4200,cols:["#7a4a8e","#f6e8cc","#e06a8e"],ph:4.4}];
function balloonPos(b){
  return { x:b.x+Math.sin(S.t*0.03+b.ph)*60-S.windSpd*S.t*0.35%400,
           y:b.y+Math.sin(S.t*0.16+b.ph)*9, z:b.z };
}
function drawBalloon(b){
  const pos=balloonPos(b);
  const p=project(pos.x,pos.y,pos.z);
  if(!p||p.z>2800) return;
  const r=clamp(p.s*30,4,120);
  if (r<7) return;
  // envelope: vertical gores, sunlit on the right
  for(let i=0;i<8;i++){
    const f0=i/8, f1=(i+1)/8;
    const x0=Math.sin((f0-0.5)*Math.PI)*r, x1=Math.sin((f1-0.5)*Math.PI)*r;
    const shade=0.55+0.6*f0;
    ctx.fillStyle=b.cols[i%3];
    ctx.globalAlpha=clamp(shade,0.4,1);
    ctx.beginPath();
    ctx.moveTo(p.x+x0,p.y-r*1.02);
    ctx.quadraticCurveTo(p.x+x0*1.18,p.y-r*0.1,p.x+x0*0.34,p.y+r*0.78);
    ctx.lineTo(p.x+x1*0.34,p.y+r*0.78);
    ctx.quadraticCurveTo(p.x+x1*1.18,p.y-r*0.1,p.x+x1,p.y-r*1.02);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha=1;
  ctx.strokeStyle="rgba(90,60,40,0.35)"; ctx.lineWidth=1;
  ctx.beginPath(); ctx.ellipse(p.x,p.y,r,r*1.04,0,0,TAU); ctx.stroke();
  // burner flame + basket + rigging
  const by=p.y+r*1.12;
  ctx.strokeStyle="rgba(60,44,32,0.85)"; ctx.lineWidth=Math.max(1,r*0.03);
  for(const sx of [-0.30,-0.10,0.10,0.30]){
    ctx.beginPath(); ctx.moveTo(p.x+sx*r,p.y+r*0.72);
    ctx.lineTo(p.x+sx*r*0.55,by); ctx.stroke();
  }
  const flick=0.75+0.25*Math.sin(S.t*23+b.ph*7);
  const fg=ctx.createRadialGradient(p.x,by-r*0.10,0.5,p.x,by-r*0.10,r*0.30*flick);
  fg.addColorStop(0,"rgba(255,240,190,0.95)");
  fg.addColorStop(0.5,"rgba(255,160,60,0.55)");
  fg.addColorStop(1,"rgba(255,140,50,0)");
  ctx.fillStyle=fg;
  ctx.beginPath(); ctx.arc(p.x,by-r*0.10,r*0.30*flick,0,TAU); ctx.fill();
  ctx.fillStyle="#7a5230";
  ctx.beginPath(); ctx.roundRect(p.x-r*0.20,by,r*0.40,r*0.30,r*0.05); ctx.fill();
  ctx.fillStyle="rgba(255,220,170,0.5)";
  ctx.fillRect(p.x-r*0.20,by+r*0.07,r*0.40,r*0.045);
}
/* A skein of geese crossing the valley, wings beating. */
function drawBirds(){
  const cx=((S.t*26)%2600)-1300+S.x*0.6;
  const cz=S.z+720+Math.sin(S.t*0.07)*180;
  const cy=255+Math.sin(S.t*0.21)*22;
  ctx.strokeStyle="rgba(38,34,54,0.88)"; ctx.lineCap="round";
  for(let i=0;i<11;i++){
    const row=Math.ceil(i/2), side=i===0?0:(i%2?1:-1);
    const bx=cx-side*row*26, bz=cz-row*30, by=cy+row*3.2;
    const p=project(bx,by,bz);
    if(!p||p.z>2200) continue;
    const w=clamp(p.s*7.5,2.5,17);
    const flap=Math.sin(S.t*7.5+i*1.15)*0.62;
    ctx.lineWidth=clamp(p.s*1.15,1,3);
    ctx.beginPath();
    ctx.moveTo(p.x-w,p.y+flap*w*0.55);
    ctx.quadraticCurveTo(p.x-w*0.4,p.y-w*0.18,p.x,p.y);
    ctx.quadraticCurveTo(p.x+w*0.4,p.y-w*0.18,p.x+w,p.y+flap*w*0.55);
    ctx.stroke();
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
    if (x>coastX(z)-24) continue;
    // keep the waterfall channel + pool clear of trees
    if (Math.abs(z-WATERFALL.z)<fallHalfW(x-WATERFALL.x)+30 &&
        x>WATERFALL.x-360 && x<WATERFALL.x+400) continue;
    const density=smoothNoise(x*0.0016+31,z*0.0016+17);
    if (hash2(x*0.37,z*0.37) > density*0.78+0.03) continue;   // ~30% fewer, less repetition
    const p=project(x,terrainHeight(x,z),z);
    if (p && p.z<1150) trees.push({x,z,p,h:13+hash2(z,x)*11,
      autumn:hash2(x*0.91,z*0.91)>0.74});
  }
  trees.sort((a,b)=>b.p.z-a.p.z);
  for(const t of trees){
    const s=t.p.s, hh=t.h*s, ww=hh*0.34;
    if (hh<3) continue;
    // long golden-hour shadow away from sun, feathered in two passes
    ctx.lineCap="round";
    const shA=clamp(1.18-t.p.z/1150,0.35,1);   // contact shadow fades with depth
    ctx.strokeStyle="rgba(40,36,60,"+(0.10*shA)+")"; ctx.lineWidth=Math.max(1,ww*0.34);
    ctx.beginPath(); ctx.moveTo(t.p.x,t.p.y);
    ctx.lineTo(t.p.x-hh*0.85,t.p.y+hh*0.16); ctx.stroke();
    ctx.strokeStyle="rgba(40,36,60,"+(0.17*shA)+")"; ctx.lineWidth=Math.max(1,ww*0.17);
    ctx.beginPath(); ctx.moveTo(t.p.x,t.p.y);
    ctx.lineTo(t.p.x-hh*0.80,t.p.y+hh*0.15); ctx.stroke();
    ctx.fillStyle="rgba(70,48,32,0.9)";
    ctx.fillRect(t.p.x-ww*0.07,t.p.y-hh*0.16,ww*0.14,hh*0.16);
    if (t.autumn){
      // round autumn canopy: amber/russet blobs, lit on the sun side
      const cols=[[176,84,40],[206,120,44],[158,62,44],[222,152,62]];
      const base=cols[Math.floor(hash2(t.x,t.z)*4)%4];
      for(let i=0;i<5;i++){
        const a=i/5*TAU+hash2(t.z,i)*0.8;
        const bx=t.p.x+Math.cos(a)*ww*0.30, by=t.p.y-hh*(0.52+Math.sin(a)*0.20);
        const br=ww*(0.34+hash2(i,t.x)*0.16);
        const lit=0.72+0.45*(Math.cos(a)*0.5+0.5);
        ctx.beginPath(); ctx.arc(bx,by,br,0,TAU);
        ctx.fillStyle=fogMix([base[0]*lit,base[1]*lit,base[2]*lit],t.p.z);
        ctx.fill();
      }
      ctx.beginPath(); ctx.arc(t.p.x+ww*0.14,t.p.y-hh*0.66,ww*0.30,0,TAU);
      ctx.fillStyle=fogMix([238,176,84],t.p.z); ctx.fill();
      continue;
    }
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
  // scattered rocks, varied size/facets, same sun-offset contact shadow
  const rocks=[];
  for(let ix=-ext;ix<ext;ix+=cell) for(let iz=-ext*0.3;iz<ext;iz+=cell){
    const x=gx+ix+(hash2(ix+7,gz+iz)-0.5)*52, z=gz+iz+(hash2(gx+ix,iz+7)-0.5)*52;
    if (hash2(x*0.53,z*0.53)>0.09) continue;
    if (Math.abs(x)<95 && z>-220 && z<640) continue;
    if (Math.abs(x-riverX(z))<44 || x>coastX(z)-16) continue;
    const p=project(x,terrainHeight(x,z),z);
    if (p && p.z<1050) rocks.push({x,z,p,r:2.6+Math.pow(hash2(z,x),1.6)*7.5,seed:hash2(x,z)*9});
  }
  rocks.sort((a,b)=>b.p.z-a.p.z);
  for(const rk of rocks){
    const r=clamp(rk.p.s*rk.r,1.6,30); if (r<2.2) continue;
    const shA=clamp(1.18-rk.p.z/1050,0.35,1);
    ctx.beginPath(); ctx.ellipse(rk.p.x-r*0.55,rk.p.y+r*0.10,r*1.05,r*0.30,0,0,TAU);
    ctx.fillStyle="rgba(40,36,60,"+(0.20*shA)+")"; ctx.fill();
    for(let f=0;f<4;f++){
      const a0=f/4*TAU+rk.seed, a1=(f+1)/4*TAU+rk.seed;
      const lit=0.52+0.55*(Math.cos(a0)*0.5+0.5);
      ctx.beginPath();
      ctx.moveTo(rk.p.x,rk.p.y-r*0.52);
      ctx.lineTo(rk.p.x+Math.cos(a0)*r,rk.p.y+Math.sin(a0)*r*0.36);
      ctx.lineTo(rk.p.x+Math.cos(a1)*r,rk.p.y+Math.sin(a1)*r*0.36);
      ctx.closePath();
      ctx.fillStyle=fogMix([104*lit+20,96*lit+18,88*lit+16],rk.p.z); ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(rk.p.x+r*0.24,rk.p.y-r*0.38,r*0.36,r*0.14,-0.4,0,TAU);
    ctx.fillStyle="rgba(255,228,190,0.32)"; ctx.fill();
  }
  for(const v of VILLAGES) drawVillage(v);
  for(const b of BALLOONS) drawBalloon(b);
  drawBirds();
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
    const isBoost = BOOST_RINGS.includes(i);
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
      // centre guide line aircraft -> ring centre (low alpha)
      const ap=project(S.x,S.y,S.z);
      if (ap){
        ctx.save(); ctx.setLineDash([7,11]); ctx.lineDashOffset=-S.t*38;
        ctx.strokeStyle="rgba(255,230,170,0.30)"; ctx.lineWidth=1.6;
        ctx.beginPath(); ctx.moveTo(ap.x,ap.y); ctx.lineTo(centre.x,centre.y);
        ctx.stroke(); ctx.restore();
        ctx.beginPath(); ctx.arc(centre.x,centre.y,Math.max(2,centre.s*1.6),0,TAU);
        ctx.fillStyle="rgba(255,246,220,0.55)"; ctx.fill();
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
    ctx.shadowColor=isBoost?"rgba(255,80,200,0.85)":active?"rgba(255,190,65,0.65)":"rgba(90,215,245,0.6)";
    ctx.shadowBlur=active?18:10;
    trace(); ctx.lineWidth=lw*1.5;
    ctx.strokeStyle=isBoost?"rgba(255,80,200,"+(0.40*pulse)+")":active?"rgba(255,176,32,"+(0.35*pulse)+")":"rgba(64,200,235,0.20)";
    ctx.stroke();
    ctx.restore();
    // dark outer outline, then tube body + dashes + bright inner core
    trace(); ctx.lineWidth=lw*1.34;
    ctx.strokeStyle="rgba(20,24,38,0.48)"; ctx.stroke();
    trace(); ctx.lineWidth=lw;
    ctx.strokeStyle=isBoost?"rgba(255,92,214,"+pulse+")":active?"rgba(255,190,44,"+pulse+")":"rgba(96,212,242,0.8)";
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([lw*2.2,lw*1.5]);
    ctx.lineDashOffset=-S.t*(active?46:16);
    trace(); ctx.lineWidth=lw*0.62;
    ctx.strokeStyle=isBoost?"rgba(255,214,248,"+pulse+")":active?"rgba(255,232,170,"+pulse+")":"rgba(220,250,255,0.8)";
    ctx.stroke();
    ctx.restore();
    trace(); ctx.lineWidth=Math.max(1.2,lw*0.27);
    ctx.strokeStyle=active?"rgba(255,252,235,"+pulse+")":"rgba(240,254,255,0.9)";
    ctx.stroke();
    if (active){
      ctx.fillStyle="rgba(255,210,80,"+pulse+")";
      const cx=centre.x, cy=centre.y-RING_R*centre.s-lw*2.4, s=clamp(centre.s*5,6,20);
      ctx.beginPath(); ctx.moveTo(cx-s,cy-s); ctx.lineTo(cx+s,cy-s); ctx.lineTo(cx,cy+s*0.4);
      ctx.closePath(); ctx.fill();
      ctx.font="700 "+clamp(centre.s*7,11,18)+"px 'Segoe UI',sans-serif";
      ctx.textAlign="center";
      ctx.fillStyle="rgba(15,20,32,0.72)";
      const label=(isBoost?"BOOST RING ":"RING ")+(i+1)+" · "+Math.round(Math.hypot(r.x-S.x,r.z-S.z))+" m";
      const tw=ctx.measureText(label).width+16;
      ctx.beginPath(); ctx.roundRect(cx-tw/2,cy+s*0.7,tw,23,7); ctx.fill();
      ctx.fillStyle="#ffe9a3"; ctx.fillText(label,cx,cy+s*0.7+16);
    }
  }
}
