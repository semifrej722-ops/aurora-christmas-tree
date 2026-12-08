import * as T from './three-r160.min.mjs';
import {framing,poseAt,solveLeg,motionBlend} from './rider-motion.mjs';
const V=(x,y,z)=>new T.Vector3(x,y,z), Y=V(0,1,0);
const mat=(c,r=.83)=>new T.MeshStandardMaterial({color:c,roughness:r});
const m={
 fur:mat(0x8a523e), saddleFur:mat(0xb58160), brisket:mat(0xc8a582), shank:mat(0x623c31), dark:mat(0x4b2a27),
 cream:mat(0xf4e5cf), inner:mat(0x7e4a48), horn:mat(0xc4a17d), hoof:mat(0x302b30,.55), nose:mat(0x41282b,.47),
 eye:mat(0x191722,.2), coat:mat(0x9c242d), lapel:mat(0xc1363a), skin:mat(0xe8ab83), cheek:mat(0xce796a),
 boot:mat(0x2d2531), strap:mat(0x5f272c), gold:mat(0xd99d51,.48), wool:mat(0xdfdbe0), gilded:mat(0x9c6d44)
};
const sphere=new T.SphereGeometry(1,18,14);
function mesh(parent,geom,material){
 const o=new T.Mesh(geom,material); parent.add(o);return o;
}
function ball(p,mat0,x,y,z,sx,sy,sz,turn=0){
 const o=mesh(p,sphere,mat0); o.position.set(x,y,z); o.scale.set(sx,sy,sz);o.rotation.z=turn;return o;
}
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
function connect(p,material,a,b,r1,r2,n=12){
 const o=mesh(p,new T.CylinderGeometry(r2,r1,1,n),material);moveSegment(o,V(...a),V(...b));return o;
}
function moveSegment(o,a,b){
 const delta=new T.Vector3().subVectors(b,a);o.position.copy(a).lerp(b,.5);
 o.quaternion.setFromUnitVectors(Y,delta.clone().normalize());o.scale.y=delta.length();
}
function line(p,material,knots,r=.025){
 const curve=new T.CatmullRomCurve3(knots.map(n=>V(...n)));
 return mesh(p,new T.TubeGeometry(curve,Math.max(8,knots.length*4),r,6,false),material);
}
// Sculpt the neck, torso, muzzle and sleeves as continuous oval sections, not stacked balls.
function loft(p,material,sections){
 const seg=20,positions=[],indices=[];
 const curve=new T.CatmullRomCurve3(sections.map(s=>V(...s.slice(0,3))));
 const radii=new T.CatmullRomCurve3(sections.map(s=>V(s[3],s[4],0)));
 const n=sections.length*4;
 for(let j=0;j<=n;j++){
  const c=curve.getPoint(j/n),d=curve.getTangent(j/n),r=radii.getPoint(j/n);
  for(let i=0;i<seg;i++){
   const a=i*Math.PI*2/seg,rr=Math.max(.003,r.x)*Math.cos(a);
   positions.push(c.x-d.y*rr,c.y+d.x*rr,c.z+Math.max(.003,r.y)*Math.sin(a));
   if(j<n){const a0=j*seg+i,b=j*seg+(i+1)%seg; indices.push(a0,b,a0+seg,b,b+seg,a0+seg);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return mesh(p,g,material);
}
function animal(root){
 const chest=group(root);
 loft(chest,m.fur,[[-1.48,1.51,0,.016,.012],[-1.27,1.59,0,.33,.22],[-.92,1.61,0,.48,.37],[-.48,1.56,0,.41,.34],[.05,1.58,0,.45,.36],[.42,1.66,0,.43,.30],[.64,1.72,0,.215,.20],[.74,1.72,0,.02,.015]]);
 ball(chest,m.brisket,.12,1.31,0,.48,.145,.28,.10);
 const head=group(chest,.28,1.61,0);
 loft(head,m.fur,[[.02,-.30,0,.02,.02],[.09,-.02,0,.32,.297],[.19,.38,0,.27,.244],[.34,.62,0,.212,.184],[.45,.86,0,.167,.14],[.51,1.03,0,.021,.02]]);
 loft(head,m.brisket,[[.26,-.22,0,.008,.012],[.37,.02,0,.16,.23],[.45,.31,0,.14,.198],[.48,.57,0,.12,.143],[.51,.78,0,.10,.11],[.53,.91,0,.006,.006]]);
 loft(head,m.fur,[[.35,.97,0,.01,.01],[.51,1.02,0,.225,.18],[.75,.96,0,.20,.171],[.95,.88,0,.134,.122],[1.11,.84,0,.083,.092],[1.17,.84,0,.02,.01]]);
 ball(head,m.brisket,.91,.796,0,.235,.077,.115,-.27);
 ball(head,m.nose,1.115,.86,0,.079,.072,.106,-.12);
 ball(head,m.saddleFur,1.141,.89,.047,.017,.008,.041,-.14);
 for(const s of [-1,1]){
  const z=s*.14;
  const ear=ball(head,m.fur,.385,1.19,s*.22,.075,.22,.091,.76);
  ear.rotation.x=s*.5;
  const inner=ball(head,m.inner,.405,1.225,s*.274,.045,.161,.042,.76);inner.rotation.x=s*.55;
  ball(head,m.saddleFur,.695,1.028,s*.145,.107,.076,.04,-.12);
  ball(head,m.eye,.715,1.023,s*.171,.054,.04,.021,-.10);
  ball(head,m.cream,.735,1.042,s*.185,.012,.011,.007);
  line(head,m.dark,[[.795,.826,s*.141],[.933,.805,s*.124],[1.035,.822,s*.092]],.012);
  const antler=[[.55,1.15,z],[.49,1.39,s*.21],[.31,1.67,s*.36],[.23,1.89,s*.43],[.30,2.09,s*.475]];
  for(let i=0;i<antler.length-1;i++)connect(head,m.horn,antler[i],antler[i+1],.050-i*.008,.046-i*.009);
  for(const [a,b,c] of [[antler[1],[.73,1.56,s*.31],[.76,1.72,s*.35]],[antler[2],[.03,1.81,s*.47],[.00,1.97,s*.52]],[antler[3],[.43,1.94,s*.47],[.49,2.07,s*.51]]]){
   connect(head,m.horn,a,b,.031,.021);connect(head,m.horn,b,c,.021,.005);
  }
  ball(head,m.strap,.795,.932,s*.138,.036,.18,.023,.39);
  ball(head,m.gold,.806,.882,s*.163,.047,.047,.014);
  for(let j=0;j<6;j++){
   const bx=-1.10+.132*j,by=1.79+.051*Math.cos(j*2);
   ball(chest,m.saddleFur,bx,by,s*(.28+.041*Math.sin(j)),.039,.020,.017,.13);
  }
 }
 const tail=group(chest,-1.33,1.62,0);
 loft(tail,m.fur,[[0,0,0,.095,.11],[-.14,.12,.03,.114,.12],[-.32,.20,.02,.073,.085],[-.40,.24,.01,.004,.006]]);
 ball(tail,m.cream,-.22,.135,.018,.155,.040,.063,-.55);
 const legs=[];
 for(let i=0;i<4;i++){
  const z=i%2===0?.253:-.254, front=i<2, x=front?.36:-.94;
  const upper=connect(root,m.fur,[0,0,0],[0,1,0],front?.155:.203,front?.075:.091);
  const lower=connect(root,m.shank,[0,0,0],[0,1,0],front?.078:.093,.049);
  const joint=ball(root,m.shank,0,0,0,.079,.093,.079);
  const fetlock=ball(root,m.dark,0,0,0,.077,.095,.072);
  const foot=group(root);
  ball(foot,m.hoof,.044,-.031,0,.13,.068,.082,-.19);
  ball(foot,m.hoof,.071,-.062,-.020,.12,.037,.060);
  ball(foot,m.hoof,.081,-.060,.041,.101,.039,.037);
  legs.push({z,x,front,upper,lower,joint,fetlock,foot});
 }
 return {chest,head,tail,legs};
}
function rider(chest){
 // Deep saddle and bent legs draped on opposite sides of the deer.
 const saddle=group(chest,-.56,1.99,0);
 ball(saddle,m.strap,0,0,0,.56,.118,.386,-.08);
 for(const z of [-.36,.36]){
  ball(saddle,m.coat,-.14,-.08,z,.443,.16,.045,-.15);
  line(saddle,m.gold,[[-.56,.017,z],[-.51,-.161,z*1.12],[-.19,-.217,z*1.1],[.12,-.205,z*1.04],[.30,-.135,z]],.018);
 }
 const s=group(chest,-.62,2.03,0), body=group(s);
 loft(body,m.coat,[[-.05,-.035,0,.03,.03],[-.05,.04,0,.31,.30],[-.04,.27,0,.36,.33],[.00,.52,0,.33,.295],[.045,.73,0,.25,.26],[.055,.84,0,.04,.04]]);
 ball(body,m.lapel,.17,.44,0,.226,.312,.284,-.15);
 ball(body,m.boot,-.005,.212,0,.366,.10,.334,-.09);
 ball(body,m.gold,.344,.26,.045,.039,.082,.10,-.1);
 ball(body,m.strap,.365,.258,.045,.031,.049,.065,-.1);
 ball(body,m.cream,.095,.729,0,.282,.092,.273,-.12);
 const face=group(body,.14,.865,0);
 ball(face,m.skin,.032,.16,0,.222,.26,.205,-.12);
 ball(face,m.cheek,.151,.135,.132,.083,.068,.075,.06);
 ball(face,m.cheek,.151,.135,-.132,.083,.068,.075,.06);
 for(const z of [-.15,.15]){
  ball(face,m.skin,-.003,.16,z*1.15,.078,.092,.046);
  ball(face,m.eye,.194,.218,z*.74,.027,.034,.018);
  ball(face,m.cream,.193,.268,z*.78,.038,.013,.025,-.18);
 }
 loft(face,m.wool,[[.18,-.234,0,.026,.03],[.255,-.122,0,.13,.119],[.211,.028,0,.153,.178],[.155,.139,0,.07,.179],[.086,.178,0,.019,.126]]);
 // Discrete sculpted locks keep the beard readable against its cool edge light.
 for(let i=-3;i<=3;i++)ball(face,i%2?m.cream:m.wool,.200+.014*Math.abs(i),-.027+.011*Math.abs(i),i*.039,.062,.155-.012*Math.abs(i),.044,-.14);
 ball(face,m.skin,.248,.17,0,.079,.057,.065,-.09);
 for(const z of [-.072,.072])ball(face,m.cream,.226,.095,z,.086,.041,.092,z>0?-.22:.22);
 ball(face,m.cream,.015,.353,0,.246,.075,.226,-.17);
 loft(face,m.coat,[[.021,.376,0,.207,.197],[-.01,.46,0,.193,.18],[-.096,.60,.006,.129,.123],[-.222,.654,.022,.091,.081],[-.348,.601,.031,.051,.046],[-.383,.514,.04,.012,.019]]);
 ball(face,m.cream,-.378,.491,.043,.085,.08,.076);
 ball(s,m.strap,-.416,.32,-.035,.244,.4,.305,.39);
 line(s,m.gold,[[-.57,.50,.075],[-.60,.607,.12],[-.60,.65,.032]],.025);
 for(const z of [-.32,.32]){
  loft(s,m.coat,[[-.12,.11,z*.66,.15,.12],[.092,-.01,z*1.06,.16,.137],[.272,-.227,z*1.28,.136,.111],[.295,-.328,z*1.31,.08,.084]]);
  loft(s,m.boot,[[.306,-.267,z*1.31,.109,.102],[.271,-.39,z*1.42,.116,.097],[.19,-.57,z*1.47,.097,.082],[.175,-.682,z*1.50,.072,.076]]);
  ball(s,m.cream,.299,-.312,z*1.34,.12,.061,.11,-.22);
  ball(s,m.boot,.258,-.655,z*1.50,.18,.103,.092,.03);
  ball(s,m.gold,.243,-.525,z*1.73,.042,.049,.017);
  loft(body,m.coat,[[.045,.627,z*.65,.10,.11],[.15,.57,z*.91,.144,.135],[.29,.387,z*1.07,.134,.108],[.49,.374,z*1.03,.114,.098],[.593,.404,z*.99,.075,.065]]);
  ball(body,m.cream,.552,.39,z,.076,.105,.108,-.10);
  ball(body,m.boot,.648,.397,z,.101,.081,.086,.1);
  ball(body,m.boot,.662,.452,z*.86,.047,.049,.039);
  line(chest,m.gilded,[[.075,2.425,z],[.40,2.31,z*.80],[.76,2.34,z*.66],[1.063,2.486,z*.52]],.013);
 }
 return {s,body};
}
function makeSampler(root,n){
 let total=0;
 const entries=[];
 root.traverse(o=>{
  if(!o.isMesh)return;
  const geom=o.geometry,p=geom.attributes.position,i=geom.index,v1=V(),v2=V(),v3=V(),a=V(),b=V();
  const idx=j=>i?i.getX(j):j;
  for(let k=0;k<(i?i.count:p.count);k+=3){
   a.fromBufferAttribute(p,idx(k)); b.fromBufferAttribute(p,idx(k+1));v3.fromBufferAttribute(p,idx(k+2));
   const area=.5*v1.subVectors(b,a).multiply(o.scale).cross(v2.subVectors(v3,a).multiply(o.scale)).length();
   if(area>1e-7){total+=area;entries.push({o,k,limit:total});}
  }
 });
 let seed=39272; const rng=()=> ((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 return Array.from({length:n},()=>{
  let lo=0,hi=entries.length-1,key=rng()*total;
  while(lo<hi){const j=lo+hi>>1;if(entries[j].limit<key)lo=j+1;else hi=j;}
  const {o,k}=entries[lo],g=o.geometry,p=g.attributes.position,px=V(),tmp=V(),i=g.index;
  const q=Math.sqrt(rng()),r=rng();
  [1-q,q*(1-r),q*r].forEach((f,j)=>px.addScaledVector(tmp.fromBufferAttribute(p,i?i.getX(k+j):k+j),f));
  const shade=o.material.color;
  const color=shade.r>shade.g*2.2?'#ed8472':shade.b>shade.r*.54?'#ffefdd':'#ecbf8f';
  return {o,px,color};
 });
}
export function createRiderStage(scene){
 const canvas=document.createElement('canvas');
 canvas.id='rider-stage';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
 scene.querySelector('#lights').after(canvas);
 let renderer;
 try{
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 }catch{canvas.remove();scene.dataset.riderEngine='fallback';return null;}
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.38;
 renderer.setClearColor(0,0);
 const stage=new T.Scene();
 stage.add(new T.HemisphereLight(0xbadffc,0x4c3043,1.82));
 const key=new T.DirectionalLight(0xffdaa7,2.75);key.position.set(3.4,7,5);stage.add(key);
 const rim=new T.DirectionalLight(0x8bcfff,2.75);rim.position.set(-2,4,-4);stage.add(rim);
 const fill=new T.DirectionalLight(0xd3e4ff,.56);fill.position.set(-4,1,5);stage.add(fill);
 const cam=new T.OrthographicCamera();cam.position.set(0,0,12);cam.updateMatrixWorld();
 const root=group(stage),model=animal(root),santa=rider(model.chest);
 const sample=makeSampler(root,2400), v=V();
 let w0=0,h0=0,px=1,w1=1,h1=1,lost=false;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;canvas.hidden=true;scene.dataset.riderEngine='fallback';});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;scene.dataset.riderEngine='mesh';});
 scene.dataset.riderEngine='mesh';
 function hide(){canvas.hidden=true;canvas.style.opacity='0';}
 function update(M,l,t,reduce,orbit=0){
  if(lost||['tree','scatter','grow'].includes(M.phase)){hide();return null;}
  const {w,h,cx,base}=l,f=framing(w,h,cx,base),p=poseAt(M,t,reduce);px=f.px;
  if(w0!==w||h0!==h){
   w0=w;h0=h;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));renderer.setSize(w,h,false);
  }
  const ground=base+(f.airY-base)*p.lift;
  const anchor=cx+px*p.travel;
  cam.left=-anchor/px;cam.right=(w-anchor)/px;cam.top=ground/px;cam.bottom=(ground-h)/px;
  cam.near=.1;cam.far=70;cam.updateProjectionMatrix();w1=w/2;h1=h/2;
  root.rotation.y=p.turn+orbit;
  model.chest.position.y=-p.compression;
  model.chest.rotation.z=p.pitch;
  model.head.rotation.z=M.phase==='land'?-.10*Math.sin((M.progress??0)*Math.PI):0;
  model.tail.rotation.z=reduce?0:.12*Math.sin(t*4.5)*(p.lift*.5+.25);
  santa.body.rotation.z=p.compression*.70;
  model.chest.updateMatrix();
  for(let i=0;i<4;i++){
   const L=model.legs[i], a=V(L.x,1.45,L.z).applyMatrix4(model.chest.matrix);
   const foot=V(...p.feet[i]),k=V(...solveLeg(a.toArray(),foot.toArray(),L.front?.73:.70,L.front?.69:.74,L.front?-1:1));
   const hock=k.clone().lerp(foot,.87);
   moveSegment(L.upper,a,k);moveSegment(L.lower,k,hock);
   L.joint.position.copy(k);L.fetlock.position.copy(hock);L.foot.position.copy(foot);
   L.foot.rotation.z=p.lift*(.12+i*.05);
  }
  stage.updateMatrixWorld(true);
  const b=motionBlend(M);
  if(b>.006){canvas.hidden=false;canvas.style.opacity=String(b);renderer.render(stage,cam);}else hide();
  function project(meshVec){meshVec.project(cam);return [(meshVec.x+1)*w1,(1-meshVec.y)*h1];}
  const guide=project(model.head.localToWorld(V(1.10,.64,.56)));
  return {alpha:b,guide,contact:p.lift===0,ground,feet:model.legs.map(l=>project(l.foot.localToWorld(V(0,-.10,0)))),point(i){
   const s=sample[i%sample.length];v.copy(s.px).applyMatrix4(s.o.matrixWorld);
   const r=project(v);return [r[0],r[1],s.color];
  }};
 }
 return {update,hide};
}
