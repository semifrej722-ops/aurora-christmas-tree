import {palmFrom,makeGestureState} from './gesture-state.mjs?v=fluid-1';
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
   acquired=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:360},height:{ideal:270},frameRate:{ideal:24,max:30}}});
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
   const state=makeGestureState();
   let lastInFrame=-1,lastScan=-1000,notice='',noHandsSince=null,processing=false;
   cameraFrame=typeof video.requestVideoFrameCallback==='function'&&typeof video.cancelVideoFrameCallback==='function';
   const schedule=()=>{tick=cameraFrame?video.requestVideoFrameCallback(poll):requestAnimationFrame(poll);};
   status('1 / 2 伸出食指','对准摄像头，让星光找到你的手指。');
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
       const p=palmFrom(mark,video.videoWidth/video.videoHeight||1);
       const next=state.update(p,now);
       panel.dataset.locked=p&&(p.point||next.stage==='trace')?'true':'false';
       if(p||next.paused)pointer.hidden=!p||(!p.point&&next.stage==='palm');
       if(p){ noHandsSince=null;pointer.style.left=(p.indexX*100)+'%';pointer.style.top=(p.indexY*100)+'%'; }
       else if(noHandsSince===null)noHandsSince=now;
       progress(next.level);
       if(next.stage==='palm'){
         const id=now-(noHandsSince??now)>3500?'search':'palm';
         if(id!==notice){status('1 / 2 伸出食指',id==='search'?'没看到手，试着抬高一点、对准光线。':'对准摄像头，让星光找到你的手指。');notice=id;}
       }else if(next.stage==='trace'){
         if(!notice.startsWith('trace'))events('unlock',{x:next.x,y:next.y});
         if(!p){if(next.paused){notice='trace-wait';status('星光停住了','把食指放回取景框，就能接着引路。');}return;}
         if(next.enough&&next.centre){notice='trace-dock';status('在这里降落','拇指捏住食指，或在圈里停一秒。');}
         else if(next.enough){notice='trace-centre';status('把星光带进光圈','进圈后捏一下，或停一秒降落。');}
         else {notice='trace-go';status('2 / 2 牵着星光走','慢慢移动食指，不用画标准图形。');}
         if(p)events('move',{x:next.x,y:next.y,trace:next.trace,level:next.level,landing:next.centre&&next.enough});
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
