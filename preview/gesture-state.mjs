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


// Use four fingers relative to their knuckles; the thumb and exact fingertip position do not steer.
export function openHandFrom(points,aspect=1){
  if(!points||points.length<21)return null;
  const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
  if(!Array.from(points).slice(0,21).every(valid))return null;
  const wrist=points[0],size=Math.max(xy(wrist,points[9],aspect),xy(points[5],points[17],aspect)*.86);
  if(!Number.isFinite(size)||size<.023||size>1.25)return null;
  let open=0,closed=0;
  for(const root of [5,9,13,17]){
    const [a,b,c,d]=points.slice(root,root+4);
    const l=xy(a,b,aspect)+xy(b,c,aspect)+xy(c,d,aspect);
    if(l<.22*size)continue;
    const extension=xy(a,d,aspect)/l;
    const reaches=xy(wrist,d,aspect)-xy(wrist,b,aspect);
    if(extension>.79&&reaches>.09*size)open++;
    else if(extension<.66||(extension<.85&&reaches<-.075*size))closed++;
  }
  const x=(wrist.x+points[5].x+points[9].x+points[13].x+points[17].x)/5;
  const y=(wrist.y+points[5].y+points[9].y+points[13].y+points[17].y)/5;
  return {pose:open>=3?'open':closed>=3?'closed':'neutral',x:clamp(1-x),y:clamp(y)};
}
export function makeOpenHandState({openHold=145,closeHold=175,leadTime=420,loss=190,maxFrameGap=1500}={}){
  const filter=fingertipFilter();
  let stage='palm',last=null,pose=null,poseAt=null,started=null,position={x:.5,y:.53},trace=0,delta=0;
  return {update(p,now){
    const report=(details={})=>({stage,level:0,trace,...position,...details});
    if(stage==='done')return report({level:1});
    if(!p){
      poseAt=null;pose=null;
      return report({paused:last===null||now-last>loss,level:stage==='trace'?.65:0});
    }
    const gap=last===null?Infinity:now-last;last=now;
    if(p.pose!==pose||gap>maxFrameGap||poseAt===null){pose=p.pose;poseAt=now;}
    const smooth=filter({x:p.x,y:p.y},now);
    const target=stagePoint(smooth.x,smooth.y);
    if(p.pose!=='closed'||stage!=='trace'){
      let dx=target.x-position.x,dy=target.y-position.y;
      if(stage==='trace'&&gap<=loss){const d=Math.hypot(dx,dy);if(d>.012){trace+=Math.min(.07,d);delta+=dx;}}
      position=target;
    }
    if(stage==='palm'){
      const level=pose==='open'?clamp((now-poseAt)/openHold):0;
      if(level<1)return report({pose,level,tracking:true});
      stage='trace';started=now;
      return report({pose,level:.65,tracking:true});
    }
    const canLand=now-started>=leadTime;
    const closing=p.pose==='closed';
    const closeTime=closing?now-Math.max(poseAt,started+leadTime):0;
    const finish=canLand&&closing?clamp(closeTime/closeHold):0;
    if(finish>=1){stage='done';return report({pose,level:1,tracking:true,direction:delta<0?-1:1,loop:false});}
    return report({pose,level:.65+.34*finish,tracking:true,closing,canLand});
  }};
}
