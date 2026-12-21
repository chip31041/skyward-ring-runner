/* ---------------- the aircraft (chase view) ----------------
   True pseudo-3D hero tourer: the airframe is a small 3D
   model — lathe fuselage with elliptical sections, wing and
   tailplane as tapered multi-face solids, extruded fin,
   domed canopy, prop disc in its own plane, faired gear —
   rotated by the flight attitude (roll + pitch, cruise
   biased nose-down toward the ground), lit per-face from
   the sun, depth-sorted and perspective-projected from a
   camera behind, above and to the left. Banking and
   pitching show different faces, as a solid object should. */
function drawAircraft(){
  // planform shadow on the ground, offset away from the sun
  const gy=terrainHeight(S.x,S.z), alt=S.y-gy;
  if (alt<300){
    const sh=Math.sin(S.heading), ch=Math.cos(S.heading);
    const ox=-SUN[0]*alt*0.55, oz=-SUN[2]*alt*0.55;
    const spread=1+alt/520;   // shadow grows + softens with height
    const local=[[0,17],[3.2,7],[18,0],[18,-3.4],[4.2,-4.5],[2.6,-12],[6.5,-16.5],
                 [6.5,-18.5],[-6.5,-18.5],[-6.5,-16.5],[-2.6,-12],[-4.2,-4.5],
                 [-18,-3.4],[-18,0],[-3.2,7]].map(([a,b])=>[a*spread,b*spread]);
    const pts=[]; let ok=true;
    for(const [lx,lz] of local){
      const wx=S.x+ox+lx*ch+lz*sh, wz=S.z+oz-lx*sh+lz*ch;
      const p=project(wx,terrainHeight(wx,wz)+0.5,wz);
      if(!p){ ok=false; break; }
      pts.push(p);
    }
    if (ok){
      ctx.save();
      ctx.shadowColor="rgba(24,22,48,0.55)"; ctx.shadowBlur=10+alt*0.09;
      poly(pts,"rgba(24,22,48,"+clamp(0.40-alt/850,0.06,0.40)+")");
      ctx.restore();
    }
  }

  /* ---------- 3D model + camera ---------- */
  // model space: x right wing, y up, z toward the nose.
  // pitchVis > 0 tips the nose DOWN toward the ground; cruise
  // carries a gentle nose-down bias so she never sits vertical.
  const pitchVis=clamp(-S.pitch+0.20,-0.38,0.56);
  const rollVis=S.roll*0.88;
  const cp=Math.cos(pitchVis), sp=Math.sin(pitchVis);
  const cr=Math.cos(rollVis), sr=Math.sin(rollVis);
  const bob=Math.sin(S.t*7)*0.12;
  const rot=(p)=>{
    // roll about the longitudinal (z) axis, then pitch about x
    const x1=p[0]*cr-p[1]*sr, y1=p[0]*sr+p[1]*cr, z1=p[2];
    return [x1, y1*cp-z1*sp+bob, y1*sp+z1*cp];
  };
  // camera behind, above, left of the tail, looking past the nose
  const CAM=[-31,17,-46], TGT=[3,-4,7];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm=(a)=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; };
  const FWD=norm(sub(TGT,CAM));
  const RIGHT=norm(cross([0,1,0],FWD));
  const UP=cross(FWD,RIGHT);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cx=W*0.455;
  // spring-smoothed screen anchor: plane rides low-centre
  // (y 0.70 boost / 0.735 cruise), easing between the two
  const cyT=H*(S.boostT>0?0.665:0.700);
  if (window.__cySm==null||Math.abs(window.__cySm-cyT)>H*0.3) window.__cySm=cyT;
  window.__cySm+=(cyT-window.__cySm)*0.08;
  const cy=window.__cySm;
  const focal=Math.min(W,H)*0.755;   // v7.6 hero scale +10%
  const proj=(p)=>{
    const d=sub(rot(p),CAM);
    const z=dot(d,FWD);
    return [cx+dot(d,RIGHT)/z*focal, cy-dot(d,UP)/z*focal, z];
  };
  const SUNL=norm([0.62,0.58,0.30]);       // sun in model space (right, up, ahead)
  const faces=[];
  const face=(pts,col,alpha)=>{
    // per-face lambert shading in model space
    const n=norm(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));
    const lit=0.40+0.82*Math.max(0,dot(n,SUNL));
    const warm=0.5+0.5*Math.max(0,dot(n,SUNL));
    const c=[Math.min(255,col[0]*lit*(0.94+0.16*warm)),
             Math.min(255,col[1]*lit*(0.97+0.05*warm)),
             Math.min(255,col[2]*lit*(1.10-0.20*warm))];
    const sp2=pts.map(proj);
    faces.push({ pts:sp2, col:c, alpha:alpha==null?1:alpha,
                 depth:sp2.reduce((s,q)=>s+q[2],0)/sp2.length });
  };
  const CREAM=[253,243,218], CRIM=[198,43,50], GOLD=[232,168,62],
        DARK=[52,48,54], GLASS=[44,96,164], TIP=[178,74,72];
  const sstep=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
  const shade=(col,n)=>{
    const lit=0.42+0.80*Math.max(0,dot(n,SUNL));
    const warm=0.5+0.5*Math.max(0,dot(n,SUNL));
    return [Math.min(255,col[0]*lit*(0.94+0.16*warm)),
            Math.min(255,col[1]*lit*(0.97+0.05*warm)),
            Math.min(255,col[2]*lit*(1.10-0.20*warm))];
  };
  // vertex-coloured face: Gouraud-style gradient across the
  // quad, so neighbouring facets melt into one smooth skin
  const faceV=(pts,vcols,alpha)=>{
    const sp2=pts.map(proj);
    faces.push({ pts:sp2, vcols, alpha:alpha==null?1:alpha,
                 depth:sp2.reduce((s,q)=>s+q[2],0)/sp2.length });
  };

  /* fuselage: dense lathe — Catmull-Rom interpolated stations
     (3x subdivided) x 30 segments, vertex colours blended
     smoothly (cheatline/spine/belly fade, never step) */
  const ctrl=[[-19.5,0.30,1.35],[-18,1.22,1.15],[-14,2.18,0.8],[-9,3.02,0.45],
    [-3,3.88,0.15],[3,4.52,0],[8,4.36,0.05],[12.5,3.86,0.25],[16,3.14,0.45],
    [18.8,2.34,0.6],[20.4,1.54,0.68]];
  const cat=(p0,p1,p2,p3,t)=>{ const t2=t*t,t3=t2*t;
    return 0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3); };
  const stations=[];
  for(let i=0;i<ctrl.length-1;i++) for(let k=0;k<3;k++){
    const t=k/3, g=j=>ctrl[clamp(i+j,0,ctrl.length-1)];
    stations.push([lerp(ctrl[i][0],ctrl[i+1][0],t),
      Math.max(0.12,cat(g(-1)[1],g(0)[1],g(1)[1],g(2)[1],t)),
      cat(g(-1)[2],g(0)[2],g(1)[2],g(2)[2],t)]);
  }
  stations.push(ctrl[ctrl.length-1]);
  const SEG=30;
  const ringPt=(st,a)=>[Math.cos(a)*st[1], st[2]+Math.sin(a)*st[1]*0.92, st[0]];
  const fusCol=(z,a)=>{
    const side=Math.abs(Math.cos(a)), up=Math.sin(a);
    let col=mix3([240,228,206],CREAM,sstep(-16,2,z));       // cool tail
    col=mix3(col,[255,237,205],sstep(8,19,z)*0.8);          // golden cowling
    const cheat=sstep(0.52,0.86,side)*(1-sstep(0.02,0.30,up))*
                sstep(-0.72,-0.40,up)*sstep(-17,-12,z)*(1-sstep(12,17,z));
    col=mix3(col,CRIM,cheat*0.96);                          // feathered cheatline
    col=mix3(col,[255,252,244],sstep(0.45,0.97,up)*0.92);   // sunlit spine
    const diag=Math.exp(-Math.pow((up-(0.62-z*0.012))/0.13,2))*sstep(0.1,0.8,side);
    col=mix3(col,[255,252,244],diag*0.55);                  // sharp diagonal highlight
    col=mix3(col,[188,164,132],sstep(0.45,0.97,-up)*0.88); // dark belly vs bright spine   // belly
    return shade(col,norm([Math.cos(a),Math.sin(a)*1.05,0.10]));
  };
  for(let i=0;i<stations.length-1;i++){
    for(let j=0;j<SEG;j++){
      const a0=j/SEG*TAU, a1=(j+1)/SEG*TAU;
      const z0=stations[i][0], z1=stations[i+1][0];
      faceV([ringPt(stations[i],a0),ringPt(stations[i+1],a0),
             ringPt(stations[i+1],a1),ringPt(stations[i],a1)],
            [fusCol(z0,a0),fusCol(z1,a0),fusCol(z1,a1),fusCol(z0,a1)]);
    }
  }
  // cowling inlets (dark discs either side of the spinner)
  for(const s of [-1,1]){
    const c=[s*1.9,0.1,20.2], pts=[];
    for(let j=0;j<8;j++){ const a=j/8*TAU;
      pts.push([c[0]+Math.cos(a)*0.85,c[1]+Math.sin(a)*0.7,c[2]+Math.cos(a)*0.25]); }
    face(pts,[38,32,30]);
  }

  /* wing / tailplane: tapered solids with dihedral */
  function wingSolid(span,rootChord,tipChord,zLEroot,zLEtip,yBase,dihedral,thick,topCol){
    const xs=[]; for(let i=0;i<=16;i++) xs.push(-span+2*span*i/16);
    const sec=(x)=>{
      const t=Math.abs(x)/span;
      const chord=lerp(rootChord,tipChord,Math.pow(t,0.9)), zLE=lerp(zLEroot,zLEtip,t);
      const y=yBase+Math.abs(x)*dihedral, th=thick*(1-t*0.45);
      return { x, y, th, zLE, chord, zTE:zLE-chord, t };
    };
    const topColAt=(s2,f)=>{ // smooth cream->crimson toward tips
      let c=mix3(topCol,TIP,sstep(0.74,0.99,s2.t));
      c=mix3(c,[255,250,238],(1-f)*0.42);                   // lit leading edge
      c=mix3(c,[196,168,140],sstep(0.55,1,f)*0.38);         // shaded trailing third
      return shade(c,norm([0,1,0.35-f*0.5]));
    };
    const botColAt=(s2,f)=>{
      let c=mix3([96,112,148],[128,58,62],sstep(0.74,0.99,s2.t));
      return shade(c,norm([0,-1,0.2]));
    };
    const fr=[0,0.30,0.58,0.82,1];                          // airfoil chord strips
    for(let i=0;i<xs.length-1;i++){
      const A=sec(xs[i]), B=sec(xs[i+1]);
      for(let k=0;k<fr.length-1;k++){
        const f0=fr[k], f1=fr[k+1];
        const pt=(s2,f,sgn)=>[s2.x,
          s2.y+sgn*(s2.th/2)*(0.35+0.85*Math.sin(Math.PI*Math.min(1,f*1.12))),
          s2.zLE-s2.chord*f];
        faceV([pt(A,f0,1),pt(B,f0,1),pt(B,f1,1),pt(A,f1,1)],
              [topColAt(A,f0),topColAt(B,f0),topColAt(B,f1),topColAt(A,f1)]);
        faceV([pt(A,f1,-1),pt(B,f1,-1),pt(B,f0,-1),pt(A,f0,-1)],
              [botColAt(A,f1),botColAt(B,f1),botColAt(B,f0),botColAt(A,f0)]);
      }
      // rounded leading-edge lip + trailing edge
      faceV([[A.x,A.y-A.th*0.18,A.zLE],[B.x,B.y-B.th*0.18,B.zLE],
             [B.x,B.y+B.th*0.18,B.zLE],[A.x,A.y+A.th*0.18,A.zLE]],
            [topColAt(A,0),topColAt(B,0),topColAt(B,0),topColAt(A,0)]);
      faceV([[A.x,A.y+A.th*0.16,A.zTE],[B.x,B.y+B.th*0.16,B.zTE],
             [B.x,B.y-B.th*0.16,B.zTE],[A.x,A.y-A.th*0.16,A.zTE]],
            [botColAt(A,1),botColAt(B,1),botColAt(B,1),botColAt(A,1)]);
    }
    for(const s of [-1,1]){                              // tip caps
      const A=sec(s*span);
      faceV([[A.x,A.y+A.th/2,A.zLE],[A.x,A.y+A.th/2,A.zTE],
             [A.x,A.y-A.th/2,A.zTE],[A.x,A.y-A.th/2,A.zLE]],
            [shade(TIP,[s,0.3,0]),shade(TIP,[s,0.3,0]),
             shade([128,58,62],[s,-0.3,0]),shade([128,58,62],[s,-0.3,0])]);
    }
  }
  wingSolid(27.9,11.5,6.2,7.6,4.2,-1.5,0.052,1.68,CREAM); // span -10%: fuselage leads  // main wing, real thickness
  wingSolid(12.2,5.6,3.8,-14.6,-15.6,1.15,0.03,0.92,[238,220,190]); // tailplane

  /* vertical fin: extruded profile, cream flash on top */
  const finLow=[[-19.6,0.9],[-18.9,5.4],[-13.2,5.6],[-10.8,1.6]];
  const finTop=[[-18.9,5.4],[-18.4,7.6],[-16.2,8.1],[-13.2,5.6]];
  for(const [prof,col] of [[finLow,[164,30,38]],[finTop,CREAM]]){ // tail value separation
    for(const s of [-1,1]){
      const pts=prof.map(([z,y])=>[s*0.45,y,z]);
      if (s<0) pts.reverse();
      face(pts,col);
    }
    for(let i=0;i<prof.length;i++){
      const [z0,y0]=prof[i], [z1,y1]=prof[(i+1)%prof.length];
      face([[-0.45,y0,z0],[0.45,y0,z0],[0.45,y1,z1],[-0.45,y1,z1]],
           [170,40,44]);
    }
  }
  // dorsal fillet
  face([[0,3.4,-4],[0,5.2,-11],[0,1.8,-13]],CREAM);

  /* pilot + bubble canopy (domed grid, glass over the pilot) */
  const headC=[0,4.55,4.6];
  for(let i=0;i<9;i++) for(let j=0;j<12;j++){
    const t0=i/9*Math.PI, t1=(i+1)/9*Math.PI, a0=j/12*TAU, a1=(j+1)/12*TAU;
    const sph=(t,a)=>[headC[0]+Math.sin(t)*Math.cos(a)*1.35,
                      headC[1]+Math.cos(t)*1.45,
                      headC[2]+Math.sin(t)*Math.sin(a)*1.35];
    face([sph(t0,a0),sph(t1,a0),sph(t1,a1),sph(t0,a1)],
         t0<1.2?[49,64,94]:[232,180,140]);               // helmet over skin
  }
  face([[-2.2,2.6,2.6],[2.2,2.6,2.6],[2.2,2.6,6.4],[-2.2,2.6,6.4]],[30,34,52]);
  const canPt=(u,v)=>{ // u: 0 rear -> 1 front, v: -1..1 across
    const z=lerp(-1.3,11.3,u);
    const w=3.62*Math.sin(Math.PI*(0.12+0.80*u));
    const h=4.15*Math.sin(Math.PI*(0.10+0.82*u));
    return [v*w, 2.45+h*Math.sqrt(Math.max(0,1-v*v)), z];
  };
  const glassCol=(u,v)=>{
    const glint=Math.exp(-Math.pow((v-0.42)/0.42,2))*Math.exp(-Math.pow((u-0.72)/0.34,2));
    let col=mix3([20,54,112],GLASS,sstep(-1,0.4,v));
    col=mix3(col,[255,226,172],glint*0.9);                  // sun glint, feathered
    const streak=Math.exp(-Math.pow((v-(0.78-u*0.95))/0.15,2));
    col=mix3(col,[255,255,255],streak*0.85);                // sharp diagonal reflection
    col=mix3(col,[150,196,240],sstep(0.55,1,u)*0.30);       // sky sheen forward
    return shade(col,norm([v*0.8,0.75,0.35]));
  };
  for(let i=0;i<14;i++) for(let j=0;j<12;j++){
    const u0=i/14,u1=(i+1)/14,v0=-1+j/6,v1=-1+(j+1)/6;
    faceV([canPt(u0,v0),canPt(u1,v0),canPt(u1,v1),canPt(u0,v1)],
          [glassCol(u0,v0),glassCol(u1,v0),glassCol(u1,v1),glassCol(u0,v1)],0.82);
  }

  /* gear: faired legs, spats, wheels, tailwheel */
  const limb=(a,b,r,col)=>{
    const pts=[]; const dir=norm(sub(b,a));
    const side=norm(cross(dir,[0,0,1]));
    for(let j=0;j<6;j++){ const t=j/6*TAU;
      const off=[side[0]*Math.cos(t)*r, Math.sin(t)*r, side[2]*Math.cos(t)*r];
      pts.push([a[0]+off[0],a[1]+off[1],a[2]+off[2]]);
    }
    for(let j=0;j<6;j++){
      const p0=pts[j], p1=pts[(j+1)%6];
      face([p0,[p0[0]+(b[0]-a[0]),p0[1]+(b[1]-a[1]),p0[2]+(b[2]-a[2])],
            [p1[0]+(b[0]-a[0]),p1[1]+(b[1]-a[1]),p1[2]+(b[2]-a[2])],p1],col);
    }
  };
  for(const s of [-1,1]){
    limb([s*6.5,-2.2,3.2],[s*9.5,-7.6,3.8],0.85,CREAM);
    // spat: scaled sphere
    const sc=[s*9.5,-8.6,3.8];
    for(let i=0;i<5;i++) for(let j=0;j<8;j++){
      const t0=i/5*Math.PI,t1=(i+1)/5*Math.PI,a0=j/8*TAU,a1=(j+1)/8*TAU;
      const sp3=(t,a)=>[sc[0]+Math.sin(t)*Math.cos(a)*1.5,
                        sc[1]+Math.cos(t)*2.6,
                        sc[2]+Math.sin(t)*Math.sin(a)*3.6];
      face([sp3(t0,a0),sp3(t1,a0),sp3(t1,a1),sp3(t0,a1)],CRIM);
    }
    const wc=[s*9.5,-10.6,3.8], wpts=[];
    for(let j=0;j<10;j++){ const a=j/10*TAU;
      wpts.push([wc[0],wc[1]+Math.sin(a)*1.9,wc[2]+Math.cos(a)*1.9]); }
    face(wpts,[20,24,31]);
  }
  limb([0,0.4,-18.6],[0,-2.6,-19.2],0.4,DARK);
  face([[0,-3.4,-20.2],[0,-3.4,-18.2],[0,-1.8,-18.2],[0,-1.8,-20.2]],[20,24,31]);

  /* prop disc + blurred blades + spinner */
  const propC=[0,0.68,21.1], disc=[];
  for(let j=0;j<24;j++){ const a=j/24*TAU;
    disc.push([Math.cos(a)*9.6,propC[1]+Math.sin(a)*9.6,propC[2]]); }
  face(disc,[70,58,50],0.17);
  const pa=S.t*40;
  for(let i=0;i<2;i++){
    const a=pa+i*TAU/2, dx=Math.cos(a), dy=Math.sin(a);
    const tip=[dx*10.2,propC[1]+dy*10.2,propC[2]];
    const px=-dy*1.18, py=dx*1.18;
    face([[px,propC[1]+py,propC[2]],[tip[0]+px*0.4,tip[1]+py*0.4,propC[2]],
          [tip[0]-px*0.4,tip[1]-py*0.4,propC[2]],[-px,propC[1]-py,propC[2]]],
         [40,34,30],0.52);
  }
  const spin=[[20.2,1.75],[21.6,1.45],[22.8,0.85],[23.8,0.12]];
  for(let i=0;i<spin.length-1;i++) for(let j=0;j<18;j++){
    const a0=j/18*TAU,a1=(j+1)/18*TAU;
    const sp4=(st,a)=>[Math.cos(a)*st[1],0.68+Math.sin(a)*st[1],st[0]];
    faceV([sp4(spin[i],a0),sp4(spin[i+1],a0),sp4(spin[i+1],a1),sp4(spin[i],a1)],
      [a0,a0,a1,a1].map(a=>shade(CRIM,norm([Math.cos(a),Math.sin(a),0.4]))));
  }

  /* warm rim halo + soft under-shadow: lift the hero off
     the background (screen-space, drawn beneath the model) */
  {
    const nc=proj([0,1.5,4]);
    ctx.save(); ctx.globalCompositeOperation="screen";
    const rg=ctx.createRadialGradient(nc[0],nc[1],10,nc[0],nc[1],focal*0.62);
    rg.addColorStop(0,"rgba(255,190,110,0.20)");
    rg.addColorStop(0.55,"rgba(255,170,100,0.08)");
    rg.addColorStop(1,"rgba(255,170,100,0)");
    ctx.fillStyle=rg;
    ctx.beginPath(); ctx.arc(nc[0],nc[1],focal*0.62,0,TAU); ctx.fill();
    ctx.restore();
    const ug=ctx.createRadialGradient(cx,cy+focal*0.30,4,cx,cy+focal*0.30,focal*0.42);
    ug.addColorStop(0,"rgba(26,24,48,0.26)"); ug.addColorStop(1,"rgba(26,24,48,0)");
    ctx.save(); ctx.translate(cx,cy+focal*0.30); ctx.scale(1,0.30);
    ctx.translate(-cx,-(cy+focal*0.30)); ctx.fillStyle=ug;
    ctx.beginPath(); ctx.arc(cx,cy+focal*0.30,focal*0.42,0,TAU); ctx.fill(); ctx.restore();
  }
  /* painter's algorithm: far faces first */
  faces.sort((a,b)=>b.depth-a.depth);
  ctx.save();
  ctx.lineJoin="round";
  for(const f of faces){
    ctx.beginPath();
    f.pts.forEach((q,i)=> i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));
    ctx.closePath();
    ctx.globalAlpha=f.alpha;
    if (f.vcols){ // Gouraud gradient along the quad diagonal
      const g=ctx.createLinearGradient(f.pts[0][0],f.pts[0][1],f.pts[2][0],f.pts[2][1]);
      const cs=f.vcols.map(c=>"rgb("+c.map(v=>Math.round(clamp(v,0,255))).join(",")+")");
      g.addColorStop(0,cs[0]);
      g.addColorStop(0.5,"rgb("+f.vcols[1].map((v,i)=>Math.round((v+f.vcols[3][i])/2)).join(",")+")");
      g.addColorStop(1,cs[2]);
      ctx.fillStyle=g;
    } else {
      ctx.fillStyle="rgb("+f.col.map(v=>Math.round(v)).join(",")+")";
    }
    ctx.fill();
    ctx.strokeStyle="rgba(20,24,38,0.05)"; ctx.lineWidth=1; ctx.stroke();
    // 1px dark edge defines the airframe against sky/ground
  }
  ctx.globalAlpha=1;
  /* wing-root soft shadow where wing meets fuselage */
  for(const s of [-1,1]){
    const a=proj([s*3.4,-0.4,7.4]), b=proj([s*10.5,-1.1,4.6]), c2=proj([s*6.5,-2.0,-1.5]);
    const mx=(a[0]+b[0]+c2[0])/3, my=(a[1]+b[1]+c2[1])/3;
    const rr=Math.max(18,Math.hypot(b[0]-a[0],b[1]-a[1])*0.75);
    const g=ctx.createRadialGradient(mx,my,2,mx,my,rr);
    g.addColorStop(0,"rgba(38,30,44,0.30)"); g.addColorStop(1,"rgba(38,30,44,0)");
    ctx.save(); ctx.translate(mx,my); ctx.rotate(s*0.35); ctx.scale(1,0.42);
    ctx.translate(-mx,-my); ctx.fillStyle=g;
    ctx.beginPath(); ctx.arc(mx,my,rr,0,TAU); ctx.fill(); ctx.restore();
  }
  /* boost flame: layered additive teardrops, feathered to
     nothing — outer haze, orange body, white-yellow core */
  if (S.boostT>0){
    const fl=11+Math.sin(S.t*43)*1.8+Math.sin(S.t*97)*0.9;
    const root=proj([0,0.9,-18.2]), tip=proj([0,0.9,-18.2-fl]);
    const edge=proj([2.0,0.9,-18.2]);
    const wid=Math.max(4,Math.hypot(edge[0]-root[0],edge[1]-root[1]));
    const dx=tip[0]-root[0], dy=tip[1]-root[1];
    const dl=Math.hypot(dx,dy)||1, px=-dy/dl, py=dx/dl;
    ctx.save(); ctx.globalCompositeOperation="lighter";
    const layers=[[1.0,"255,92,36",0.30],[0.68,"255,150,52",0.42],
                  [0.42,"255,205,96",0.55],[0.20,"255,246,214",0.75]];
    for(const [sc,col,al] of layers){
      const tx=root[0]+dx*(0.45+0.55*sc), ty=root[1]+dy*(0.45+0.55*sc);
      const mx=root[0]+dx*0.42, my=root[1]+dy*0.42, w=wid*sc;
      const g=ctx.createLinearGradient(root[0],root[1],tx,ty);
      g.addColorStop(0,"rgba("+col+","+al+")");
      g.addColorStop(0.55,"rgba("+col+","+(al*0.55)+")");
      g.addColorStop(1,"rgba("+col+",0)");
      ctx.fillStyle=g;
      ctx.beginPath();
      ctx.moveTo(root[0]+px*w,root[1]+py*w);
      ctx.quadraticCurveTo(mx+px*w*0.92,my+py*w*0.92,tx,ty);
      ctx.quadraticCurveTo(mx-px*w*0.92,my-py*w*0.92,root[0]-px*w,root[1]-py*w);
      ctx.quadraticCurveTo(root[0]-dx*0.06,root[1]-dy*0.06,root[0]+px*w,root[1]+py*w);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  /* nav lights, beacon, antenna — projected points */
  const blink=(S.t%1.2)<0.12;
  const glow=(p,col,r)=>{
    const q=proj(p);
    if (blink){
      const g=ctx.createRadialGradient(q[0],q[1],1,q[0],q[1],r*4);
      g.addColorStop(0,col); g.addColorStop(1,"rgba(0,0,0,0)");
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(q[0],q[1],r*4,0,TAU); ctx.fill();
    }
    ctx.fillStyle=col; ctx.beginPath(); ctx.arc(q[0],q[1],r,0,TAU); ctx.fill();
  };
  glow([-27.9,0.2,2.6],blink?"#ff6a5a":"#c23a30",4.2);
  glow([27.9,0.2,2.6],blink?"#6aff96":"#2f9a52",4.2);
  glow([0,8.3,-16.8],blink?"#ff6a5a":"#a82c26",3.2);
  const ant0=proj([0,5.6,-2.5]), ant1=proj([0,8.6,-3.4]), ant2=proj([0,8.2,-15.5]);
  ctx.strokeStyle="rgba(40,44,54,0.85)"; ctx.lineWidth=2; ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(ant0[0],ant0[1]); ctx.lineTo(ant1[0],ant1[1]); ctx.stroke();
  ctx.strokeStyle="rgba(40,44,54,0.40)"; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(ant1[0],ant1[1]);
  ctx.quadraticCurveTo((ant1[0]+ant2[0])/2,(ant1[1]+ant2[1])/2+6,ant2[0],ant2[1]);
  ctx.stroke();
  // condensation sheen over the wing in hard turns
  if (Math.abs(S.roll)>0.30){
    const a=clamp((Math.abs(S.roll)-0.30)*0.8,0,0.34);
    const q0=proj([-27,1.2,4]), q1=proj([0,0.6,7.6]), q2=proj([27,1.2,4]);
    ctx.fillStyle="rgba(255,248,238,"+a+")";
    ctx.beginPath();
    ctx.moveTo(q0[0],q0[1]); ctx.quadraticCurveTo(q1[0],q1[1]-26,q2[0],q2[1]);
    ctx.quadraticCurveTo(q1[0],q1[1]+8,q0[0],q0[1]); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
