import {openHandFrom,makeOpenHandState} from './gesture-state.mjs?v=whole-hand-1';
const $=id=>document.getElementById(id);
const button=$('camera-toggle'), panel=$('gesture-panel'), video=$('gesture-video'), guide=$('gesture-guide'),
      feedback=$('gesture-feedback'), slider=$('gesture-progress'), closeButton=$('camera-close'),
      preview=$('gesture-preview'), pointer=$('gesture-pointer');
const scene=$('scene');
let runtime=null, detector=null, stream=null, generation=0, tick=0, active=false, autoClose=0, readySeen=false, cameraFrame=false;
function events(type,detail){scene.dispatchEvent(new CustomEvent('aurora-hand-'+type,{detail}));}
function status(head,body){if(guide.textContent!==head)guide.textContent=head;if(feedback.textContent!==body)feedback.textContent=body;}
function progress(v){slider.value=v;panel.style.setProperty('--gesture-progress',Math.round(v*100)+'%');}
function release(show=false){
 ++generation;active=false;
 clearTimeout(autoClose);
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
   fail('此浏览器不能打开摄像头','可以直接左右滑动树身，或用手机浏览器打开链接试试。');return;
 }
 clearTimeout(autoClose);
 active=true;readySeen=scene.classList.contains('ready');
 const mine=++generation;
 panel.hidden=false;preview.hidden=false;pointer.hidden=true;progress(0);
 button.setAttribute('aria-pressed','true');button.textContent='关摄像头';
 status('请允许摄像头','只在当前设备识别手势，不录制、不上传。');
 scene.classList.add('camera-active');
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
   track.addEventListener('ended',()=>{if(mine===generation)fail('摄像头已关闭','仍然可以用手指滑动树身。');},{once:true});
   status('正在加载手势识别','第一次需要下载手势组件，也可以选下方「改用触摸」。');
   // This helper only loads same-origin files, and inference is local.
   let loadTimer;
   const deadline=new Promise((_,reject)=>{loadTimer=setTimeout(()=>reject(Error('Hand module still loading')),32000);});
   const d=await Promise.race([buildDetector(),deadline]).finally(()=>clearTimeout(loadTimer));
   if(mine!==generation)return;
   const state=makeOpenHandState();
   let unlocked=false;
   let lastInFrame=-1,lastScan=-1000,notice='',noHandsSince=null,processing=false;
   cameraFrame=typeof video.requestVideoFrameCallback==='function'&&typeof video.cancelVideoFrameCallback==='function';
   const schedule=()=>{tick=cameraFrame?video.requestVideoFrameCallback(poll):requestAnimationFrame(poll);};
   status('1 / 2 张开手掌','手心朝镜头，整只手放进取景框。');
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
       const next=state.update(p,now);
       panel.dataset.locked=p?'true':'false';
       panel.dataset.pose=p?.pose??'missing';
       pointer.hidden=!p;
       if(p){
         noHandsSince=null;
         pointer.style.left=(p.x*100)+'%';pointer.style.top=(p.y*100)+'%';
       }else if(noHandsSince===null)noHandsSince=now;
       progress(next.level);
       if(next.stage==='palm'){
         const id=p ? (p.pose==='open'?'open':'seen') : now-(noHandsSince??now)>2000?'search':'palm';
         if(id!==notice){
           status(id==='search'?'还没看到手':'1 / 2 张开手掌',
             id==='search'?'让手心朝镜头，整只手入框，避开逆光。':id==='open'?'认到张开的手了。':id==='seen'?'已看到手，把手指张开就能召来雪橇。':'手心朝镜头，整只手放进取景框。');
           notice=id;
         }
       }else if(next.stage==='trace'){
         if(!unlocked&&p){unlocked=true;events('unlock',{x:next.x,y:next.y});}
         if(!p){if(next.paused){notice='trace-wait';status('手出框了','把手放回取景框，雪橇会接着跟你走。');}return;}
         const id=next.closing&&next.canLand?'closing':'trace-go';
         if(id!==notice){
           status(id==='closing'?'正在降落…':'2 / 2 握拳降落',
             id==='closing'?'握住一下，让雪橇落地。':'移动手掌能引路。想降落时直接握拳，不用对准圆圈。');
           notice=id;
         }
         events('move',{x:next.x,y:next.y,trace:next.trace,level:next.level,landing:next.closing&&next.canLand});
       }else if(next.stage==='done'){
         release(true);status('雪橇降落了','看，星尘正在长成圣诞树。');progress(1);
         events('done',{x:next.x,y:next.y,direction:next.direction,loop:next.loop});
         autoClose=setTimeout(()=>{panel.hidden=true;},1500);
       }
     }catch(error){if(mine===generation){console.warn('Local hand recognition stopped:',error);fail('这个浏览器没能运行手势识别','可以继续滑动树身；想用摄像头时，可试试手机系统浏览器。');}}finally{processing=false;}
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
closeButton.addEventListener('click',()=>{release();queueMicrotask(()=>events('touch-fallback'));});
window.addEventListener('pagehide',()=>release());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)release();});

new MutationObserver(()=>{if(!active)return;if(scene.classList.contains('ready'))readySeen=true;else if(readySeen)release();}).observe(scene,{attributes:true,attributeFilter:['class']});
