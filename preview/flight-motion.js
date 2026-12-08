(() => {
  'use strict';
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,k)=>a+(b-a)*k;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
  const angle=(x,y)=>Math.atan2(y,x);
  function create(w,h,x,y){
    return {x:w*.128,y:h*.403,s:.30,yaw:.67,bank:0,heading:1,lastX:x,lastY:y,age:0,appear:0,effort:0};
  }
  function advance(p,{w,h,x,y,trace,moved,dt}){
    dt=clamp(dt,.008,.08);p.age+=dt;
    const change=(x-p.lastX)/w;
    if(moved&&Math.abs(change)>.036)p.heading=Math.sign(change);
    if(!moved||Math.sign(change)===p.heading)p.lastX=x;
    p.lastY=y;
    p.effort=Math.max(p.effort,trace);
    const start=smooth((p.age-.12)/1.22);
    const link=moved?smooth(Math.max(.057,p.effort/.39)):0;
    const targetX=mix(w*(.121+start*.08),x-p.heading*w*.115,link);
    const targetY=mix(h*(.414-start*.042),y+h*(.078+.021*(1-link)),link);
    const fromX=p.x,fromY=p.y;
    const k=1-Math.exp(-(moved?5.4:2.1)*dt);
    p.x=mix(p.x,targetX,k);p.y=mix(p.y,targetY,k);
    const dx=(p.x-fromX)/(w*dt),dy=(p.y-fromY)/(h*dt);
    const targetYaw=p.heading>0?.45:-2.69;
    p.yaw+=turn(p.yaw,targetYaw)*(1-Math.exp(-3.5*dt));
    const bank=moved?clamp(dy*.33+dx*.19,-.22,.22):-.015;
    p.bank=mix(p.bank,bank,1-Math.exp(-4*dt));
    p.s=mix(.30,.63,start)+.58*smooth(p.effort/.44);
    p.appear=smooth((p.age-.08)/1.0);
    return p;
  }
  function landing(p,w,h,x,y){
    return {x:p.x,y:p.y,yaw:p.yaw,bank:p.bank,s:p.s,appear:p.appear,
      toX:x,toY:y,duration:clamp(.97+Math.hypot((x-p.x)/w,(y-p.y)/h)*.62,1.0,1.5)};
  }
  function atLand(m,elapsed){
    const u=clamp(elapsed/m.duration),q=smooth(u),arc=Math.sin(Math.PI*u);
    return {x:mix(m.x,m.toX,q),y:mix(m.y,m.toY,q)-arc*32,
      yaw:m.yaw+turn(m.yaw,Math.cos(m.yaw)<0?-2.9:.24)*q,bank:mix(m.bank,.03,q)-arc*.12,
      s:m.s*(1-.17*q),alpha:mix(m.appear,1,q)*(1-smooth((elapsed-m.duration-.11)/.58)),
      release:clamp((elapsed-m.duration-.10)/.86)};
  }
  window.FlightMotion={create,advance,landing,atLand};
})();
