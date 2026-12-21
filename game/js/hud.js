/* ---------------- HUD: slim warm glass ---------------- */
function hudBox(x,y,w,h){
  const g=ctx.createLinearGradient(x,y,x,y+h);
  g.addColorStop(0,"rgba(28,26,50,0.50)");
  g.addColorStop(1,"rgba(20,20,40,0.42)");
  ctx.fillStyle=g;
  ctx.strokeStyle="rgba(255,214,160,0.34)"; ctx.lineWidth=1;
  ctx.beginPath(); ctx.roundRect(x,y,w,h,12); ctx.fill(); ctx.stroke();
  ctx.strokeStyle="rgba(255,255,255,0.20)";
  ctx.beginPath(); ctx.moveTo(x+9,y+1.2); ctx.lineTo(x+w-9,y+1.2); ctx.stroke();
}
function drawHUD(){
  if (S.mode==="title") return;
  const cockpit=S.cam==="cockpit";
  const knots=Math.round(S.speed*1.944), feet=Math.round(S.y*3.281);
  const hdg=((S.heading*180/Math.PI)%360+360)%360;
  ctx.textAlign="center";
  // compass tape (slim)
  const cw=Math.min(420,W*0.40), cx0=W/2-cw/2;
  hudBox(cx0,14,cw,34);
  ctx.save(); ctx.beginPath(); ctx.roundRect(cx0,14,cw,34,10); ctx.clip();
  ctx.fillStyle="#ffeeda"; ctx.font="700 14px 'Segoe UI',sans-serif";
  const pxPerDeg=cw/90;
  for(let d=-60;d<=60;d+=5){
    let deg=Math.round((hdg+d)/5)*5;
    const x=W/2+(deg-hdg)*pxPerDeg;
    const norm=((deg%360)+360)%360;
    ctx.fillRect(x-0.7,36,1.4,norm%30===0?9:5);
    if (norm%30===0){
      const label={0:"N",90:"E",180:"S",270:"W"}[norm]||String(norm/10).padStart(2,"0");
      ctx.fillStyle=norm===0?"#ffd23e":"#ffeeda";
      ctx.fillText(label,x,30);
    }
  }
  ctx.restore();
  ctx.fillStyle="#ffd23e";
  ctx.beginPath(); ctx.moveTo(W/2-6,50); ctx.lineTo(W/2+6,50); ctx.lineTo(W/2,59);
  ctx.closePath(); ctx.fill();
  ctx.font="800 14px 'Segoe UI',sans-serif";
  ctx.fillText(String(Math.round(hdg)).padStart(3,"0")+"°",W/2,76);
  if (!cockpit){
    // speed / altitude slim glass boxes (hidden in cockpit: gauges show them)
    hudBox(16,H*0.315,92,74);
    ctx.fillStyle="#f2cfa4"; ctx.font="700 10px 'Segoe UI',sans-serif";
    ctx.fillText("SPEED",62,H*0.315+20);
    ctx.fillStyle="#ffffff"; ctx.font="900 29px 'Segoe UI',sans-serif";
    ctx.fillText(knots,62,H*0.315+48);
    ctx.fillStyle="#f2cfa4"; ctx.font="700 11px 'Segoe UI',sans-serif";
    ctx.font="700 9.5px 'Segoe UI',sans-serif"; ctx.fillText("knots",62,H*0.315+65);
    hudBox(W-108,H*0.315,92,74);
    ctx.fillStyle="#f2cfa4"; ctx.font="700 11px 'Segoe UI',sans-serif";
    ctx.fillText("ALTITUDE",W-62,H*0.315+20);
    ctx.fillStyle="#ffffff"; ctx.font="900 27px 'Segoe UI',sans-serif";
    ctx.fillText(feet.toLocaleString("en-US"),W-62,H*0.315+48);
    ctx.fillStyle="#f2cfa4"; ctx.font="700 11px 'Segoe UI',sans-serif";
    ctx.font="700 9.5px 'Segoe UI',sans-serif"; ctx.fillText("feet",W-62,H*0.315+65);
    // vertical-speed ribbon under altitude
    const vsFpm=Math.round(S.vspeed*196.85);
    hudBox(W-108,H*0.315+82,92,42);
    ctx.fillStyle=vsFpm<-600?"#ff8a7a":"#bfe8c8";
    ctx.font="800 15px 'Segoe UI',sans-serif";
    ctx.fillText((vsFpm>=0?"▲ +":"▼ ")+vsFpm,W-62,H*0.315+103);
    ctx.fillStyle="#f2cfa4"; ctx.font="700 9.5px 'Segoe UI',sans-serif";
    ctx.fillText("VS FT/MIN",W-62,H*0.315+118);
    // throttle + fuel bars
    const bx=16, by=H-104;
    hudBox(bx,by,148,58);
    ctx.textAlign="left"; ctx.fillStyle="#f2cfa4";
    ctx.font="700 10.5px 'Segoe UI',sans-serif"; ctx.fillText("THROTTLE",bx+11,by+16);
    ctx.fillStyle="rgba(255,255,255,0.16)";
    ctx.beginPath(); ctx.roundRect(bx+11,by+21,126,7,3.5); ctx.fill();
    const tg=ctx.createLinearGradient(bx+11,0,bx+137,0);
    tg.addColorStop(0,"#59e07a"); tg.addColorStop(0.75,"#ffd23e"); tg.addColorStop(1,"#ff7a3d");
    ctx.fillStyle=tg;
    ctx.beginPath(); ctx.roundRect(bx+11,by+21,126*S.throttle,7,3.5); ctx.fill();
    ctx.fillStyle=S.fuel<22?"#ff8a7a":"#f2cfa4";
    ctx.fillText("FUEL "+Math.round(S.fuel)+"%",bx+11,by+44);
    ctx.fillStyle="rgba(255,255,255,0.16)";
    ctx.beginPath(); ctx.roundRect(bx+66,by+37,71,7,3.5); ctx.fill();
    ctx.fillStyle=S.fuel<22?"#ff6a5e":"#e8a83e";
    ctx.beginPath(); ctx.roundRect(bx+66,by+37,71*S.fuel/100,7,3.5); ctx.fill();
    ctx.textAlign="center";
  }
  // score / rings / multiplier / next-ring distance
  hudBox(16,14,232,56);
  ctx.textAlign="left";
  ctx.fillStyle="#ffd98a"; ctx.font="900 20px 'Segoe UI',sans-serif";
  ctx.fillText("SCORE "+S.score,29,39);
  const mult=scoreMultiplier();
  if (mult>1){
    const sw=ctx.measureText("SCORE "+S.score).width;
    ctx.fillStyle="#ff9a3e"; ctx.font="900 15px 'Segoe UI',sans-serif";
    ctx.fillText("x"+mult,29+sw+10,39);
  }
  ctx.fillStyle="#ffeeda"; ctx.font="800 14px 'Segoe UI',sans-serif";
  const next=S.ring<RINGS.length?RINGS[S.ring]:null;
  ctx.fillText("Rings "+S.ring+" / "+RINGS.length+
    (next?"   ·   NEXT "+Math.round(Math.hypot(next.x-S.x,next.z-S.z))+" m"
         :"   ·   LAND AT RUNWAY"),29,60);
  // race position + boost meter under the score box
  hudBox(16,78,232,44);
  ctx.textAlign="left";
  ctx.fillStyle="#ffffff"; ctx.font="900 19px 'Segoe UI',sans-serif";
  ctx.fillText("POS "+racePosition()+" / 6",29,106);
  ctx.fillStyle="#ff9ae2"; ctx.font="800 9.5px 'Segoe UI',sans-serif";
  ctx.fillText("BOOST",118,94);
  ctx.fillStyle="rgba(255,255,255,0.16)";
  ctx.beginPath(); ctx.roundRect(118,99,116,9,4.5); ctx.fill();
  const bg2=ctx.createLinearGradient(118,0,234,0);
  bg2.addColorStop(0,"#ff5cd6"); bg2.addColorStop(1,"#ffd23e");
  ctx.fillStyle=S.boostT>0?"#ffffff":bg2;
  ctx.beginPath(); ctx.roundRect(118,99,116*clamp(S.boost,0,100)/100,9,4.5); ctx.fill();
  ctx.fillStyle="#f2cfa4"; ctx.font="700 8.5px 'Segoe UI',sans-serif";
  ctx.fillText("SPACE",118,120);
  // clock + wind + weather
  const urgent=S.timeLeft<20;
  hudBox(W-156,14,140,70);
  ctx.textAlign="center";
  ctx.fillStyle=urgent?"#ff6a5e":"#ffffff"; ctx.font="800 24px 'Segoe UI',sans-serif";
  const tl=Math.max(0,S.timeLeft);
  ctx.fillText(Math.floor(tl/60)+":"+String(Math.floor(tl%60)).padStart(2,"0"),W-86,41);
  ctx.fillStyle="#f2cfa4"; ctx.font="700 10.5px 'Segoe UI',sans-serif";
  const windFrom=Math.round(((S.windDir*180/Math.PI)%360+360)%360);
  ctx.fillText("DUSK "+duskClock(S.elapsed)+" · WIND "+String(windFrom).padStart(3,"0")+"° "+Math.round(S.windSpd)+"kt",W-86,58);
  ctx.fillStyle=S.rain>0.12?"#a8d8ff":"#bfe8c8"; ctx.font="800 10.5px 'Segoe UI',sans-serif";
  ctx.fillText("WX "+S.weather,W-86,74);
  drawMinimap();
  // small translucent toast
  if (S.msgT>0 && S.msg){
    ctx.textAlign="center";
    ctx.font="700 "+Math.min(19,W*0.02)+"px 'Segoe UI',sans-serif";
    const tw=ctx.measureText(S.msg).width+34;
    const a=clamp(S.msgT,0,1);
    ctx.fillStyle="rgba(30,26,50,"+(0.42*a)+")";
    ctx.beginPath(); ctx.roundRect(W/2-tw/2,H*0.125,tw,34,17); ctx.fill();
    ctx.strokeStyle="rgba(255,214,160,"+(0.35*a)+")"; ctx.lineWidth=1; ctx.stroke();
    ctx.fillStyle="rgba(255,233,190,"+a+")";
    ctx.fillText(S.msg,W/2,H*0.125+23);
  }
  // PERFECT / COMBO pop
  if (S.popT>0 && S.popText){
    const f=1-S.popT/1.5, scale=1+0.35*Math.exp(-f*7);
    ctx.save(); ctx.translate(W/2,H*0.235); ctx.scale(scale,scale);
    ctx.textAlign="center";
    ctx.font="900 30px 'Segoe UI',sans-serif";
    ctx.shadowColor="rgba(255,176,64,0.55)"; ctx.shadowBlur=14; ctx.shadowOffsetY=2;
    ctx.lineWidth=3.2; ctx.lineJoin="round";
    ctx.strokeStyle="rgba(66,36,8,"+(0.88*clamp(S.popT,0,1))+")";
    ctx.strokeText(S.popText,0,0);
    ctx.shadowBlur=5;
    const pg=ctx.createLinearGradient(0,-26,0,6);
    pg.addColorStop(0,"rgba(255,248,214,"+clamp(S.popT,0,1)+")");
    pg.addColorStop(0.55,"rgba(255,214,110,"+clamp(S.popT,0,1)+")");
    pg.addColorStop(1,"rgba(240,160,52,"+clamp(S.popT,0,1)+")");
    ctx.fillStyle=pg;
    ctx.fillText(S.popText,0,0);
    ctx.restore();
  }
  if (S.speed<34 && S.mode==="flying" && (S.t%0.7)<0.45){
    ctx.textAlign="center"; ctx.fillStyle="#ff5040";
    ctx.font="900 32px 'Segoe UI',sans-serif";
    ctx.fillText("STALL",W/2,H*0.22);
  }
  if (S.fuel<=0 && S.mode==="flying" && (S.t%0.9)<0.55){
    ctx.textAlign="center"; ctx.fillStyle="#ffb02e";
    ctx.font="900 24px 'Segoe UI',sans-serif";
    ctx.fillText("FUEL EMPTY — GLIDE HOME",W/2,H*0.22);
  }
  if (S.mode==="paused"){
    ctx.fillStyle="rgba(18,16,38,0.55)"; ctx.fillRect(0,0,W,H);
    ctx.textAlign="center"; ctx.fillStyle="#ffffff";
    ctx.font="900 52px 'Segoe UI',sans-serif"; ctx.fillText("PAUSED",W/2,H/2);
    ctx.font="600 17px 'Segoe UI',sans-serif"; ctx.fillStyle="#ffe3c2";
    ctx.fillText("Press P to resume · R to restart",W/2,H/2+38);
  }
}
function drawMinimap(){
  const r=62, cx=W-r-20, cy=(S.cam==="cockpit"?158:H-r-92);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx,cy,r,0,TAU); ctx.clip();
  // terrain tint blocks
  const scale=r/1500;
  for(let gx=-10;gx<=10;gx++) for(let gz=-10;gz<=10;gz++){
    const wx=S.x+gx*150, wz=S.z+gz*150;
    const h=terrainHeight(wx,wz);
    const c=groundColor(wx,wz,h);
    ctx.fillStyle="rgba("+Math.round(c[0]*0.75)+","+Math.round(c[1]*0.75)+","+
                  Math.round(c[2]*0.75)+",0.88)";
    ctx.fillRect(cx+gx*150*scale-150*scale/2,cy-gz*150*scale-150*scale/2,
                 150*scale+1,150*scale+1);
  }
  ctx.fillStyle="rgba(30,26,50,0.18)"; ctx.fillRect(cx-r,cy-r,r*2,r*2);
  // river
  ctx.strokeStyle="rgba(120,205,245,0.95)"; ctx.lineWidth=5; ctx.beginPath();
  for(let z=S.z-1500;z<S.z+1600;z+=90){
    const x=cx+(riverX(z)-S.x)*scale, y=cy-(z-S.z)*scale;
    z===S.z-1500?ctx.moveTo(x,y):ctx.lineTo(x,y);
  }
  ctx.stroke();
  // runway
  ctx.strokeStyle="#f6ecd2"; ctx.lineWidth=4; ctx.beginPath();
  ctx.moveTo(cx+(0-S.x)*scale,cy-(RUNWAY.z0-S.z)*scale);
  ctx.lineTo(cx+(0-S.x)*scale,cy-(RUNWAY.z1-S.z)*scale); ctx.stroke();
  // course line through remaining rings
  ctx.strokeStyle="rgba(255,220,150,0.55)"; ctx.lineWidth=1.6;
  ctx.setLineDash([4,4]); ctx.beginPath();
  ctx.moveTo(cx,cy);
  RINGS.forEach((ring,i)=>{
    if (i<S.ring) return;
    ctx.lineTo(cx+(ring.x-S.x)*scale,cy-(ring.z-S.z)*scale);
  });
  ctx.stroke(); ctx.setLineDash([]);
  RINGS.forEach((ring,i)=>{
    if (i<S.ring) return;
    const x=cx+(ring.x-S.x)*scale, y=cy-(ring.z-S.z)*scale;
    ctx.beginPath(); ctx.arc(x,y,i===S.ring?6:4,0,TAU);
    ctx.fillStyle=i===S.ring?"#ffd23e":"#7adcf5"; ctx.fill();
    ctx.strokeStyle="rgba(30,26,50,0.6)"; ctx.lineWidth=1; ctx.stroke();
  });
  // storm cell + rival racers
  const sc=stormCentre();
  ctx.beginPath();
  ctx.arc(cx+(sc.x-S.x)*scale,cy-(sc.z-S.z)*scale,STORM.r*scale,0,TAU);
  ctx.fillStyle="rgba(70,80,120,0.38)"; ctx.fill();
  ctx.strokeStyle="rgba(170,200,240,0.6)"; ctx.lineWidth=1.4; ctx.stroke();
  for(const rv of RIVALS){
    const rp=rivalPos(rv);
    ctx.beginPath();
    ctx.arc(cx+(rp.x-S.x)*scale,cy-(rp.z-S.z)*scale,4,0,TAU);
    ctx.fillStyle=rv.col; ctx.fill();
    ctx.strokeStyle="rgba(255,255,255,0.85)"; ctx.lineWidth=1.2; ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx,cy,r,0,TAU);
  ctx.strokeStyle="rgba(255,214,160,0.34)"; ctx.lineWidth=1.6; ctx.stroke();
  ctx.save(); ctx.translate(cx,cy); ctx.rotate(S.heading);
  ctx.fillStyle="#ffffff";
  ctx.beginPath(); ctx.moveTo(0,-10); ctx.lineTo(6,8); ctx.lineTo(0,4); ctx.lineTo(-6,8);
  ctx.closePath(); ctx.fill(); ctx.restore();
  // wind arrow (points where wind blows toward)
  ctx.save(); ctx.translate(cx-r+15,cy+r-15); ctx.rotate(S.windDir+Math.PI);
  ctx.strokeStyle="#ffd98a"; ctx.lineWidth=2; ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(0,7); ctx.lineTo(0,-7);
  ctx.moveTo(-4,-3); ctx.lineTo(0,-8); ctx.lineTo(4,-3); ctx.stroke();
  ctx.restore();
  ctx.fillStyle="#ffeeda"; ctx.font="700 11px 'Segoe UI',sans-serif"; ctx.textAlign="center";
  ctx.fillText("N",cx,cy-r+14);
}
