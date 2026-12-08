const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const xy=(a,b,aspect)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y);
function straight(a,b,c,aspect){
  const x=(a.x-b.x)*aspect,y=a.y-b.y,u=(c.x-b.x)*aspect,v=c.y-b.y;
  return (x*u+y*v)/(Math.hypot(x,y)*Math.hypot(u,v)||1)<-.63;
}
export function palmFrom(points,aspect=1){
  if(!points||points.length<21)return null;
  const wrist=points[0],mid=points[9],tip=points[8], palmSize=xy(wrist,mid,aspect);
  if(palmSize<.031 || !Number.isFinite(palmSize+tip.x+tip.y))return null;
  const point=straight(points[5],points[6],points[7],aspect)&&xy(wrist,tip,aspect)>1.06*xy(wrist,points[6],aspect);
  return {point,indexX:clamp(1-tip.x),indexY:clamp(tip.y),pinch:xy(points[4],tip,aspect)/palmSize};
}
// Speed-adaptive low-pass filter based on Casiez, Roussel & Vogel (CHI 2012).
// https://github.com/casiez/OneEuroFilter
export function fingertipFilter(){
  let raw, smooth, time, vx=0,vy=0;
  const alpha=(hz,dt)=>1/(1+1/(2*Math.PI*hz*dt));
  return (p,now)=>{
    if(!smooth||now-time>270){raw=smooth={...p};time=now;vx=vy=0;return smooth;}
    const dt=clamp((now-time)*.001,.012,.12), speedGain=alpha(7,dt);
    vx+=(((p.x-raw.x)/dt)-vx)*speedGain;
    vy+=(((p.y-raw.y)/dt)-vy)*speedGain;
    const k=alpha(1.9+10*Math.hypot(vx,vy),dt);
    smooth={x:smooth.x+k*(p.x-smooth.x),y:smooth.y+k*(p.y-smooth.y)};
    raw=p;time=now;
    return smooth;
  };
}
// Camera space, after mirroring -> normalized usable screen space.
export const stagePoint=(x,y)=>({x:clamp((x-.09)/.82),y:clamp((y-.12)/.76)});
export const landingZone=(x,y)=>Math.hypot((x-.5)/.20,(y-.53)/.25)<=1;
export function makeGestureState({hold=105,distance=.17,dwell=1150}={}){
  const filter=fingertipFilter();
  let stage='palm',seenAt=null,last=null,lastPose=null,lastPoint=null,path=0,landAt=null,pinchAt=null,armed=false,anchor=null,prevHeading=null,angle=0,cross=0;
  return {update(p,now){
    if(stage==='done')return {stage,level:1};
    const out=(extra={})=>({stage,trace:path,level:Math.min(.65,path/distance*.65),...extra});
    if(!p){
      const missing=last===null?Infinity:now-last;
      if(missing>170){seenAt=null;pinchAt=null;landAt=null;anchor=null;}
      if(missing>270){lastPoint=null;prevHeading=null;armed=false;}
      return out({tracking:missing<=180,paused:missing>180});
    }
    const gap=last===null?Infinity:now-last;last=now;
    const tip={x:p.indexX??p.x,y:p.indexY??p.y};
    const finger=filter(tip,now);let current=stagePoint(finger.x,finger.y);
    if(p.point)lastPose=now;
    if(stage==='palm'){
      if(p.point){if(seenAt===null||gap>200)seenAt=now;}
      else if(lastPose===null||now-lastPose>120)seenAt=null;
      const level=seenAt===null?0:clamp((now-seenAt)/hold);
      if(level<1)return out({x:current.x,y:current.y,indexX:tip.x,indexY:tip.y,level,tracking:true});
      stage='trace';lastPoint={...current};armed=(p.pinch??1)>.39;
    }
    const ratio=p.pinch??1;
    if(ratio>.39){armed=true;pinchAt=null;anchor=null;}
    const eligible=path>=distance;
    if(!anchor&&armed&&eligible&&ratio<.32){
      const reference=lastPoint&&gap<=270?lastPoint:current;
      if(landingZone(reference.x,reference.y)||landingZone(current.x,current.y)){
        const base=landingZone(reference.x,reference.y)?reference:current;
        anchor={x:base.x,y:base.y};pinchAt=ratio<.29?now:null;
      }
    }
    if(anchor&&ratio<=.39)current=anchor;
    if(anchor&&ratio<.29&&pinchAt===null)pinchAt=now;
    else if(ratio>.36)pinchAt=null;
    let motion=Infinity;
    if(lastPoint&&gap<=270&&!anchor){
      const dx=current.x-lastPoint.x,dy=current.y-lastPoint.y,len=Math.hypot(dx,dy);
      motion=len/Math.max(.025,gap*.001);
      // Cap contribution (not movement) from a single noisy measurement.
      if(len>.0075){
        path+=Math.min(.11,len-.0045);
        cross+=dx;
        const heading=Math.atan2(dy,dx);
        if(prevHeading!==null){
          const turn=Math.atan2(Math.sin(heading-prevHeading),Math.cos(heading-prevHeading));
          if(Math.abs(turn)<1.65)angle+=turn;
        }
        prevHeading=heading;
      }
    }
    lastPoint=current;
    const centre=landingZone(current.x,current.y),enough=path>=distance;
    if(enough&&centre&&motion<.24&&ratio>.39){if(landAt===null)landAt=now;}
    else landAt=null;
    const still=landAt===null?0:clamp((now-landAt)/dwell);
    const pinch=pinchAt===null?0:clamp((now-pinchAt)/105);
    if(enough&&centre&&(pinch>=1||still>=1)){
      stage='done';return out({x:current.x,y:current.y,level:1,direction:cross<0?-1:1,loop:Math.abs(angle)>3.4});
    }
    return out({x:current.x,y:current.y,indexX:tip.x,indexY:tip.y,tracking:true,centre,enough,pinching:!!anchor,
      level:enough?.65+.34*Math.max(still,pinch):Math.min(.65,path/distance*.65)});
  }};
}
