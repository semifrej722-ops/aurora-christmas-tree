import * as T from './three-r160.min.mjs';
import {GLTFLoader} from './gltf-loader-r160.mjs';
import {MeshoptDecoder} from './meshopt-decoder.mjs';
import {framing,poseAt,motionBlend} from './rider-motion.mjs';
const V=(x,y,z)=>new T.Vector3(x,y,z);
function distribution(root,n){
 const entries=[], A=V(),B=V(),C=V(), AB=V(),AC=V();
 let max=0;
 root.traverse(o=>{
   if(!o.isMesh)return;
   const g=o.geometry,p=g.attributes.position,idx=g.index;
   const indexAt=j=>idx?idx.getX(j):j;
   const label=o.name.toLowerCase(),color=label.includes('char')?'#ed9d8a':label.includes('rein')||label.includes('reindeer')?'#dab991':'#ffe4b5';
   for(let j=0;j<(idx?idx.count:p.count);j+=3){
     const i0=indexAt(j),i1=indexAt(j+1),i2=indexAt(j+2);
     o.getVertexPosition(i0,A).applyMatrix4(o.matrixWorld);
     o.getVertexPosition(i1,B).applyMatrix4(o.matrixWorld);
     o.getVertexPosition(i2,C).applyMatrix4(o.matrixWorld);
     const area=AB.subVectors(B,A).cross(AC.subVectors(C,A)).length();
     if(area>1e-7){max+=area;entries.push({o,i0,i1,i2,max,color});}
   }
 });
 let seed=39172;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 return Array.from({length:n},()=>{
   const r=rand()*max;let low=0,high=entries.length-1;
   while(low<high){const mid=low+high>>1;if(entries[mid].max<r)low=mid+1;else high=mid;}
   const a=Math.sqrt(rand()),b=rand();
   return {...entries[low],a:1-a,b:a*(1-b),c:a*b};
 });
}
async function loadAsset(){
 const options={cache:'force-cache'};
 const res=await fetch('./ride-film-v2.json',options);if(!res.ok)throw Error('asset manifest');
 const {pieces,bytes}=await res.json();
 if(!Number.isInteger(bytes)||bytes<=0||bytes>8500000||!Array.isArray(pieces)||pieces.length>20)throw Error('asset bounds');
 const parts=await Promise.all(pieces.map(async p=>{
   if(!/^ride-film-v2-\d+\.part$/.test(p))throw Error('asset name');
   const r=await fetch('./'+p,options);if(!r.ok)throw Error('asset part');
   return new Uint8Array(await r.arrayBuffer());
 }));
 const all=new Uint8Array(bytes);
 let off=0;for(const p of parts){all.set(p,off);off+=p.byteLength;}
 if(off!==bytes)throw Error('asset size mismatch');
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 return loader.parseAsync(all.buffer,'');
}
// Materials keep their original PBR maps. The breakup is a spatial cut through
// the real skinned surfaces, not an opacity fade or a second silhouette.
function addDissolve(material,control){
 const prior=material.onBeforeCompile;
 material.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);
   shader.uniforms.auroraMaskMode=control.mode;
   shader.uniforms.auroraMaskCut=control.cut;
   shader.vertexShader=`varying vec3 auroraSurface;
`+shader.vertexShader.replace(
     '#include <worldpos_vertex>',
     `#include <worldpos_vertex>
 auroraSurface=(modelMatrix*vec4(transformed, 1.0)).xyz;`
   );
   shader.fragmentShader=`
     varying vec3 auroraSurface;
     uniform float auroraMaskMode;
     uniform float auroraMaskCut;
     float auroraNoise(vec3 v){
       vec3 cell=floor(v), tile=fract(v);
       tile=tile*tile*(3.0-2.0*tile);
       vec3 hash3=vec3(17.17,39.03,87.11);
       vec4 k=vec4(0.0,hash3.x,hash3.y,hash3.x+hash3.y)+dot(cell,hash3);
       vec4 a=fract(sin(k)*23149.329),b=fract(sin(k+hash3.z)*23149.329);
       vec4 h=mix(a,b,tile.z);
       return mix(mix(h.x,h.y,tile.x),mix(h.z,h.w,tile.x),tile.y);
     }
   `+shader.fragmentShader.replace(
     '#include <clipping_planes_fragment>',
     `#include <clipping_planes_fragment>
       float ashRim=0.0;
       if(auroraMaskMode>0.5){
         vec3 wp=auroraSurface;
         float grain=(auroraNoise(wp*14.0)-0.5)*0.12+(auroraNoise(wp*47.0)-0.5)*0.048;
         float q;
         if(auroraMaskMode<1.5){
           float radial=abs(wp.x+0.08)*0.37+abs(wp.y-1.26)*0.46+abs(wp.z)*0.27;
           q=auroraMaskCut-radial+grain;
         }else{
           q=wp.y/2.37-auroraMaskCut+grain*2.27+0.062*sin(wp.x*5.3+wp.z*4.2);
         }
         if(q<0.0) discard;
         ashRim=(1.0-smoothstep(0.005,0.043,q))*0.73;
       }
     `
   ).replace('#include <opaque_fragment>',
       `outgoingLight += ashRim*vec3(1.0,0.53,0.19);
#include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=> 'aurora-surface-v3';
}
export async function createRiderStage(scene){
 const gltf=await loadAsset();
 const canvas=document.createElement('canvas');
 canvas.id='rider-stage';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}
 catch{scene.dataset.riderEngine='fallback';return null;}
 scene.querySelector('#lights').after(canvas);
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.23;renderer.setClearColor(0,0);
 const stage=new T.Scene();
 stage.add(new T.HemisphereLight(0xb6d8f4,0x635560,2.9));
  stage.add(new T.AmbientLight(0xf2ecff,.38));
 const key=new T.DirectionalLight(0xffdbb4,3.15);key.position.set(3,5,5);stage.add(key);
 const rim=new T.DirectionalLight(0xb6d9ff,3.3);rim.position.set(-3,4,-5);stage.add(rim);
 const fill=new T.DirectionalLight(0xf0dfd9,.63);fill.position.set(3,1,3.5);stage.add(fill);
 const camera=new T.OrthographicCamera();camera.position.set(0,1.94,12);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 const root=new T.Group();stage.add(root);root.add(gltf.scene);gltf.scene.rotation.y=Math.PI/2;
 const control={mode:{value:0},cut:{value:0}},materials=new Set();
 gltf.scene.traverse(o=>{
   if(o.isSkinnedMesh)o.frustumCulled=false;
   if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
 });
 materials.forEach(m=>addDissolve(m,control));
 const ramp=(v,a,b)=>{const x=Math.min(1,Math.max(0,(v-a)/(b-a)));return x*x*(3-2*x);};
 const clips=gltf.animations.filter(clip=>clip.tracks.length>0&&clip.duration>0);
 if(!clips.length)throw Error('missing landing clip');
 const mixer=new T.AnimationMixer(gltf.scene);
 const duration=Math.max(...clips.map(c=>c.duration));
 const actions=clips.map(clip=>{
  const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
  return {action,until:Math.max(0,clip.duration-.00001)};
 });
 stage.updateMatrixWorld(true);
 const points=distribution(gltf.scene,2400),v=V(),tmp=V(),p1=V(),p2=V(),p3=V();
 const hoofNames=['front_hoof_L','front_hoof_R','hind_hoof_L','hind_hoof_R'];
 const hooves=hoofNames.map(n=>gltf.scene.getObjectByName(n)).filter(Boolean);
 const guideBone=gltf.scene.getObjectByName('head'),chest=gltf.scene.getObjectByName('chest');
 const ears=['ear_L','ear_R','tail'].map(n=>gltf.scene.getObjectByName(n)).filter(Boolean).map(o=>({o,rest:o.quaternion.clone()}));
 const signal=V(0,0,1), tilt=new T.Quaternion();
 let prevW=0,prevH=0,lost=false;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;hide();scene.dataset.riderEngine='fallback';});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;scene.dataset.riderEngine='mesh';});
 // Warm the patched shaders off-screen so the first reveal does not hitch.
 try{
   if(typeof renderer.compileAsync==='function')await renderer.compileAsync(stage,camera);
   else renderer.compile(stage,camera);
 }catch(_){/* The next render can still use the browser's ordinary path. */}
 scene.dataset.riderEngine='mesh';
 function hide(){canvas.hidden=true;canvas.style.opacity='0';}
 function update(M,layout,t,reduce,orbit=0){
  if(lost||['tree','scatter','grow'].includes(M.phase)){hide();return null;}
  const {w,h,cx,base}=layout, f=framing(w,h,cx,base), p=poseAt(M,t,reduce);
  const sx=f.px*1.60;
  if(prevW!==w||prevH!==h){prevW=w;prevH=h;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.33));renderer.setSize(w,h,false);}
  const ground=base+(f.airY-base)*p.lift,ax=cx+f.px*p.travel;
  camera.left=-ax/sx;camera.right=(w-ax)/sx;camera.top=ground/sx;camera.bottom=(ground-h)/sx;camera.near=.1;camera.far=50;camera.updateProjectionMatrix();
  root.rotation.y=p.turn+orbit-.08;
  const k=M.phase==='land'?M.progress:M.phase==='seed'?1:0;
  for(const {action,until} of actions){action.paused=false;action.time=Math.min(until,k*duration);}
  mixer.update(0);
  for(let i=0;i<ears.length;i++){
   const {o,rest}=ears[i],e=M.elapsed??0;
   const u=(e+i*.43)%3.33;
   const flick=!reduce&&M.phase==='rider'&&e>.15?Math.sin(u*16)*Math.exp(-((u-1.24)**2)*19)*.15:0;
   o.quaternion.copy(rest).multiply(tilt.setFromAxisAngle(signal,flick*(i===1?-1:1)));
  }
  stage.updateMatrixWorld(true);
  let alpha=motionBlend(M);
  control.mode.value=0;
  if(M.phase==='assemble'){
    alpha=ramp(M.progress,.59,.84);
    control.mode.value=1;
    control.cut.value=-.08+1.28*ramp(M.progress,.64,.996);
  }else if(M.phase==='seed'){
    alpha=M.progress<.575?1:0;
    control.mode.value=2;
    control.cut.value=-.108+1.25*Math.max(0,Math.min(1,(M.progress-.048)/.516));
  }
  if(alpha>.006){canvas.hidden=false;canvas.style.opacity=String(alpha);renderer.render(stage,camera);}else hide();
  function project(v){v.project(camera);return [(v.x+1)*w*.5,(1-v.y)*h*.5];}
  const g=guideBone?guideBone.getWorldPosition(v):root.localToWorld(v.set(1.0,1.31,0));
  g.add(V(.29,-.17,.31));
  const guide=project(g),body=chest?project(chest.getWorldPosition(tmp)):null,feet=hooves.map(o=>{o.getWorldPosition(tmp);tmp.y-=.106;return project(tmp);});
  return {alpha,guide,body,contact:p.lift===0,ground,feet,point(i){
   const e=points[i%points.length];
   e.o.getVertexPosition(e.i0,p1);e.o.getVertexPosition(e.i1,p2);e.o.getVertexPosition(e.i2,p3);
   v.set(0,0,0).addScaledVector(p1,e.a).addScaledVector(p2,e.b).addScaledVector(p3,e.c).applyMatrix4(e.o.matrixWorld);
   const height=Math.max(0,Math.min(1,v.y/2.36));
   const r=project(v);return [r[0],r[1],e.color,height];
  }};
 }
 return {update,hide};
}
