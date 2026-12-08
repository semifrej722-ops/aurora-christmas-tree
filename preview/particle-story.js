
(() => {
  'use strict';
  const PI=Math.PI, TAU=PI*2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const mix=(a,b,u)=>a+(b-a)*u;
  const ease=u=>{u=clamp(u);return u*u*(3-2*u);};
  const durations={scatter:.97,assemble:1.36,land:1.32,seed:1.18,grow:2.60};
  function choreography(){
    let phase='tree', began=null, desired='closed', cycle=0;
    const step=(next,t)=>{phase=next;began=t;if(next==='scatter')cycle++;};
    return {
      request(pose){if(pose==='open'||pose==='closed')desired=pose;},
      tick(t,reduced=false){
        if(began===null)began=t;
        const dur=k=>durations[k]*(reduced?.30:1);
        for(let i=0;i<8;i++){
          const at=began;
          if(phase==='tree'&&desired==='open')step('scatter',t);
          else if(phase==='scatter'&&t-at>=dur('scatter'))step('assemble',at+dur('scatter'));
          else if(phase==='assemble'&&t-at>=dur('assemble'))step('rider',at+dur('assemble'));
          else if(phase==='rider'&&desired==='closed'&&t-at>=(reduced?.17:.52))step('land',t);
          else if(phase==='land'&&t-at>=dur('land'))step('seed',at+dur('land'));
          else if(phase==='seed'&&t-at>=dur('seed'))step('grow',at+dur('seed'));
          else if(phase==='grow'&&t-at>=dur('grow'))step('tree',at+dur('grow'));
          else break;
        }
        const elapsed=Math.max(0,t-began);
        return {phase,cycle,elapsed,desired,progress:durations[phase]?clamp(elapsed/dur(phase)):0};
      }
    };
  }

  // Hand-sculpted volumetric constellations (x forward, y up, z across the body).
  // All surfaces are sampled, including the far antler and legs.
  function shape(rand){
    const points=[];
    function ell(x,y,z,rx,ry,rz,n,c,slant=0, leg=0){
      for(let i=0;i<n;i++){
        const h=rand()*2-1, a=rand()*TAU, disk=Math.sqrt(1-h*h);
        const xp=rx*disk*Math.cos(a),yp=ry*h,zp=rz*disk*Math.sin(a);
        points.push({x:x+xp*Math.cos(slant)-yp*Math.sin(slant),y:y+xp*Math.sin(slant)+yp*Math.cos(slant),z:z+zp,c,leg});
      }
    }
    function bone(a,b,r,s,n,c,leg=0){
      const u=b[0]-a[0],v=b[1]-a[1],length=Math.hypot(u,v)||1;
      for(let i=0;i<n;i++){
        const p=rand(),q=rand()*TAU,rad=mix(r,s,p);
        points.push({x:mix(a[0],b[0],p)+Math.cos(q)*rad*v/length,y:mix(a[1],b[1],p)-Math.cos(q)*rad*u/length,z:mix(a[2],b[2],p)+Math.sin(q)*rad,c,leg});
      }
    }
    ell(-.24,-.14,0,.60,.216,.255,400,2);
    ell(-.67,-.14,0,.24,.171,.23,120,3);
    bone([.16,-.13,0],[.57,.24,0],.197,.105,168,2);
    ell(.71,.24,0,.23,.115,.12,127,3,-.285);
    ell(.88,.18,0,.07,.065,.075,48,4);
    ell(.889,.186,.041,.033,.03,.044,25,6);
    ell(.72,.278,.103,.025,.021,.019,15,5);
    ell(.72,.278,-.103,.025,.021,.019,15,5);
    bone([-.70,-.11,0],[-.97,.02,.019],.068,.016,46,4);
    for(const z of [-.18,.18]){
      const near=z>0;
      bone([.53,.29,z*.53],[.43,.42,z*1.23],.049,.010,30,3);
      const h0=[.62,.33,z*.55],h1=[.59,.49,z*1.3],h2=[.44,.69,z*1.75],h3=[.50,.82,z*1.96];
      bone(h0,h1,.030,.022,56,4);bone(h1,h2,.025,.017,58,4);bone(h2,h3,.020,.009,46,4);
      bone(h1,[.75,.63,z*1.57],.020,.008,48,4);bone(h2,[.23,.76,z*2.25],.020,.009,48,4);
      bone([.48,.63,z*1.61],[.34,.71,z*1.55],.016,.007,34,5);
      for(const front of [false,true]){
        const x=front?.10:-.58, knee=x+(front?.075:-.13), hoof=x+(front?.24:-.30);
        const g=(near?1:-1)*(front?1:-1);
        bone([x,-.19,z],[knee,-.40,z],.078,.045,60,2,g);
        bone([knee,-.40,z],[hoof,-.65,z],.046,.027,64,4,g);
        ell(hoof,-.66,z,.066,.036,.051,32,4,0,g);
      }
    }
    ell(-.27,.05,0,.30,.055,.24,86,4);
    ell(-.26,.30,0,.22,.255,.183,236,6,-.12);
    bone([-.45,.22,0],[-.03,.22,0],.026,.026,102,7);
    ell(-.215,.55,0,.122,.134,.123,132,8,-.15);
    ell(-.155,.490,.024,.120,.10,.126,132,5,-.39);
    ell(-.099,.547,.055,.036,.038,.04,25,8);
    ell(-.123,.592,.090,.019,.017,.01,13,4);
    ell(-.25,.654,0,.142,.045,.135,92,5,-.12);
    bone([-.245,.674,0],[-.39,.842,.021],.117,.015,130,6);
    ell(-.40,.835,.023,.04,.048,.041,39,5);
    for(const z of [-.15,.16]){
      bone([-.18,.38,z*.78],[.065,.28,z*1.4],.068,.046,70,6);
      ell(.08,.278,z*1.42,.039,.049,.043,36,5);
      ell(.119,.269,z*1.4,.034,.032,.042,24,8);
      bone([-.28,.13,z],[-.03,-.062,z*1.8],.082,.063,55,6);
      bone([-.03,-.06,z*1.8],[-.23,-.25,z*2.02],.073,.052,53,7);
      ell(-.15,-.26,z*2.03,.097,.05,.061,53,7);
      bone([.118,.26,z*1.4],[.50,.12,z*.63],.011,.012,44,4);
    }
    return points;
  }
  function edgePoint(d,l){
    const {w,h,cx}=l,a=d.theta, mobile=w/h<.80;
    const bend=(d.u-.5)*.17;
    const x=cx+Math.cos(a+bend)*(w*(.47+.10*(d.depth-.5)));
    const y=h*.475+Math.sin(a+bend)*h*(.29+.095*d.v) + (mobile?h*.013:0);
    return [clamp(x,w*.018,w*.982),clamp(y,h*.079,h*.891)];
  }
  function seedPoint(d,l){
    const {w,h,cx,base}=l,span=Math.min(w*.257,h*.28);
    const r=span*(.07+.92*d.v**1.6);
    return [cx+Math.cos(d.theta+1.47)*r,base-2+Math.sin(d.theta+1.47)*r*.102-d.depth*4];
  }
  function seedLift(p,height,jitter){
    const threshold=.045+.44*height+.102*jitter;
    return clamp((p-threshold)/(1-threshold));
  }
  const growGate=(height,d)=>.044+.60*height+d.g*.08;
  // Cubic paths share exact endpoints. Their tangents drive the luminous trails.
  function flightRoute(role,a,b,k,l,d,out=[]){
    const {w,h,cx,base}=l,lim=Math.min(w,h),s=(d.theta>Math.PI?1:-1)*(d.u<.13?-1:1);
    const dx=b[0]-a[0],dy=b[1]-a[1],radius=(.53+.57*d.v)*Math.min(lim,490),sin=Math.sin(d.theta),cos=Math.cos(d.theta);
    let ax,ay,bx,by;
    if(role==='scatter'){
      ax=a[0]+s*.24*radius+dx*.14;ay=a[1]-radius*(.04+.24*d.depth);
      bx=b[0]-dx*.24+s*.22*radius;by=b[1]+dy*.06+sin*.20*radius;
    }else if(role==='assemble'){
      ax=a[0]+(-dx*.14+s*.23*radius);ay=a[1]+s*.20*radius;
      bx=b[0]-dx*.28+sin*.18*radius;by=b[1]-cos*.21*radius-dy*.09;
    }else if(role==='seed'){
      ax=a[0]+s*.18*radius;ay=a[1]+Math.max(7,dy*.17)+radius*.036;
      bx=b[0]+sin*.15*radius+dx*.11;by=base-Math.max(8,dy*.30);
    }else{
      const swirl=(.19+.07*d.depth)*Math.min(radius,w);
      ax=cx+sin*swirl;ay=a[1]+dy*.32-13;
      bx=b[0]-cos*swirl;by=b[1]-dy*.30;
    }
    k=clamp(k);const q=1-k;
    out[0]=q*q*q*a[0]+3*q*q*k*ax+3*q*k*k*bx+k*k*k*b[0];
    out[1]=q*q*q*a[1]+3*q*q*k*ay+3*q*k*k*by+k*k*k*b[1];
    out[2]=3*(q*q*(ax-a[0])+2*q*k*(bx-ax)+k*k*(b[0]-bx));
    out[3]=3*(q*q*(ay-a[1])+2*q*k*(by-ay)+k*k*(b[1]-by));
    return out;
  }
  function create(){
    let s=11368933;const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
    const backup=shape(rand), n=2400;
    for(let i=backup.length-1;i>0;i--){const j=(rand()*(i+1))|0;[backup[i],backup[j]]=[backup[j],backup[i]];}
    const items=Array.from({length:n},(_,i)=>{
      const a=rand()*TAU;return {d:backup[i%backup.length],theta:a,u:rand(),v:rand(),g:rand(),depth:rand()};
    });
    const gold=['#bf8251','#ffbf78','#ffdfac','#fff2d6'];
    const ice=['#5879a2','#87bef7','#cce6ff','#eff7ff'];
    const hues=['#eaf8ff','#86c6ff','#dfaa7b','#f4c68e','#df9f60','#fff0d8','#ff8d70','#b86b6a','#ffbbab'];
    let sprites=null;
    function texture(){
      if(sprites||typeof document==='undefined')return sprites;
      sprites=['255,204,139','172,211,255'].map(rgb=>{
        const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
        const g=x.createRadialGradient(32,32,0,32,32,32);
        g.addColorStop(0,'rgba('+rgb+',.85)');g.addColorStop(.19,'rgba('+rgb+',.46)');
        g.addColorStop(.54,'rgba('+rgb+',.12)');g.addColorStop(1,'rgba('+rgb+',0)');
        x.fillStyle=g;x.fillRect(0,0,64,64);return c;
      });
      return sprites;
    }
    const coords=[];
    // Three art-directed paths carry a few filaments through the wider field.
    // They pull apart into different depth lanes and return to the same sculpture.
    function filaments(ctx,M,l,mesh,glows){
      const {phase,progress:p}=M,{w,h,cx,base}=l;
      if(!['scatter','assemble','grow'].includes(phase))return;
      const mobile=w/h<.82;
      const presence=Math.sin(Math.PI*clamp((p-.025)/.967))**.62;
      if(presence<.04)return;
      for(let lane=0;lane<3;lane++){
        const s=lane===1?-1:1, wide=Math.min(w,h*1.23), time=clamp((p-.031*lane)/(.91-.05*lane));
        const targetX=lane===1?w*.033:w*.965, targetY=h*[.23,.73,.53][lane];
        let a,b,c,d;
        if(phase==='scatter'){
          a=[cx-s*wide*(.11+.014*lane),base-h*[.40,.23,.34][lane]];
          b=[cx-s*wide*.40,a[1]-h*[.14,.10,.17][lane]];
          c=[cx+s*wide*.23,targetY-h*[.17,.14,.10][lane]];
          d=[targetX,targetY];
        }else if(phase==='assemble'){
          a=[targetX,targetY];
          const aim=mesh?.body??[cx+w*.04,h*.471];
          d=[aim[0]+wide*[.035,-.145,.126][lane],aim[1]+h*[-.118,.012,.035][lane]];
          b=[a[0]-s*wide*.15,a[1]+h*[.02,.08,.14][lane]];
          c=[d[0]-s*wide*.26,d[1]+h*[.18,.20,.03][lane]];
        }else{
          const hh=(base-l.top)*[.64,.86,.49][lane],r=wide*[.16,.21,.11][lane];
          a=[cx-s*r*.18,base];b=[cx+s*r*1.9,base-hh*.15];
          c=[cx-s*r*1.12,base-hh*.54];d=[cx+s*r*.09,base-hh];
        }
        const leader=Math.min(.997,time);
        const tail=(phase==='grow'?.23:.33)*Math.sin(Math.PI*leader)**.46;
        const warm=phase==='assemble'||phase==='grow'&&lane!==1;
        let prev=null;
        for(let j=0;j<=24;j++){
          const f=j/24,k=clamp(leader-tail*(1-f)),q=1-k;
          const x=q*q*q*a[0]+3*q*q*k*b[0]+3*q*k*k*c[0]+k*k*k*d[0];
          const y=q*q*q*a[1]+3*q*q*k*b[1]+3*q*k*k*c[1]+k*k*k*d[1];
          if(prev&&f>.24){
            ctx.globalAlpha=presence*f*f*(lane===2?.15:.24);
            ctx.lineWidth=(lane===2?.80:1.43)*(.48+.52*f);ctx.lineCap='round';
            ctx.strokeStyle=warm?'#ffcb93':'#a7d6ff';ctx.beginPath();ctx.moveTo(prev[0],prev[1]);ctx.lineTo(x,y);ctx.stroke();
          }
          const jitter=Math.min(mobile?7:11,2+tail*20)*(1-f*.61),spin=j*2.399+lane*2.6+(p*5.1);
          const size=.72+f*.92;
          ctx.globalAlpha=presence*(.14+.56*f);
          ctx.fillStyle=warm?(j%4===0?'#fff0cd':'#e7a868'):(j%5===0?'#f5fbff':'#a7cfff');
          ctx.fillRect(x+Math.sin(spin)*jitter,y+Math.cos(spin)*jitter*.65,size,size*.75);
          if(glows&&(j===24||j%6===0)&&f>.5){
            ctx.globalAlpha=presence*f*(j===24?.66:.26);
            const r=j===24?(lane===2?16:28):9;
            ctx.drawImage(glows[warm?0:1],x-r*.5,y-r*.5,r,r);
          }
          prev=[x,y];
        }
      }
      ctx.globalAlpha=1;
    }

    function draw(ctx,M,l,treeAt,t,reduced=false,mesh=null){
      const {phase,progress:p}=M;const {w,h,cx,base}=l;
      if(phase==='tree')return;
      const mobile=w/h<.82, max=reduced?(mobile?850:1150):mobile?1800:n;
      const sizeRatio=clamp(Math.min(w,h)/460,.76,1.28);
      const scale=Math.min(w*.406,h*.30,285), moving=!['rider','land'].includes(phase), glows=texture();
      ctx.globalCompositeOperation='lighter';
      // A low, off-axis drift in the snow bed, not a full-screen flash.
      if(phase==='seed'||phase==='grow'){
        const v=phase==='seed'?ease((p-.57)/.43):1-ease(p/.72);
        if(v>0&&glows){ctx.globalAlpha=v*.40;const wr=Math.min(w*.52,h*.40);ctx.drawImage(glows[0],cx-wr*.5,base-wr*.083,wr,wr*.17);}
      }
      for(let i=0;i<max;i++){
        const d=items[i], v=d.v,a=d.theta, bump=d.depth, bright=(i%23===0), big=(i%8===0);
        if(!moving&&mesh&&i%35!==0)continue;
        let from,to,k=0;
        let x,y,velX=0,velY=0,r,alpha,shade,warm=false;
        const wave=reduced?1:.76+.24*Math.sin(t*4.1+d.u*12);
        const glitter=phase==='scatter'||phase==='grow'?ice:gold;
        const loose=phase==='scatter'||phase==='assemble'?edgePoint(d,l):null;
        const seed=phase==='grow'||phase==='seed'?seedPoint(d,l):null;
        const tr=phase==='grow'||phase==='scatter'?treeAt(i,max):null;
        const point=phase==='assemble'||phase==='seed'||!moving?mesh?.point(i):null;
        const fallback=d.d, yaw=-.165;
        // Keep the no-WebGL route legible with its own constellation silhouette.
        const de=point??[cx+w*.018+(fallback.x+fallback.z*yaw)*scale,
          (phase==='land'?mix(h*.458,base-scale*.685,ease(p)):phase==='seed'?base-scale*.685:h*.458)-fallback.y*scale,
          hues[fallback.c],clamp((fallback.y+.72)/1.60)];
        const anatomy=de[3]??.5;
        if(phase==='scatter'){
          const delay=.025+.19*(1-tr[2])+.098*(d.g-.5);
          const u=clamp((p-Math.max(0,delay))/(1-Math.max(0,delay)));
          k=(reduced?ease(u):1-(1-u)**2.36);from=tr;to=loose;
          alpha=(.32+.43*bump)*ease(u/.26)+.047;
          if(big)alpha*=1.23;
          shade=ice[(v*4)|0];
        }else if(phase==='assemble'){
          const delay=.023+.105*d.g+.12*anatomy;
          const u=clamp((p-delay)/(1-delay));k=ease(u);from=loose;to=de;
          const arrive=ease((k-.38)/.58);
          warm=(v<.52||bright)&&k>.21;shade=arrive>.49?de[2]:warm?gold[(d.u*4)|0]:ice[(v*4)|0];
          alpha=mix(.32+.20*bump,.44+.35*bump,arrive)*(mesh?1-.86*ease((p-.84)/.16):1);
        }else if(phase==='seed'){
          const u=seedLift(p,anatomy,d.g);
          k=reduced?ease(u):u<.76?.89*(u/.76)**1.47:.89+.11*ease((u-.76)/.24);
          from=de;to=seed;
          const birth=mesh?ease(u/.15):1;
          alpha=birth*mix(.42+.36*bump,.48+.31*v,k);
          shade=u<.27&&v<.36?de[2]:gold[(d.u*4)|0];warm=u>.16;
        }else if(phase==='grow'){
          const gate=growGate(tr[2],d);
          const u=clamp((p-gate)/(1-gate));k=ease(u);from=seed;to=tr;
          warm=u<.58&&v<.49;
          shade=warm?gold[(d.u*4)|0]:ice[(v*4)|0];
          alpha=(.37+.36*bump)*(1-ease((p-.75)/.25)*ease((u-.42)/.52));
        }else{
          x=de[0]+(mesh?Math.cos(a+t*.44)*(6+11*d.v):0);
          y=de[1]+(mesh?Math.sin(a+t*.48)*(4+8*d.u):0);
          shade=de[2];alpha=(mesh?.14:.63)+(.22*bump);warm=v>.57;
        }
        if(from){
          const f=flightRoute(phase,from,to,k,l,d,coords);
          x=f[0];y=f[1];velX=f[2];velY=f[3];
          if(!reduced&&k>0&&k<1){const wander=Math.sin(k*PI)*(.8+1.5*bump);x+=Math.sin(a+t*1.9)*wander;y+=Math.cos(a+t*1.6)*wander;}
        }
        r=sizeRatio*(.48+.78*bump+(big?.40:0)+(bright?.53:0));
        alpha=clamp(alpha*wave,0,.89);
        if(alpha<.014||x< -20||x>w+20||y< -20||y>h+20)continue;
        // Short tangential streaks give scale and direction; fine distant grains never streak.
        if(!reduced&&from&&k>.035&&k<.97&&(bright||i%9===0&&bump>.72)){
          const speed=Math.hypot(velX,velY)||1, trail=Math.min(mobile?25:36,5+speed*.042)*Math.sin(k*PI)**.57*(.53+.56*bump);
          const tx=x-trail*velX/speed,ty=y-trail*velY/speed;
          ctx.lineWidth=bright?1.02:.57;ctx.lineCap='round';
          if(bright){
            const gradient=ctx.createLinearGradient(tx,ty,x,y);
            gradient.addColorStop(0,'transparent');gradient.addColorStop(.58,shade);gradient.addColorStop(1,warm?'#ffe9c9':'#e3f7ff');ctx.strokeStyle=gradient;
          }else ctx.strokeStyle=shade;
          ctx.globalAlpha=alpha*(bright?.77:.34);ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke();
        }
        if(glows&&bright&&(bump>.52||phase==='seed')){
          const halo=r*(phase==='seed'?4.2:5.6);
          ctx.globalAlpha=alpha*.36;
          ctx.drawImage(glows[warm?0:1],x-halo*.5,y-halo*.5,halo,halo);
        }
        ctx.globalAlpha=alpha;
        ctx.fillStyle=bright?(warm?'#fff2d4':'#f0fbff'):shade??glitter[(v*4)|0];
        ctx.fillRect(x-r*.5,y-r*.5,r,r*(.70+.27*bump));
        if(bright&&!reduced&&wave>.86){
          ctx.globalAlpha=alpha*.44;ctx.fillRect(x-r*1.18,y-.29,2.36*r,.58);ctx.fillRect(x-.29,y-r,.58,2*r);
        }
      }
      if(!reduced)filaments(ctx,M,l,mesh,glows);
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    }
    return {draw};
  }
  globalThis.ParticleStory={choreography,create,durations,flightRoute,edgePoint,seedPoint,seedLift,growGate};
})();
