import {openHandFrom} from './gesture-state.mjs?v=whole-hand-1';
const $=id=>document.getElementById(id);
const button=$('camera-toggle'), panel=$('gesture-panel'), video=$('gesture-video'), guide=$('gesture-guide'),
      feedback=$('gesture-feedback'), slider=$('gesture-progress'), closeButton=$('camera-close'),
      preview=$('gesture-preview'), pointer=$('gesture-pointer');
const scene=$('scene');
let runtime=null, detector=null, stream=null, generation=0, tick=0, active=false, cameraFrame=false;
function events(type,detail){scene.dispatchEvent(new CustomEvent('aurora-particle-'+type,{detail}));}
function status(head,body){if(guide.textContent!==head)guide.textContent=head;if(feedback.textContent!==body)feedback.textContent=body;}
function progress(v){slider.value=v;panel.style.setProperty('--gesture-progress',Math.round(v*100)+'%');}
function release(show=false){
 ++generation;active=false;
 if(cameraFrame)video.cancelVideoFrameCallback(tick);else cancelAnimationFrame(tick);
 if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}
 video.srcObject=null;preview.hidden=true;pointer.hidden=true;scene.classList.remove('camera-active');
 panel.dataset.locked='false';button.setAttribute('aria-pressed','false');button.textContent='手势模式';
 if(!show)panel.hidden=true;
 events('off');
}
function fail(head,body){
 release(true);panel.hidden=false;status(head,body);progress(0);
}
async function buildDetector(){
 if(detector)return detector;
 if(!runtime){
   runtime=(async()=>{
     const {createHandEngine}=await import('./hand-engine.mjs?v=1');
     return createHandEngine();
 })().catch(error=>{runtime=null;throw error;});
 }
 detector=await runtime;return detector;
}
async function start(){
 if(active){release();return;}
 scene.dispatchEvent(new CustomEvent('aurora-touch-off'));
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||typeof WebAssembly==='undefined'){
   fail('此浏览器不能打开摄像头','点「改用触摸」照样能玩粒子，或用手机浏览器打开链接。');return;
 }
 active=true;
 const mine=++generation;
 panel.hidden=false;preview.hidden=false;pointer.hidden=true;progress(0);
 button.setAttribute('aria-pressed','true');button.textContent='关摄像头';
 status('请允许摄像头','只在当前设备识别手势，不录制、不上传。');
 scene.classList.add('camera-active');
 events('camera');
 let acquired=null;
 try{
   // Initiate permission while still processing the user click. Never request audio.
   acquired=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:480},height:{ideal:360},frameRate:{ideal:24,max:30}}});
   if(mine!==generation){acquired.getTracks().forEach(x=>x.stop());return;}
   const track=acquired.getVideoTracks()[0];
   if(!track){acquired.getTracks().forEach(x=>x.stop());throw Error('No video track');}
   stream=acquired;video.srcObject=stream;
   await video.play();
   if(mine!==generation)return;
   track.addEventListener('ended',()=>{if(mine===generation)fail('摄像头已关闭','点「改用触摸」继续玩粒子。');},{once:true});
   status('正在加载手势识别','第一次需要下载手势组件，也可以选下方「改用触摸」。');
   // This helper only loads same-origin files, and inference is local.
   let loadTimer;
   const deadline=new Promise((_,reject)=>{loadTimer=setTimeout(()=>reject(Error('Hand module still loading')),32000);});
   const d=await Promise.race([buildDetector(),deadline]).finally(()=>clearTimeout(loadTimer));
   if(mine!==generation)return;
   let pose=null,poseAt=null,frameCount=0,lastAt=null,sent=null;
   let lastInFrame=-1,lastScan=-1000,notice='',noHandsSince=null,processing=false;
   cameraFrame=typeof video.requestVideoFrameCallback==='function'&&typeof video.cancelVideoFrameCallback==='function';
   const schedule=()=>{tick=cameraFrame?video.requestVideoFrameCallback(poll):requestAnimationFrame(poll);};
   status('张手会散开，合手会成树','手心朝镜头，整只手放进取景框。');
   async function poll(now){
     if(mine!==generation)return;
     schedule();
     if(processing||video.readyState<2||now-lastScan<37||video.currentTime===lastInFrame)return;
     lastScan=now;lastInFrame=video.currentTime;
     processing=true;
     try{
       const mark=await d.landmarks(video);
       if(mine!==generation)return;
       now=performance.now();
       const p=openHandFrom(mark,video.videoWidth/video.videoHeight||1);
       panel.dataset.locked=p?'true':'false';
       panel.dataset.pose=p?.pose??'missing';
       pointer.hidden=!p;
       if(p){
         noHandsSince=null;
         pointer.style.left=(p.x*100)+'%';pointer.style.top=(p.y*100)+'%';
       }else if(noHandsSince===null)noHandsSince=now;
       const nextPose=p?.pose??null;
       if(nextPose!==pose||(lastAt!==null&&now-lastAt>1500)){pose=nextPose;poseAt=now;frameCount=0;}
       lastAt=now;frameCount++;
       const stable=!!pose&&pose!=='neutral'&&now-poseAt>=135&&frameCount>=2;
       if(stable&&pose!==sent){sent=pose;events('pose',{pose});}
       const phase=scene.dataset.morphPhase||'tree';
       progress(p?(stable?1:pose&&pose!=='neutral'?Math.min(.96,(now-poseAt)/135):0):0);
       const message=p? (stable?pose:'seen'):now-(noHandsSince??now)>2100?'search':'ready';
       const copy={
          search:['还没看到手','手心朝镜头，整只手放进取景框，避开逆光。'],
          ready:['张手会散开，合手会成树','让整只手入框，不用对准指尖。'],
          seen:['已看到手','张开手掌或轻轻握拳，保持一下。'],
          open:['已识别：张开','星尘聚成圣诞老人和麋鹿。合拢手掌让它落地。'],
          closed:['已识别：合拢',phase==='tree'?'这是完整的圣诞树。张开手掌就能再玩。':'圣诞老人落地后，星尘会重新长成树。'],
       }[message];
       if(notice!==message+phase){status(copy[0],copy[1]);notice=message+phase;}
     }catch(error){if(mine===generation){console.warn('Local hand recognition stopped:',error);fail('这个浏览器没能运行手势识别','可以改用触屏上的「散开／成树」；想用摄像头时，可试试手机系统浏览器。');}}finally{processing=false;}
   }
   schedule();
 }catch(error){
   if(mine!==generation)return;
   if(error?.name==='NotAllowedError'||error?.name==='SecurityError')fail('摄像头权限没有开启','不影响看动画和触摸互动。需要手势时，可以到浏览器里允许摄像头。');
   else if(error?.name==='NotFoundError'||error?.name==='NotReadableError')fail('摄像头暂时不可用','看看摄像头是不是被别的应用占用，也可以直接用触摸。');
   else{console.warn('Camera mode unavailable:',error);fail('手势模式没能启动','可以继续用触摸；如果网络较慢，稍后再试手势模式。');}
 }
}
button.addEventListener('click',()=>void start());
closeButton.addEventListener('click',()=>{release();queueMicrotask(()=>scene.dispatchEvent(new CustomEvent('aurora-hand-touch-fallback')));});
window.addEventListener('pagehide',()=>release());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)release();});

