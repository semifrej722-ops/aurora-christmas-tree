import {Human} from './human-runtime.mjs';
const opts={
 modelBasePath:new URL('./',import.meta.url).href,
 wasmPath:new URL('./',import.meta.url).href,
 cacheModels:false,warmup:'none',skipAllowed:false,debug:false,
 face:{enabled:false},body:{enabled:false},object:{enabled:false},
 segmentation:{enabled:false},gesture:{enabled:false},
 filter:{enabled:false,width:0,height:0,flip:false,return:false},
 hand:{enabled:true,landmarks:true,maxDetected:1,minConfidence:.40,skipFrames:0,skipTime:0,rotation:true}
};
export async function createHandEngine(){
 let human=new Human({...opts,backend:'wasm'});
 try{await human.load();if(human.tf.getBackend()!=='wasm')throw Error('WASM hand backend unavailable');}
 catch(e){human=new Human({...opts,backend:'cpu'});await human.load();}
 return {
  backend:human.tf.getBackend(),
  async landmarks(source){
   const w=source.videoWidth||source.naturalWidth||source.width||1;
   const h=source.videoHeight||source.naturalHeight||source.height||1;
   const r=await human.detect(source);
   const points=r?.hand?.[0]?.keypoints;
   if(!points?.length)return null;
   return points.map(([x,y,z])=>({x:x/w,y:y/h,z:(z||0)/w}));
  }
 };
}
