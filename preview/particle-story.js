
(() => {
  'use strict';
  const PI=Math.PI, TAU=PI*2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const mix=(a,b,u)=>a+(b-a)*u;
  const ease=u=>{u=clamp(u);return u*u*(3-2*u);};
  const exp=u=>1-(1-clamp(u))**3;
  const durations={scatter:.86,assemble:1.02,land:1.32,seed:.77,grow:2.43};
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
  function create(){
    let s=11368933; const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
    const deer=shape(rand), table=['#e6f6ff','#91d5ff','#e6b187','#ffd9a1','#e3a965','#fff7e7','#ff6a64','#bd6973','#ffbf9c'];
    // Shuffle spatial order so branches and limbs form throughout the transition.
    for(let i=deer.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[deer[i],deer[j]]=[deer[j],deer[i]];}
    const n=2800, items=Array.from({length:n},(_,i)=>{
      const theta=rand()*TAU,r=.28+rand()*.35;
      return {d:deer[i%deer.length],ex:clamp(.5+Math.cos(theta)*r,.024,.976),ey:clamp(.51+Math.sin(theta)*r,.05,.92),theta,u:rand(),v:rand(),size:.64+rand()*1.05};
    });
    function draw(ctx,M,layout,treeAt,t,reduced=false,mesh=null){
      const {w,h,cx,base}=layout, {phase,progress:p,elapsed}=M;
      if(phase==='tree')return;
      const mobile=w/h<.82, scale=Math.min(w*.423,h*.32,320), count=mobile?2400:n;
      // The flight, landing and seed phases share endpoints rather than swapping images.
      const tilt=phase==='land'?.24*ease(p):phase==='seed'?.24:0;
      const riderX=phase==='land'?mix(cx+w*.019,cx,ease(p)):phase==='seed'?cx:cx+w*.019;
      const frameY=h*(mobile?.435:.467),dockY=base-scale*.695;
      const riderY=phase==='land'?mix(frameY,dockY,ease(p))-.064*h*Math.sin(p*PI):phase==='seed'?dockY:frameY;
      const idle=reduced?0:phase==='rider'?Math.min(1,elapsed*3):phase==='land'?1-ease(p):0;
      const yaw=-.14+(reduced?0:.16*Math.sin(t*.86)*idle),sn=Math.sin(yaw),cs=Math.cos(yaw);
      const ts=Math.sin(t*7.4), bob=reduced?0:idle*.022*h*ts;
      const shadow=phase==='land'?.24+.63*ease(p):phase==='seed'?.92:phase==='grow'?1-p*.6:.22;
      ctx.save();
      const g=ctx.createRadialGradient(cx,base,0,cx,base,scale*.46);
      g.addColorStop(0,'rgba(254,190,111,'+(.28*shadow)+')');g.addColorStop(1,'rgba(187,197,217,0)');
      ctx.translate(cx,base);ctx.scale(1,.2);ctx.translate(-cx,-base);ctx.fillStyle=g;
      ctx.fillRect(cx-scale*.48,base-scale*.47,scale*.96,scale*.94);ctx.restore();
      if((!mesh&&phase==='land')||phase==='seed'||phase==='grow'){
        const u=phase==='land'?Math.max(0,(p-.69)/.31)*.33:phase==='seed'?.33+.52*p:.85+.15*p;
        const a=(1-u)**1.6*(phase==='land'?Math.max(0,(p-.69)*6):.85);
        if(a>0){
          ctx.strokeStyle='rgba(255,205,145,'+a*.7+')';ctx.lineWidth=1.4;
          ctx.beginPath();ctx.ellipse(cx,base,scale*(.07+u*.64),scale*(.018+u*.13),0,0,TAU);ctx.stroke();
        }
      }
      ctx.globalCompositeOperation='lighter';
      for(let i=0;i<count;i++){
        const item=items[i], d=item.d, a=item.theta;
        if(mesh&&(phase==='rider'||phase==='land')&&i%31!==0)continue;
        const tree=(phase==='scatter'||phase==='grow')?treeAt(i,count):null;
        const reach=.042+.09*item.v;
        const dart=reduced?0:Math.sin(t*1.6+a)*.025;
        const X=(item.ex+dart*item.u)*w, Y=(item.ey+dart*item.v)*h;
        let dx=d.x,dy=d.y;
        if(d.leg){dx+=ts*d.leg*idle*clamp((-d.y-.24)*1.25)*.28;dy+=Math.abs(ts)*idle*.020;}
        const zz=dx*sn+d.z*cs, z=1/(1-zz*.28);
        const sx=dx*cs-d.z*sn;
        let px=riderX+scale*(sx+dy*tilt)*z,py=riderY-scale*dy*z+bob,alpha=.62+.27*item.u,c=d.c,sz=item.size*z;
        const modelPoint=mesh?.point(i);
        if(modelPoint){px=modelPoint[0];py=modelPoint[1];}
        const seedX=cx+Math.cos(a)*scale*reach,seedY=base-Math.sin(a)*scale*reach*.24-item.v*scale*.026;
        if(phase==='scatter'){
          const k=exp((p-item.v*.19)/.81);
          px=mix(tree[0],X,k);py=mix(tree[1],Y,k)-Math.sin(k*PI)*h*.085*(.4+item.u);
          c=i%13===0?5:i%4?0:1;alpha=.71-.18*k;
        }else if(phase==='assemble'){
          const k=ease((p-item.u*.26)/.74);
          px=mix(X,px,k)+Math.sin(a)*Math.sin(k*PI)*w*.075;py=mix(Y,py,k)-Math.cos(a)*Math.sin(k*PI)*h*.087;
          c=k>.48?d.c:i%4?0:1;alpha=mix(.53,alpha,k);
        }else if(phase==='seed'){
          // Start from the exact touchdown figure, then fall into a warm ember bed.
          const k=ease((p-item.v*.22)/.78);
          px=mix(px,seedX,k);py=mix(py,seedY,k)-Math.sin(k*PI)*scale*(.09+.24*item.u);
          c=k<.45?d.c:(i%4?5:4);sz=mix(sz,1.22,k);
        }else if(phase==='grow'){
          const height=tree[2], gate=height*.63+item.v*.12;
          const k=ease((p-gate)/Math.max(.19,.95-gate));
          px=mix(seedX,tree[0],k);py=mix(seedY,tree[1],k)-Math.sin(k*PI)*scale*.17*item.u;
          px+=Math.cos(a+k*TAU)*Math.sin(k*PI)*scale*.24;
          c=k>.5?i%4?0:1:5;sz=mix(1.0,sz,k);alpha=.81;
          alpha*=1-ease((p-.77)/.23);
        }else if(phase==='rider'||phase==='land'){
          alpha*=.8+.20*Math.sin(t*3.9+a)**2;
        }
        const portraiture=phase==='rider'||phase==='land'||(phase==='assemble'&&p>.85)||(phase==='seed'&&p<.2);
        if(portraiture){sz*=mobile?1.25:1.47;alpha*=1.33;}
        if(mesh && (phase==='rider'||phase==='land'))alpha*=i%31===0?.46:0;
        if(mesh && phase==='assemble')alpha*=1-.88*mesh.alpha;
        if(mesh && phase==='seed')alpha*=1-.88*mesh.alpha;
        if(mesh&&alpha<.006)continue;
        ctx.globalAlpha=clamp(alpha);
        ctx.fillStyle=modelPoint && ((phase==='assemble'&&p>.64) || (phase==='seed'&&p<.36))?modelPoint[2]:table[c];
        if(portraiture&&i%5===0){ctx.globalAlpha*=.24;ctx.fillRect(px-sz,py-sz,sz*2,sz*2);ctx.globalAlpha=clamp(alpha);}
        ctx.fillRect(px-sz*.5,py-sz*.5,sz,sz);
        if(i%29===0){
          ctx.globalAlpha*=.3;
          ctx.fillRect(px-sz*2,py-sz*.26,sz*4,sz*.52);
          ctx.fillRect(px-sz*.26,py-sz*2,sz*.52,sz*4);
        }
      }
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    }
    return {draw};
  }
  globalThis.ParticleStory={choreography,create,durations};
})();
