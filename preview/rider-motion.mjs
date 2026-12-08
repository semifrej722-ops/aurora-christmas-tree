const clamp=(x)=>Math.max(0,Math.min(1,x)), smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>t===1?b:a+(b-a)*t;
export function framing(w,h,cx,base){
 const portrait=w/h<.84;
 return {px:Math.min(w*.205,h*(portrait?.15:.153),152),cx,base, airY:h*(portrait?.63:.69)};
}
const home=[[.66,.1,.254],[.36,.1,-.256],[-.94,.1,.256],[-.63,.1,-.25]];
const flight=[[.89,.46,.254],[.30,.62,-.256],[-1.47,.33,.256],[-1.39,.47,-.25]];
export function poseAt(M,t=0,reduced=false){
 const p=M.progress??0, phase=M.phase;
 const land=phase==='land', seed=phase==='seed';
 const f=land?smooth(p/.60):seed?1:0;
 const l=land?1-Math.pow(clamp(p/.69),2):seed?0:1;
 const n=reduced?0:Math.sin(t*4.0);
 const compress=land?.16*smooth((p-.67)/.09)*(1-smooth((p-.77)/.23)):0;
 const feet=home.map((base,i)=>{
  let k=land?smooth((p-.07)/(i<2?.53:.67)):seed?1:0;
  const flying=flight[i];
  return [mix(flying[0]+.09*n*(i%2===0?1:-1),base[0],k),mix(flying[1]+.06*n*(i<2?1:-1),base[1],k),base[2]];
 });
 return {feet, compression:compress, lift:l, turn:mix(-.37,-.30,f)+n*.041*(1-f), pitch:mix(.045,0,f)-compress*.42, travel:land?-.19*Math.pow(1-f,1.4):seed?0:-.19, reach:mix(1,1.035,f)};
}
export function solveLeg(a,b,L1,L2,bend){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1e-5;
 const dd=Math.min(L1+L2-.001,Math.max(Math.abs(L1-L2)+.001,d));
 const x=(L1*L1-L2*L2+dd*dd)/(2*dd),y=bend*Math.sqrt(Math.max(0,L1*L1-x*x));
 return [a[0]+(x*dx-y*dy)/d,a[1]+(x*dy+y*dx)/d,b[2]];
}
export function motionBlend(M){
 if(M.phase==='assemble')return smooth((M.progress-.77)/.23);
 if(M.phase==='rider'||M.phase==='land')return 1;
 if(M.phase==='seed')return 1-smooth(M.progress/.36);
 return 0;
}
