(() => {
  'use strict';
  const hero = document.querySelector('#hero'), canvas = document.querySelector('#glass');
  const button = document.querySelector('#motion'), label = document.querySelector('#motionText');
  const clear = document.querySelector('#clearPortrait'), portraitText = document.querySelector('#portraitText');
  const hint = document.querySelector('#hint'), reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(pointer: coarse)');
  const ctx = canvas.getContext('2d', {alpha:false});
  if (!ctx) { button.hidden = true; hint.textContent = 'REEDED GLASS'; return; }
  const image = new Image();
  const base = document.createElement('canvas'), src = base.getContext('2d', {alpha:false});
  let w=0,h=0,dpr=1, ready=false, raf=0, clearView=false, paused=reduce.matches, time=0, last=0, seen=false;
  let fx=0,fy=0, x=0,y=0, px=0,py=0,vx=0,vy=0, speed=0, pointerTime=-Infinity;
  const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const cool='#1738bb';
  function size(){
    const b=hero.getBoundingClientRect();
    w=Math.max(1,Math.round(b.width)); h=Math.max(1,Math.round(b.height));
    dpr=Math.min(devicePixelRatio||1,1.65,Math.sqrt(2700000/(w*h)));
    canvas.width=base.width=Math.ceil(w*dpr);canvas.height=base.height=Math.ceil(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);src.setTransform(dpr,0,0,dpr,0,0);
    const mobile=w<=700;
    const zoom=mobile ? .95 : .92;
    const ss=Math.max(w/image.width,h/image.height)*zoom, iw=image.width*ss, ih=image.height*ss;
    const ox=clamp((mobile?.55:.64)*w-.66*iw,Math.min(0,w-iw),Math.max(0,w-iw));
    const oy=ih<h ? (h-ih)*.75 : clamp((mobile?.37:.43)*h-.43*ih,h-ih,0);
    fx=ox+iw*.66; fy=oy+ih*.43;
    src.fillStyle=cool; src.fillRect(0,0,w,h);
    // Extend the edge colours into the new margin so the lens never exposes a hard frame.
    const bands=(offset,length,extent,pixels)=>{
      const result=[[0,pixels,offset,length]];
      if(offset>0) result.push([0,1,0,offset+1]);
      if(offset+length<extent) result.push([pixels-1,1,offset+length-1,extent-offset-length+1]);
      return result;
    };
    const cols=bands(ox,iw,w,image.width),rows=bands(oy,ih,h,image.height);
    for(const [sx,sw,dx,dw] of cols)for(const [sy,sh,dy,dh] of rows){
      if(sx===0&&sw===image.width&&sy===0&&sh===image.height) continue;
      src.drawImage(image,sx,sy,sw,sh,dx,dy,dw,dh);
    }
    src.drawImage(image,ox,oy,iw,ih);
    x=fx;y=fy;seen=false;
    draw(performance.now());
  }
  function strip(x0,width,stretch,offset){
    const a=clamp((x0+width*.5+offset)-stretch*.5,0,Math.max(0,w-stretch));
    ctx.drawImage(base,a*dpr,0,stretch*dpr,base.height,x0,0,width+.45,h);
  }
  function draw(now){
    if(!ready || !w) return;
    if(clearView){ctx.drawImage(base,0,0,w,h);return;}
    const dt=clamp(now-last,0,40); last=now;
    if(!paused) time+=dt;
    const live=!paused && now-pointerTime < (touch.matches?2350:1450);
    const t=time*.001;
    const dx=live?px:fx+Math.cos(t*.82)*Math.min(w*.106,125);
    const dy=live?py:fy+Math.sin(t*1.14)*Math.min(h*.128,116);
    x=lerp(x,clamp(dx,0,w), live?.23:.085); y=lerp(y,clamp(dy,0,h),live?.23:.085);
    if(paused){x=fx;y=fy; speed=0}
    speed*=.88; vx*=.87;vy*=.85;
    const n=Math.round(w/clamp(w/62,12,29)), flute=w/n;
    ctx.fillStyle=cool;ctx.fillRect(0,0,w,h);
    for(let i=0;i<n;i++){
      const a=i*flute, local=Math.exp(-Math.pow((a-x)/(w*.25),2));
      const energy=live?Math.min(1,speed/105)*local:0;
      const breath=Math.sin(t*1.9+i*.35)*flute*.30;
      const bend=breath+Math.sin(i*.72)*flute*.18+vx*.43*energy;
      strip(a,flute,flute*(1.52+energy*2.8),bend);
      if(energy>.12){
        ctx.globalAlpha=.21*energy;
        strip(a,flute,flute*1.1,bend-vx*.84);
        ctx.globalAlpha=1;
      }
      const prism=ctx.createLinearGradient(a,0,a+flute,0);
      prism.addColorStop(0,'rgba(0,12,48,.38)');prism.addColorStop(.16,'rgba(168,214,255,.18)');
      prism.addColorStop(.29,'rgba(142,193,255,.038)');prism.addColorStop(.78,'rgba(26,49,180,.06)');
      prism.addColorStop(.98,'rgba(2,15,73,.24)');prism.addColorStop(1,'rgba(207,229,255,.28)');
      ctx.fillStyle=prism;ctx.fillRect(a,0,flute+.12,h);
    }
    const r=clamp(Math.min(w,h)*.135,51,132);
    ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();
    ctx.drawImage(base,0,0,w,h);ctx.restore();
    ctx.beginPath();ctx.arc(x,y,r-.55,0,Math.PI*2);ctx.strokeStyle='#f2f7ffaa';ctx.lineWidth=1.15;ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,r+4.5,0,Math.PI*2);ctx.strokeStyle='#eafa773d';ctx.lineWidth=1;ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-r-8,y);ctx.lineTo(x-r+7,y);ctx.moveTo(x+r-7,y);ctx.lineTo(x+r+8,y);
    ctx.moveTo(x,y-r-8);ctx.lineTo(x,y-r+7);ctx.moveTo(x,y+r-7);ctx.lineTo(x,y+r+8);ctx.strokeStyle='#eaff79ce';ctx.stroke();
  }
  function step(now){raf=0;draw(now);if(!paused&&!clearView&&!document.hidden)raf=requestAnimationFrame(step)}
  function sync(){
    button.setAttribute('aria-pressed',String(paused));label.textContent=paused?'Play motion':'Pause motion';
    hint.textContent=clearView?'CLEAR PORTRAIT':paused?'MOTION PAUSED':touch.matches?'TOUCH TO REVEAL':'MOVE TO REVEAL';
    clear.setAttribute('aria-pressed',String(clearView));portraitText.textContent=clearView?'Reeded glass':'Clear view';
    hero.dataset.motion=paused?'paused':'playing';
    cancelAnimationFrame(raf);raf=0;last=performance.now();
    if(ready)draw(last);
    if(ready&&!paused&&!clearView&&!document.hidden)raf=requestAnimationFrame(step);
  }
  function move(e){
    if(paused || clearView) return;
    const b=hero.getBoundingClientRect();const nx=clamp(e.clientX-b.left,0,w),ny=clamp(e.clientY-b.top,0,h);
    const dx=seen?nx-px:0,dy=seen?ny-py:0;seen=true;
    vx=lerp(vx,clamp(dx,-140,140),.56);vy=lerp(vy,dy,.5);
    speed=Math.max(speed*.72,Math.hypot(dx,dy));px=nx;py=ny;pointerTime=performance.now();
  }
  hero.addEventListener('pointermove',move,{passive:true});hero.addEventListener('pointerdown',move,{passive:true});
  hero.addEventListener('pointerleave',()=>{pointerTime=-Infinity;seen=false},{passive:true});
  clear.addEventListener('click',()=>{clearView=!clearView;pointerTime=-Infinity;sync()});
  button.addEventListener('click',()=>{paused=!paused;pointerTime=-Infinity;sync()});
  reduce.addEventListener('change',e=>{paused=e.matches;sync()});
  touch.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  image.onload=()=>{ready=true;clear.hidden=false;size();new ResizeObserver(size).observe(hero);sync()};
  image.onerror=()=>{canvas.hidden=true;button.hidden=true;hint.textContent='REEDED GLASS'};
  image.src='frederic-portrait.webp';sync();
})();
