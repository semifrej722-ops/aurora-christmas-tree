(() => {
  'use strict';
  const canvas=document.getElementById('lights'),ctx=canvas.getContext('2d',{alpha:true}),
    fx=document.getElementById('morph-fx'),brush=fx.getContext('2d',{alpha:true}),
    scene=document.getElementById('scene'),starButton=document.getElementById('star'),
    dialog=document.getElementById('card');
  const tau=2*Math.PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const touchZone=document.getElementById('touch-tree'), score=document.getElementById('score');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let state=6439;
  function rnd(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;}
  const points=[],heavens=[],flakes=[],ornaments=[],wisps=[],skirts=[],sparks=[];
  const layerColors=['#d2dde5','#ebeff3','#f7fbff','#ffffff','#b6c4d0','#fbfdff'];
  // Each bough has its own height, bearing and uneven reach. Snow settles in
  // layers on their top faces instead of filling a uniformly random cone.
  const tiers=Array.from({length:18},(_,i)=>({
    y:.048+i*.051+rnd()*.024, spin:rnd()*tau, rays:6+Math.floor(rnd()*5),
    rag:rnd()*tau,lift:.010+rnd()*.015
  }));
  for(const b of tiers){
    for(let k=0;k<b.rays;k++){
      const heading=b.spin+k*tau/b.rays+(rnd()-.5)*.47;
      const length=(1-b.y)*(.57+rnd()*.40);
      skirts.push({y:b.y,heading,r:length,p:rnd()*tau});
      for(let j=0;j<108+Math.ceil((1-b.y)*109);j++){
        const outward=Math.pow(rnd(),.84), broad=(rnd()+rnd()-1)*(.55-.32*outward);
        const a=heading+broad;
        const taper=(1-outward);
        const h=clamp(b.y+b.lift*(1-outward)-.025*outward+(rnd()+rnd()-1)*(.014+taper*.019),.008,.97);
        const r=length*(.13+.87*outward)*(1+.087*Math.sin(a*3+b.rag)+.040*Math.sin(a*11+b.rag));
        const gl=rnd();
        points.push({y:h,a,r,size:gl>.993?2.65:gl>.91?1.62:.49+rnd()*.76,
          bucket:Math.floor(rnd()*layerColors.length),phase:rnd()*tau,
          alpha:(.33+.53*rnd())*(.77+.23*outward)});
      }
      if(k%2===0)wisps.push({h:b.y-.008,turn:heading-.79,span:.6+rnd()*1.4,radius:length*.9,wave:rnd()*tau,a:.077+rnd()*.19});
    }
  }
  // Floating frost between the boughs softens the silhouette without obscuring it.
  for(let i=0;i<3900;i++){
    const y=Math.pow(rnd(),.93), angle=rnd()*tau, r=(1-y)*(.15+.80*Math.pow(rnd(),.74)), gl=rnd();
    points.push({y,a:angle,r,size:gl>.98?1.85:.29+rnd()*.65,
      bucket:Math.floor(rnd()*5),phase:rnd()*tau,alpha:.11+rnd()*.31});
  }
  points.sort((a,b)=>a.y-b.y);
  const snowGlow=document.createElement('canvas');snowGlow.width=64;snowGlow.height=64;
  const glCtx=snowGlow.getContext('2d');const soft=glCtx.createRadialGradient(32,32,0,32,32,32);
  soft.addColorStop(0,'rgba(236,246,255,.87)');soft.addColorStop(.25,'rgba(223,236,249,.52)');
  soft.addColorStop(.61,'rgba(182,203,223,.17)');soft.addColorStop(1,'rgba(191,211,228,0)');
  glCtx.fillStyle=soft;glCtx.fillRect(0,0,64,64);
  for(let i=0;i<540;i++)heavens.push({x:rnd(),y:rnd(),a:.07+rnd()*.50,s:rnd()>.974?1.9:.32+rnd()*.69,p:rnd()*tau});
  for(let i=0;i<118;i++)flakes.push({x:rnd(),y:rnd(),s:.45+rnd()*2,rate:.015+rnd()*.065,p:rnd()*tau});
  [[.19,.48,1],[.27,2.75,2],[.33,.45,1],[.37,2.02,4],[.42,3.50,0],[.46,5.83,3],[.49,1.80,1],[.51,3.64,2],[.56,.91,2],[.62,2.15,0],[.63,.18,1],[.68,2.83,1],[.75,.80,4],[.78,2.63,0],[.82,.45,2],[.85,2.05,4],[.90,.36,1],[.96,2.16,2]].forEach(([y,a,k],i)=>ornaments.push({y,a,k,sz:2+rnd()*2.4,p:i*.55}));
  for(let i=0;i<170;i++){
    const a=rnd()*tau, speed=.29+.72*Math.pow(rnd(),.65);
    sparks.push({a,speed,fall:.5+rnd(),phase:rnd(),white:rnd()>.25,head:rnd()>.19});
  }
  const BUILD=5.55, REVEAL=5.89, space=window.WinterSpace, flightMotion=window.FlightMotion;
  let focalMove=1, flightPointer=null, fxD=1;
  const air=document.getElementById('touch-flight'), instruction=document.getElementById('touch-instruction');
  let W,H,D,cx,baseY,treeH,R,depth,portrait,start,last=0,shown=false,manualPulse=-99,auroraCache=null,auroraSoft=null,auroraFrame=-99,introPainted=false;
  let spin=0,targetSpin=0,drag=null,offset=0,musicGlow=0,journey=null,forceFrame=false;

  function fit(){
    W=scene.clientWidth;H=scene.clientHeight;
    D=Math.min(devicePixelRatio||1,W/Math.max(1,H)<.9?1.6:1.7);
    portrait=W/H<.8;canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);
    fxD=Math.min(D,1.33);fx.width=Math.round(W*fxD);fx.height=Math.round(H*fxD);
    cx=W*((portrait?.505:.50)+offset);baseY=H*(portrait?.735:.827);
    treeH=H*(portrait?.56:.677);
    R=Math.min(W*(portrait?.355:.245),H*(portrait?.31:.34));
    depth=R*(portrait?.47:.39);auroraCache=null;auroraSoft=null;auroraFrame=-99;introPainted=false;
    updateTargets();
  }
  function updateTargets(){
    starButton.style.left=cx+'px';starButton.style.top=(baseY-treeH)+'px';
    touchZone.style.cssText='left:'+(cx-R*1.04)+'px;top:'+(baseY-treeH+27)+'px;width:'+(R*2.08)+'px;height:'+(treeH-31)+'px';
  }
  function loc(y,a,r){
    a+=spin;const z=Math.sin(a)*r;
    const zoom=focalMove/(1-z*.25);
    return [cx+Math.cos(a)*r*R*zoom,baseY+(-y*treeH+z*depth)*zoom,z];
  }
  const ease=v=>1-Math.pow(1-v,2);
  function ribbonPoint(t,offset=0){
    const radius=(1-t)*(.899+.058*Math.sin(t*35+.3)+.025*Math.sin(t*61+.7));
    return loc(t,(t*7.1+.01)*tau+offset,radius);
  }
  function glow(x,y,r,color,alpha){
    if(r<=0)return;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+color+','+alpha+')');g.addColorStop(.29,'rgba('+color+','+(alpha*.36)+')');g.addColorStop(1,'rgba('+color+',0)');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function star(x,y,s,alpha,trail,t){
    ctx.save();ctx.globalAlpha=clamp(alpha);
    const warm=!trail;
    glow(x,y,s*2.8,warm?'255,187,84':'197,217,241',warm?.43:.29);
    glow(x,y,s*.76,warm?'255,228,162':'237,248,255',.61);
    ctx.translate(x,y);
    for(let i=0;i<8;i++){
      const a=i*tau/8-.03, L=s*(i%2===0?1.17:.81)*(.96+.14*Math.sin(t*2+i));
      const g=ctx.createLinearGradient(0,0,Math.cos(a)*L,Math.sin(a)*L);
      g.addColorStop(0,warm?'rgba(255,230,169,.94)':'rgba(225,243,255,.88)');g.addColorStop(1,warm?'rgba(245,193,98,0)':'rgba(215,236,255,0)');
      ctx.strokeStyle=g;ctx.lineWidth=i%2===0?.9:.55;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*L,Math.sin(a)*L);ctx.stroke();
    }
    ctx.fillStyle=warm?'#ffdc91':'rgba(239,246,254,.48)';ctx.strokeStyle=warm?'#fff1bf':'#f2f7fb';ctx.lineWidth=.71;
    ctx.beginPath();
    for(let i=0;i<10;i++){
      const a=-Math.PI/2+i*Math.PI/5,r=i%2===0?s*.34:s*.128;
      if(i===0)ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);else ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    ctx.closePath();ctx.fill();ctx.stroke();
    ctx.rotate(.52);ctx.strokeStyle=warm?'rgba(255,248,219,.88)':'rgba(231,245,255,.62)';ctx.beginPath();
    for(let i=0;i<14;i++){const a=i*tau/14, r=s*(i%2?.133:.26);if(i)ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);else ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.stroke();ctx.restore();
  }
  function aurora(t){
    // Render the canopy of light into a small buffer. It moves above the snow
    // and stays chromatically separate from the silver-white tree.
    if(!auroraCache){auroraCache=document.createElement('canvas');auroraSoft=document.createElement('canvas');auroraCache.width=auroraSoft.width=640;auroraCache.height=auroraSoft.height=172;}
    const ca=auroraCache, a=ca.getContext('2d'), w=ca.width,h=ca.height;
    if(t-auroraFrame>.045||t<auroraFrame){
      auroraFrame=t;a.clearRect(0,0,w,h);a.globalCompositeOperation='lighter';
      for(let side=0;side<2;side++){
        for(let strand=0;strand<3;strand++){
          const thickness=12+strand*3, color=['48,173,147','67,105,244','163,71,193'][strand];
          for(let i=0;i<76;i++){
            const u=i/75;
            const x=w*(side===1?.55+.53*u:-.15+.61*u);
            const y=h*(.27+strand*.061+.13*Math.sin(u*5.6-1.15+t*.31+side)+.033*Math.sin(u*14.8+t*.37+strand*.48));
            const weight=Math.max(0,Math.sin(u*Math.PI))**.55*(.45+.46*Math.sin(t*.55+u*12.9+strand*1.23+side)**2);
            const g=a.createLinearGradient(0,y-thickness,0,y+thickness*1.55);
            g.addColorStop(0,'rgba('+color+',0)');
            g.addColorStop(.44,'rgba('+color+','+(.24*weight)+')');
            g.addColorStop(.52,'rgba('+color+','+(.30*weight)+')');
            g.addColorStop(1,'rgba('+color+',0)');
            a.fillStyle=g;a.fillRect(x-3,y-thickness,7,thickness*2.55);
          }
        }
      }
      const soft=auroraSoft.getContext('2d');soft.clearRect(0,0,w,h);soft.filter='blur(2.15px)';soft.drawImage(ca,0,0);
    }
    ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=scene.classList.contains('guiding')?.74:(portrait?.15:.19);
    ctx.drawImage(auroraSoft,portrait?-W*.13:0,-H*.025,portrait?W*1.26:W,H*.49);
    ctx.restore();
  }
  function comet(t,g){
    if(g>=.999)return;
    // A small spark arrives at the lake, then takes the same curve that grows the tree.
    const fly=clamp(t/.88);
    const point=(p)=>{
      if(p>=0)return ribbonPoint(p);
      const j=clamp(1+p*6), target=ribbonPoint(0);
      return [target[0]+(1-j)*R*.77, target[1]+(1-j)*treeH*.19+(1-j)*j*treeH*.14];
    };
    const head=t<.88?(-1+ease(fly))*.167:g;
    const [X,Y]=point(head);
    for(let i=36;i>0;i--){
      const f=i/36, z=head-.089*f, [x,y]=point(z),sub=.17+1.2*(1-f);
      let a=(1-f)**1.53;
      if(t<.88)a*=fly;
      ctx.fillStyle='rgba(241,251,255,'+(a*.86)+')';
      ctx.beginPath();ctx.arc(x,y,sub,0,tau);ctx.fill();
      if(i%4===0){
        const drift=Math.sin(i*8.13+t*1.5)*f*R*.105;
        ctx.fillStyle='rgba(239,248,255,'+a*.40+')';
        ctx.fillRect(x+drift,y+f*(10+15*Math.sin(i*5)**2),1.36,1.02);
      }
    }
    glow(X,Y,Math.max(22,R*.21),'218,239,255',.42);
    star(X,Y,Math.max(13,treeH*.042),t<.88?clamp(fly*1.8):1,true,t);
  }
  function flash(t,origin,manual=false){
    const k=t-origin;if(k<0||k>2.75)return;
    const top=baseY-treeH, q=clamp(k/1.35), pulse=Math.exp(-k*2.24);
    ctx.globalCompositeOperation='lighter';
    glow(cx,top,Math.max(18,R*.56)*(.72+q*.54),'237,246,255',pulse*.54);
    glow(cx,baseY,R*1.41,'143,188,232',pulse*.16);
    // A thin reflection pulse spreads across the lake after the star ignites.
    for(let i=0;i<3;i++){
      const d=k-i*.21;if(d<0||d>1.65)continue;
      const radius=R*(.22+1.61*ease(clamp(d/1.65))), A=(1-d/1.65)**1.8;
      ctx.lineWidth=Math.max(.56,1.48*A);
      ctx.strokeStyle='rgba(205,231,255,'+(.49*A)+')';
      ctx.beginPath();ctx.ellipse(cx,baseY+4,radius,radius*.15,.011,0,tau);ctx.stroke();
    }
    let i=0;
    for(const p of sparks){
      i++;if(portrait&&i%3===1)continue;
      const d=k-p.phase*.16;if(d<0)continue;
      const a=clamp(1-d/(1.3+p.fall*.65))**1.4;
      if(a<=0)continue;
      const dist=R*.96*p.speed*(1-Math.exp(-d*2.1)), y=(1-Math.exp(-d*2.22))*p.speed*treeH*.23;
      const upper=p.head||manual;
      const X=cx+Math.cos(p.a)*dist,Y=(upper?top:baseY-5)+Math.sin(p.a)*y+d*d*(9+15*p.fall);
      const L=14*a*p.speed, U=6*a*p.speed;
      ctx.strokeStyle=(p.white?'rgba(238,249,255,':'rgba(186,218,255,')+a*.80+')';
      ctx.lineWidth=.45+a*.92;
      ctx.beginPath();ctx.moveTo(X-Math.cos(p.a)*L,Y-Math.sin(p.a)*U-1);ctx.lineTo(X,Y);ctx.stroke();
      if(i%10===0){ctx.fillStyle='rgba(249,253,255,'+a*.90+')';ctx.fillRect(X-.66,Y-.66,1.32,1.32);}
    }
    ctx.globalCompositeOperation='source-over';
  }
  function livingTree(t){
    if(t<REVEAL+.20)return;
    const k=(t-REVEAL-.2)%6.8/6.8;
    // A soft shimmer races through the boughs periodically after the reveal.
    const pos=clamp(k*2.04-.1), strength=Math.sin(Math.PI*pos)**2;
    if(strength<.028)return;
    ctx.globalCompositeOperation='lighter';
    for(let j=0;j<26;j++){
      const d=j/26, u=clamp(pos-d*.082),p=ribbonPoint(u), step=(1-d)**1.6;
      const size=.46+step*1.37;
      ctx.fillStyle='rgba(249,253,255,'+(strength*step*.83)+')';
      ctx.fillRect(p[0]-size/2,p[1]-size/2,size,size);
      if(j===0)glow(p[0],p[1],14,'211,235,255',strength*.32);
    }
    ctx.globalCompositeOperation='source-over';
  }
  function atmosphere(t){
    ctx.globalCompositeOperation='source-over';
    ctx.fillStyle='#cbe6ff';
    for(const p of heavens){ctx.globalAlpha=p.a*(.70+.30*Math.sin(p.p+t*(p.s*.51)));const yy=p.y*H;ctx.fillRect(Math.round(p.x*W),Math.round(yy),p.s,p.s);}
    ctx.fillStyle='#e0f3ff';
    for(const p of flakes){
      const y=((p.y+t*p.rate)%1)*H, x=((p.x+.020*Math.sin(t*.31+p.p)+1)%1)*W;
      ctx.globalAlpha=(.12+.18*Math.sin(p.p+t*.55)**2)*(1-y/H*.60);
      if(p.s>1.6){ctx.beginPath();ctx.arc(x,y,p.s*.53,0,tau);ctx.fill();}
      else ctx.fillRect(x,y,p.s*.7,p.s*.7);
    }
    ctx.globalAlpha=1;
  }
  function tree(t,g,opacity=1){
    ctx.globalCompositeOperation='lighter';
    if(g>.015){
      ctx.save();ctx.translate(cx,baseY);ctx.scale(1,.26);
      glow(0,0,R*1.4,'51,128,208',.16*g*opacity);glow(0,0,R*.62,'98,164,230',.10*g*opacity);
      ctx.restore();
    }
    // Broad, white translucent bloom behind the fine snow grains.
    for(const sk of skirts){
      if(sk.y>g+.01)continue;
      const a=sk.heading+.052*Math.sin(t*.71+sk.p);
      const [x,y,z]=loc(sk.y,a,sk.r*.69);
      const width=(13+Math.min(W,H)*.035)*(1.14-sk.y*.77);
      const height=width*(.41+.18*Math.sin(sk.p)**2);
      ctx.globalAlpha=(.09+Math.max(0,z)*.10+Math.sin(sk.p+t*.82)**2*.026)*clamp((g-sk.y+.024)*16)*opacity;
      ctx.drawImage(snowGlow,x-width*.50,y-height*.58,width,height);
    }
    ctx.globalAlpha=1;
    const max=Math.max(1,Math.floor(Math.min(points.length,portrait?11600:21400)*(.32+.68*Math.sqrt(opacity))));
    const step=points.length/max;
    for(let i=0;i<max;i++){
      const p=points[(i*step)|0];if(p.y>g+.019)break;
      const tw=Math.sin(p.phase+t*1.68);
      const a=p.a+spin+.032*Math.sin(t*.54+p.y*3.4),r=p.r*(1+.032*tw);
      const z=Math.sin(a)*r;
      const zoom=focalMove/(1-z*.25);
      const X=cx+Math.cos(a)*r*R*zoom,Y=baseY+(-p.y*treeH+z*depth)*zoom;
      const brightness=p.alpha*(.71+.28*tw+.43*z)*clamp((g-p.y+.018)*21);
      ctx.globalAlpha=clamp(brightness,.006,.9)*opacity;
      ctx.fillStyle=layerColors[p.bucket];
      const n=p.size*(.65+Math.min(W,H)/1930)*zoom;
      ctx.fillRect(X,Y,n,n*.86);
      if(p.size>2&&tw>-.15){
        ctx.globalAlpha*=.52; const softSize=n*4.8;
        ctx.drawImage(snowGlow,X-softSize*.47,Y-softSize*.43,softSize,softSize);
        if(tw>.5){ctx.fillRect(X-1.5,Y+.7,4.6,.38);ctx.fillRect(X+.64,Y-1.2,.36,4.7);}
      }
    }
    ctx.globalAlpha=1;
    ctx.globalAlpha=opacity;
    // Broken little filaments and frosted branch levels keep the tree from looking hollow.
    for(const w of wisps){
      if(w.h>g-.024)continue;
      const hue=w.h<.35?'231,246,255':'211,228,246';
      let prior=null;
      for(let i=0;i<=22;i++){
        const a=w.turn+i/22*w.span+.094*Math.sin(t*.36+w.wave);
        const height=w.h+.010*Math.sin(a*2.8+w.wave)+.006*Math.sin(a*5.8+t*.48);
        const radius=w.radius*(1+.16*Math.sin(a*3+w.wave)+.05*Math.cos(a*15-t));
        const p=loc(height,a,radius);
        if(prior){
          const sh=Math.sin(i*Math.PI/23)**.95;
          ctx.strokeStyle='rgba('+hue+','+(w.a*sh*(.70+Math.max(0,p[2])*.43))+')';
          ctx.lineWidth=.51+.36*sh;ctx.beginPath();ctx.moveTo(prior[0],prior[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();
        }
        prior=p;
      }
    }
    // Ripples break up the reflection, letting the spiral sit on the ice rather than float.
    let reflected=null;
    for(let i=0;i<=Math.ceil(164*g);i++){
      const f=Math.min(g,i/164),v=ribbonPoint(f), y=baseY+(baseY-v[1])*.205, x=v[0]+Math.sin(y*.35+t*1.1)*3.2;
      if(reflected && f>.015 && y>=baseY && i%9>1){
        ctx.lineWidth=1.45-f*.67;ctx.strokeStyle='rgba(157,199,240,'+((1-f)**1.75*.18*g)+')';
        ctx.beginPath();ctx.moveTo(...reflected);ctx.lineTo(x,y);ctx.stroke();
      }
      reflected=[x,y];
    }
    // Fine filaments, then the single bright star path. Front-facing arcs catch more light.
    for(let m=0;m<3;m++){
      ctx.beginPath();
      for(let i=0;i<=Math.ceil(570*g);i++){
        const f=Math.min(g,i/570);
        const [X,Y]=ribbonPoint(f,(m-1)*.058);
        if(i===0)ctx.moveTo(X,Y);else ctx.lineTo(X,Y+(m-1)*Math.sin(f*51+1)*1.9);
      }
      ctx.lineWidth=m===1?8.6:2.3;
      ctx.strokeStyle=m===1?'rgba(219,230,247,.076)':'rgba(190,219,246,.055)';
      ctx.stroke();
    }
    let prev=null;
    for(let i=0;i<=Math.ceil(418*g);i++){
      const u=Math.min(g,i/418),p=ribbonPoint(u);
      if(prev){
        const front=clamp(.49+p[2]*.73+.087*Math.sin(u*80+t*.85),.07,.92);
        ctx.lineWidth=.69+front*1.67;
        const alpha=front*(g-u<.042&&g<.99?1:.76+musicGlow*.23);
        ctx.strokeStyle='rgba(241,248,255,'+alpha+')';
        ctx.beginPath();ctx.moveTo(prev[0],prev[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();
      }
      prev=p;
    }
    // White sparks define the ellipse around the base and flicker like a reflection.
    for(let j=0;j<3;j++){
      const ring=R*(1.20+j*.33);
      for(let i=0;i<270;i++){
        const a=i*tau/270, phi=a+.12*j+t*.027;
        const z=Math.sin(phi), x=cx+Math.cos(phi)*ring,y=baseY+1+z*ring*.145+j*3;
        const alpha=(.04+.16*(Math.sin(a*37+j*4)*.5+.5))*(.65+.34*Math.sin(a*17-t*2)**2)*g;
        ctx.globalAlpha=alpha*opacity;ctx.fillStyle=j===0?'#cfe0ed':'#a1bbd5';
        ctx.fillRect(x,y,.8+Math.sin(a*75)**2*1.35,.8);
      }
    }
    ctx.globalAlpha=1;
    // Tiny gold wire ornaments and dim colored glass balls, distributed like the reference.
    for(const o of ornaments){
      const v=1-o.y;
      if(g<v+.018)continue;
      const a=o.a+.065*Math.sin(t*.55+o.p),[x,y,z]=loc(v,a,(1-v)*.81);
      const size=o.sz*(.72+R/500);
      ctx.globalAlpha=clamp(.40+z*.43+Math.sin(t*1.25+o.p)*.14,.16,.80)*opacity;
      if(o.k===1){
        const s=size*1.1;ctx.strokeStyle='#bca980';ctx.lineWidth=.48;
        ctx.strokeRect(x-s,y-s,s*1.90,s*1.95);
        ctx.beginPath();ctx.moveTo(x,y+s);ctx.lineTo(x,y-s*1.54);ctx.moveTo(x-s,y);ctx.lineTo(x+s*.9,y);ctx.stroke();
      }else{
        const palette=['#edc485','#d6c2a4','#b85a63','#91c7e7','#9fbab5'];
        ctx.fillStyle=palette[o.k];ctx.beginPath();ctx.arc(x,y,size*.75,0,tau);ctx.fill();
        ctx.fillStyle='#e8f5ff';ctx.fillRect(x-size*.38,y-size*.42,.8,.8);
      }
    }
    ctx.globalAlpha=1;
    if(g>=.999){
      const y=baseY-treeH*focalMove, size=Math.max(24,treeH*.072)*(.94+.077*Math.sin(t*1.7)+musicGlow*.075);
      star(cx,y,size,.93*opacity,false,t);
      if(space&&opacity>.9){ctx.globalCompositeOperation='source-over';space.crystal(ctx,cx,y,size*.42,t);}
    }
    ctx.globalCompositeOperation='source-over';
  }
  function musicMotion(){
    const data=window.AuroraCue;
    let next=0;
    if(data&&score.readyState>=2&&!score.paused&&!score.muted){
      const i=(Math.floor(score.currentTime*data.fps)+data.levels.length)%data.levels.length;
      next=data.levels[i]/255;
    }
    musicGlow+=(next-musicGlow)*.23;
  }
  function stroke(points,color,width=1){
    ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function painted(d,y0,y1,colors,edge,width=.66){
    const g=ctx.createLinearGradient(0,y0,0,y1);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    const path=new Path2D(d);ctx.fillStyle=g;ctx.fill(path);
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke(path);}
  }
  function dot(x,y,rx,ry,color,rot=0){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot,0,tau);ctx.fill();
  }
  function ink(d,color,width){
    ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(new Path2D(d));
  }
  function deer(x,y,rate,step){
    ctx.save();ctx.translate(x,y+Math.cos(step)*1.9);ctx.scale(rate,rate);
    const leg=(x,y,a,len,back)=> {
      const knee=x+Math.sin(a)*len,drop=y+Math.cos(a)*len;
      const hoof=knee+Math.sin(a-1.24)*9,ground=drop+Math.cos(a-1.24)*9;
      ink(`M${x},${y} Q${x},${y+4} ${knee},${drop} L${hoof},${ground}`,back?'#502a29':'#b68c75',back?2.4:2.8);
      ink(`M${hoof-1},${ground-1} l2.4,1.6`,back?'#251d24':'#4e302e',2);
    };
    const a=Math.sin(step),b=Math.cos(step);
    leg(-10,2,-.52-b*.86,8,true);leg(9,2,.55+a*.78,8,true);
    painted('M-17,-4 Q-13,-10 -4,-7 Q1,-5 8,-8 Q12,-12 14,-21 L20,-22 Q22,-18 19,-14 L16,-4 Q15,4 8,6 Q1,7 -7,4 Q-17,7 -18,-1Z',-22,9,['#edc6a4','#b78265','#693c38'],'#f8cb99');
    painted('M-17,-3 Q-22,-4 -25,-10 Q-20,-11 -15,-6Z',-11,-3,['#f1d9c3','#8e614b']);
    painted('M13,-15 Q13,-10 9,-4 Q14,-2 17,-7 L20,-17Z',-18,-3,['#fff4da','#bc997e']);
    leg(-10,3,-.03+b*.9,9,false);leg(9,3,.4-a*.9,9,false);
    painted('M14,-21 Q14,-28 21,-27 Q23,-26 26,-22 L31,-19 Q32,-14 26,-14 L19,-17 Q15,-15 14,-21Z',-27,-14,['#efd3ac','#b48164','#7b5145'],'#e6b996');
    dot(22,-23,1.42,1.30,'#261f24');dot(22.4,-23.4,.43,.43,'#fff5db');
    dot(30,-18.1,2.1,1.5,'#412b30');
    painted('M16,-25 Q9,-24 7,-30 Q13,-31 18,-27Z',-31,-24,['#dfbf9c','#835344']);
    ink('M17,-26 Q12,-33 14,-41 M14,-34 Q8,-36 8,-42 M14,-38 Q17,-41 16,-46 M10,-38 L6,-39 M19,-27 Q20,-34 24,-41 M21,-34 Q26,-35 28,-40 M23,-39 L22,-45','#e9cba6',1.38);
    ink('M12,-11 Q16,-9 19,-10 M12,-8 Q15,-6 18,-8','#b42e44',1.8);
    dot(17,-8,1.9,1.8,'#efbc70');dot(17.2,-8.5,.58,.55,'#fff9df');
    ctx.restore();
  }
  function sleigh(x,y,k,dir,t,alpha){
    const bob=Math.sin(t*4.7)*3*k;
    ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y+bob);ctx.scale((dir<0?-1:1)*k,k);
    ctx.rotate(Math.sin(t*2.9)*.039);
    ctx.shadowColor='#e3a94b';ctx.shadowBlur=7;
    ink('M-94,16 Q-87,24 -69,24 L-26,24 Q-14,24 -10,18 Q-7,12 -13,12 M-84,9 L-76,22 M-31,11 L-31,22','#eeb86e',2.75);
    ctx.shadowBlur=0;
    ink('M-92,16 Q-85,22 -68,22 L-26,22 Q-15,22 -11,17','#fff1b7',.75);
    painted('M-90,-17 Q-83,-18 -78,-10 Q-76,-2 -62,0 Q-41,2 -25,-3 Q-17,-5 -15,-14 Q-13,-16 -12,-14 Q-11,-3 -19,6 Q-25,13 -40,15 L-65,14 Q-84,12 -88,1Z',-18,16,['#ed786d','#a92e44','#651b39','#360f29'],'#ffd188',1.7);
    ink('M-85,-11 Q-78,-3 -75,3 Q-62,11 -43,9 Q-22,9 -17,-4 M-71,5 q7,-6 12,0 q-4,5 -9,1 M-47,7 q5,-7 11,-2 q-3,5 -7,3','#e7ac69',.85);
    painted('M-79,-12 Q-85,-24 -77,-32 Q-71,-36 -61,-28 Q-55,-29 -54,-24 Q-61,-21 -57,-6Z',-34,-6,['#daa369','#955945','#51313a'],'#e7af72');
    painted('M-51,0 Q-61,-6 -58,-18 Q-56,-25 -49,-27 Q-40,-26 -37,-18 L-37,-4Z',-28,0,['#ee635d','#b72f43','#622037'],'#ef9c81');
    ink('M-54,-8 Q-46,-4 -38,-7','#fff2d8',2.8);
    painted('M-50,-35 Q-48,-42 -41,-39 Q-35,-37 -36,-32 L-32,-29 L-36,-27 Q-37,-23 -45,-25 Q-51,-28 -50,-35Z',-41,-24,['#ffe4bd','#ce9478']);
    painted('M-49,-31 Q-45,-31 -42,-28 Q-39,-32 -35,-30 Q-34,-23 -39,-20 Q-45,-16 -50,-24Z',-32,-18,['#fff8e5','#d9d6d5','#937f82']);
    dot(-39,-34,.9,.7,'#493131');
    painted('M-52,-36 Q-50,-45 -45,-47 Q-40,-48 -34,-43 L-30,-46 Q-29,-40 -36,-36Z',-47,-35,['#f27168','#b22d45','#681b37'],'#e99082');
    ink('M-52,-36 Q-44,-38 -36,-36','#fff4dc',3.4);dot(-29.6,-46.4,2.8,2.7,'#fef3dc');
    ink('M-46,-19 Q-39,-13 -28,-17','#b5434d',5.8);
    ink('M-31,-17 L-27,-17','#ffe7d3',3.8);dot(-24.5,-17.3,2.4,1.9,'#734540');
    ink('M-23,-18 Q-1,-5 24,-11 Q49,-16 81,-17','#d9a66e',.95);
    ink('M-23,-15 Q0,-2 24,-8 Q51,-13 83,-14','#ffd391',.68);
    deer(84,-19,.73,t*9.5+2.6);deer(43,-12,.81,t*9.5+1.45);deer(4,-7,.87,t*9.5);
    ctx.restore();
  }
  function journeyRing(alpha,ready,t){
    ctx.save();ctx.translate(W*.5,H*.5236);
    const rx=W*.158, ry=H*.1525;
    ctx.strokeStyle=ready?'rgba(255,221,161,'+alpha+')':'rgba(181,214,244,'+(alpha*.45)+')';
    ctx.lineWidth=ready?1.45:1;
    ctx.setLineDash([2.8,8]);ctx.lineDashOffset=-t*7;
    ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,tau);ctx.stroke();ctx.setLineDash([]);
    for(let q=0;q<4;q++){
      ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,q*tau/4-.09,q*tau/4+.09);ctx.lineWidth=1.75;ctx.stroke();
    }
    ctx.restore();
  }
  function flyModel(x,y,k,yaw,t,opacity,bank,transit){
    if(opacity<=.005)return;
    const size=44*k;
    const nose=x+Math.cos(yaw)*size*1.94;
    ctx.globalCompositeOperation='lighter';ctx.save();
    ctx.globalAlpha=opacity;
    glow(x,y+size*.10,size*.95,'136,163,224',.15*transit);
    glow(nose,y-size*.37,Math.max(3,size*.23),'255,184,90',.19+.14*transit);
    ctx.restore();
    ctx.globalCompositeOperation='source-over';
    if(space)space.rider(ctx,x,y,size,yaw,t,opacity,bank,transit);
    else sleigh(x,y,k,Math.cos(yaw)<0?-1:1,t,opacity);
  }
  function renderJourney(t){
    if(!journey)return false;
    const j=journey, k0=Math.max(.22,Math.min(W/285,H/480,1.78));
    if(j.mode==='trace'){
      const dt=Math.min(.08,Math.max(.008,t-(j.lastT??t-.026)));j.lastT=t;
      const m=flightMotion.advance(j.motion,{w:W,h:H,x:j.tx,y:j.ty,moved:j.trace>.012,trace:j.trace,dt});
      if(Number.isFinite(j.tx+j.ty)){j.history.push([j.tx,j.ty]);if(j.history.length>31)j.history.shift();}
      ctx.globalCompositeOperation='lighter';
      for(let i=1;i<j.history.length;i++){
        const a=(i/j.history.length)**2*.54;
        stroke([j.history[i-1],j.history[i]],'rgba(207,239,255,'+a+')',.72+a*2.8);
      }
      const pulse=.88+.11*Math.sin(t*3.4);
      glow(j.tx,j.ty,48,'142,204,255',.34*pulse);
      star(j.tx,j.ty,23+musicGlow*4,1,true,t);
      // Let the sleigh's warm wake sit behind the blue fingertip trail.
      for(let i=1;i<=36;i++){
        const f=i/36, sway=Math.sin(t*2.1+i*5.2);
        const sx=m.x-Math.cos(m.yaw)*W*(.026+f*.15),sy=m.y+f*22+sway*f*13;
        const a=m.appear*(1-f)**1.9*(.07+.42*Math.sin(t*4+i*2.82)**2);
        ctx.fillStyle='rgba(255,206,134,'+a+')';ctx.fillRect(sx,sy,1+(1-f)*1.3,1);
      }
      const ringAlpha=j.landing?.88:.48+Math.min(j.level??0,.4)*.30;
      journeyRing(ringAlpha,j.landing,t);
      flyModel(m.x,m.y,k0*m.s,m.yaw,t,m.appear,m.bank,Math.min(1,m.effort/.42));
      return true;
    }
    const lap=t-j.start, flight=j.landingMotion;
    if(lap<j.treeAt){
      const pose=flightMotion.atLand(flight,lap), wave=pose.release;
      ctx.globalCompositeOperation='lighter';
      if(wave<.11)journeyRing(Math.max(0,.52-lap*.31),true,t);
      const glowUp=Math.sin(Math.PI*clamp(wave));
      ctx.save();ctx.translate(flight.toX,flight.toY);ctx.scale(1,.28);
      glow(0,0,29+wave*102,'255,207,141',(.08+.43*glowUp)*clamp(lap/.42));
      if(wave>0){ctx.strokeStyle='rgba(232,222,183,'+((1-wave)*.61)+')';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,9+wave*103,9+wave*103,0,0,tau);ctx.stroke();}
      ctx.restore();
      flyModel(pose.x,pose.y,k0*pose.s,pose.yaw,t,pose.alpha,pose.bank,1);
      ctx.globalCompositeOperation='lighter';
      if(wave>0){
        for(let i=0;i<(j.loop?134:101);i++){
          const a=i*2.39996+wave*2.4, spread=(.5+wave*.72)*(5+(i%21)*3.4);
          const rx=pose.x+Math.cos(a)*spread,ry=pose.y+Math.sin(a)*spread*.38-wave*(20+(i%7)*11);
          const fade=Math.sin(Math.PI*clamp(wave*.86))*clamp((1-wave)*3.8);
          const tint=i%5===0?'255,205,126':'226,246,255';
          ctx.fillStyle='rgba('+tint+','+(fade*(.25+.40*Math.sin(i*3+lap*9)**2))+')';ctx.fillRect(rx,ry,1.25+(i%4)*.53,1.1);
        }
      }
      ctx.globalCompositeOperation='source-over';return true;
    }
    return false;
  }
  function winter(t,g,front=false){
    space?.world(ctx,{w:W,h:H,cx,base:baseY,r:R,orbit:spin,t,build:g,front,journey:!!journey,reduced});
  }

  const particleStory=window.ParticleStory, morphHUD=document.getElementById('morph-hud');
  const morphStatus=document.getElementById('morph-text'), morphOpen=document.getElementById('morph-open'),
        morphClose=document.getElementById('morph-close'), morphExit=document.getElementById('morph-exit');
  let morph=null, morphVisual=null, riderStage=null, riderStageLoading=false, dustVisible=false;
  function wipeFx(){
    if(!dustVisible||!brush)return;brush.setTransform(1,0,0,1,0,0);brush.clearRect(0,0,fx.width,fx.height);dustVisible=false;
  }
  const envelope=document.getElementById('star-letter'), riderOrbit=document.getElementById('rider-orbit');
  let riderAngle=0, targetRiderAngle=0, riderDrag=null;
  function prepareRider(){
    if(riderStageLoading)return;
    riderStageLoading=true;
    import('./rider-stage.mjs?v=stardust-3').then(async ({createRiderStage})=>{riderStage=await createRiderStage(scene);}).catch(()=>{scene.dataset.riderEngine='fallback';});
  }
  if (typeof requestIdleCallback==='function')requestIdleCallback(prepareRider,{timeout:1600});
  else setTimeout(prepareRider,350);
  function turnRider(amount){targetRiderAngle=clamp(targetRiderAngle+amount,-.76,.70);}
  riderOrbit.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    riderDrag={id:e.pointerId,x:e.clientX};riderOrbit.setPointerCapture(e.pointerId);
  });
  riderOrbit.addEventListener('pointermove',e=>{
    if(riderDrag?.id!==e.pointerId)return;
    turnRider((e.clientX-riderDrag.x)*.009);riderDrag.x=e.clientX;
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])riderOrbit.addEventListener(name,()=>{riderDrag=null;});
  riderOrbit.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turnRider(e.key==='ArrowLeft'?-.21:.21);}
  });
  envelope.onclick=()=>{document.getElementById('cardText').textContent='这颗星绕了一大圈，最后还是落在你这里。愿你这个冬天，有人记得，也有暖灯等你。';open();};

  const captions={tree:'张开手掌，让圣诞树散成星尘',scatter:'银白圣诞树，散成满天星尘',assemble:'星尘正在聚成圣诞老人和麋鹿',rider:'圣诞老人骑上麋鹿了 · 合拢手掌让它落地',land:'鹿蹄先踩稳雪地',seed:'星尘沿着鹿蹄落进雪里',grow:'星尘一层层盘上枝头'};
  const captionsTouch={tree:'点「散开」，把圣诞树化成星尘',rider:'左右拖动看骑鹿 · 点「成树」让它落地'};
  function setMorph(source){
    if(!particleStory||morph?.source===source)return;
    if(!morphVisual)morphVisual=particleStory.create();
    prepareRider();riderAngle=targetRiderAngle=0;envelope.hidden=true;
    journey=null;flightPointer=null;drag=null;
    morph={source,story:particleStory.choreography(),phase:null};
    scene.classList.remove('touch-flight','guiding','particle-transition');
    scene.classList.add('particle-mode','ready');
    morphHUD.hidden=false;morphHUD.dataset.source=source;
    morphOpen.hidden=morphClose.hidden=morphExit.hidden=source==='camera';
    shown=true;forceFrame=true;
  }
  function removeMorph(){
    if(!morph)return;
    morph=null;forceFrame=true;shown=true;riderStage?.hide();riderOrbit.hidden=true;envelope.hidden=true;
    if(start!==undefined)start=Math.min(start,performance.now()-(REVEAL+2)*1000);
    scene.classList.remove('particle-mode','particle-transition');
    delete scene.dataset.morphPhase;
    morphHUD.hidden=true;wipeFx();
  }
  function drawMorph(t,time){
    const M=morph.story.tick(t,reduced), phase=M.phase;
    if(phase!==morph.phase){
      morph.phase=phase;scene.dataset.morphPhase=phase;
      scene.classList.toggle('particle-transition',phase!=='tree');
      morphStatus.textContent=(morph.source==='touch'?captionsTouch[phase]:null)||captions[phase];
      riderOrbit.hidden=!(phase==='rider'&&riderStage&&scene.dataset.riderEngine==='mesh');
      envelope.hidden=!(phase==='tree'&&M.cycle>0);
      if(phase==='scatter')riderAngle=targetRiderAngle=0;
      morphOpen.disabled=phase!=='tree';
      morphClose.disabled=!['scatter','assemble','rider'].includes(phase);
    }
    focalMove=1;
    if(phase==='tree'){
      wipeFx();tree(time,1);
      if(!reduced)livingTree(t);
      riderStage?.hide();
      if(!envelope.hidden){const [x,y]=loc(.59,.15,.65);envelope.style.left=(x+R*.21)+'px';envelope.style.top=y+'px';}
      return;
    }
    if(phase==='scatter'){
      const p=M.progress,whole=1-clamp((p-.035)/.66);
      if(whole>.006)tree(time,1,whole**2.13);
    }else if(phase==='grow'&&M.progress>.18){
      const p=M.progress, level=clamp((p-.18)/.815);
      tree(time,level,.36+.64*clamp((p-.28)/.67));
    }
    if(phase==='rider'){riderAngle+=(targetRiderAngle-riderAngle)*(reduced?1:.19);}
    const layout={w:W,h:H,cx,base:baseY,top:baseY-treeH}, model=riderStage?.update(M,layout,t,reduced,riderAngle);
    if(phase==='rider')riderOrbit.hidden=!model;
    if(model&&(phase==='land'||phase==='seed')){
      const progress=M.progress, landed=phase==='seed'?1-progress*.78:clamp((progress-.26)/.47);
      const pool=Math.min(W*.45,H*.28);
      ctx.save();ctx.translate(cx,baseY+5);ctx.scale(1,.21);
      glow(0,0,pool,'104,152,193',landed*.33);
      glow(0,0,pool*.65,'211,170,126',landed*.21);ctx.restore();
      for(const [x,y] of model.feet){
        const f=clamp(1-(baseY-y)/(H*.19))*(phase==='seed'?1-M.progress:1);if(f<=0)continue;
        const footY=y+(baseY-model.ground);
        ctx.save();ctx.translate(x,footY+2);ctx.scale(1,.30);
        glow(0,0,Math.max(9,Math.min(W*.048,H*.036)),'3,8,19',.82*f);ctx.restore();
        if(model.contact&&phase==='land'&&progress>.68){
          ctx.save();ctx.globalAlpha=.17*f;
          ctx.fillStyle='#030711';ctx.beginPath();ctx.ellipse(x,footY+1.1,Math.max(6,W*.012),Math.max(1.6,W*.0036),0,0,Math.PI*2);ctx.fill();
          ctx.restore();
        }
        if(!reduced && phase==='land'&&progress>.68){
          const n=clamp((progress-.68)/.26);
          ctx.save();
          for(let j=0;j<10;j++){
            const theta=j*2.399, radius=6+38*n*(.25+(j%3)*.25);
            ctx.globalAlpha=(1-n)*(.12+(j%3)*.11);
            ctx.fillStyle=j%3===0?'#ffdcb0':'#d6edfc';
            ctx.fillRect(x+Math.cos(theta)*radius,footY-Math.sin(n*Math.PI)*(4+j%3*5)+Math.sin(theta)*radius*.18,1.4+j%3*.33,1.25);
          }
          ctx.restore();
        }
      }
    }
    wipeFx();
    const paint=brush??ctx;
    if(brush){brush.setTransform(fxD,0,0,fxD,0,0);dustVisible=true;}
    morphVisual.draw(paint,M,layout,(i,n)=>{
      const p=points[Math.floor(i*points.length/n)],l=loc(p.y,p.a,p.r);
      return [l[0],l[1],p.y];
    },time,reduced,model);
    const top=baseY-treeH, u=M.progress, smooth=k=>{k=clamp(k);return k*k*(3-2*k);};
    const size=Math.max(11,Math.min(W*.037,24)), sway=reduced?0:Math.sin(t*2.1)*3;
    let x=cx,y=top,alpha=1;
    if(phase==='scatter'){x+=W*.22*smooth(u);y+=H*.176*smooth(u)-H*.037*Math.sin(Math.PI*u);}
    if(phase==='assemble'){const a=smooth(u);x=(cx+W*.22)*(1-a)+(model?.guide[0]??cx+W*.13)*a;y=(top+H*.176)*(1-a)+(model?.guide[1]??H*.42)*a-H*.04*Math.sin(Math.PI*u);}
    if(phase==='rider'||phase==='land'){x=model?.guide[0]??cx+W*.14;y=model?.guide[1]??(phase==='land'?H*.42+(baseY-H*.53)*u:H*.42);}
    if(phase==='seed'){const a=smooth(u);x=(model?.guide[0]??cx+W*.14)*(1-a)+cx*a;y=(model?.guide[1]??baseY-H*.20)*(1-a)+(baseY-10)*a;}
    if(phase==='grow'){const a=smooth(u);x+=Math.sin(Math.PI*a)*R*.28;y=(baseY-10)*(1-a)+top*a;alpha=1-.82*smooth((u-.85)/.15);}
    star(x+sway,y,size,alpha,false,time);
  }
  morphOpen.onclick=()=>{if(morph?.source==='touch'){morph.story.request('open');forceFrame=true;}};
  morphClose.onclick=()=>{if(morph?.source==='touch'){morph.story.request('closed');forceFrame=true;}};
  morphExit.onclick=removeMorph;
  scene.addEventListener('aurora-particle-camera',()=>setMorph('camera'));
  scene.addEventListener('aurora-particle-pose',e=>{if(morph?.source==='camera'){morph.story.request(e.detail.pose);forceFrame=true;}});
  scene.addEventListener('aurora-particle-off',()=>{if(morph?.source==='camera')removeMorph();});
  function render(ts){
    requestAnimationFrame(render);
    if(document.hidden||!ctx||!W||ts-last<26)return;
    if(reduced&&shown&&!journey&&!morph&&!forceFrame)return;forceFrame=false;
    last=ts;
    if(!scene.classList.contains('entered')){
      if(reduced&&introPainted)return;
      introPainted=true;
      const drift=reduced?2.2:ts*.00039;
      ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);
      aurora(drift);atmosphere(drift);winter(drift,.10);winter(drift,0,true);return;
    }
    if(start===undefined)start=ts;
    const t=Math.max(0,(ts-start)*.001);
    spin=reduced?targetSpin:spin+(targetSpin-spin)*.11;musicMotion();
    ctx.setTransform(D,0,0,D,0,0);ctx.clearRect(0,0,W,H);
    const time=reduced?2.2:t;
    const g0=clamp((t-.88)/(BUILD-.88));
    focalMove=reduced?1:.87+.13*ease(clamp(t/5.38));
    aurora(time);atmosphere(time);winter(time,morph?.phase==='tree'?1:(morph||journey?.mode==='trace') ? .12 : (reduced?1:g0));
    if(morph){drawMorph(t,time);winter(time,morph.phase==='tree'?1:0,true);return;}
    if(renderJourney(t)){winter(time,0,true);return;}
    if(journey?.mode==='land'){
      const u=clamp((t-journey.start-journey.treeAt)/2.8);
      const g=reduced?1:u*.62+ease(u)*.38;
      focalMove=reduced?1:.89+.11*ease(u);
      tree(t,g);
      if(!reduced){ctx.globalCompositeOperation='lighter';comet(t,g);ctx.globalCompositeOperation='source-over';flash(t,journey.start+journey.treeAt+2.75);}
      winter(time,g,true);
      if(u>=1||reduced){journey=null;shown=true;scene.classList.remove('guiding');scene.classList.add('ready');forceFrame=true;}
      return;
    }
    const raw=clamp((t-.88)/(BUILD-.88));
    const progress=reduced?1:raw*.79+ease(raw)*.21;
    tree(reduced?2.2:t,progress);
    if(!reduced){ctx.globalCompositeOperation='lighter';comet(t,progress);ctx.globalCompositeOperation='source-over';flash(t,BUILD);flash(t,manualPulse,true);livingTree(t);}
    winter(time,progress,true);
    if(!shown&&(reduced||t>REVEAL)){shown=true;scene.classList.add('ready');}
  }
  function replay(){removeMorph();flightPointer=null;scene.classList.remove('touch-flight');start=undefined;last=0;shown=false;manualPulse=-99;targetSpin=spin=0;offset=0;journey=null;forceFrame=true;fit();scene.classList.remove('ready','guiding');}
  function open(){if(typeof dialog.showModal==='function'){if(!dialog.open)dialog.showModal();}else dialog.setAttribute('open','');}
  document.getElementById('replay').onclick=replay;
  document.getElementById('wish').onclick=open;
  const flare=document.getElementById('flare');
  function lightAgain(){
    if(!shown||reduced)return;
    const time=(performance.now()-start)*.001;
    if(time-manualPulse>.49)manualPulse=time;
  }
  flare.onclick=lightAgain;
  function turn(delta){
    targetSpin+=delta;forceFrame=true;
    scene.dataset.turn=String(Math.round(targetSpin*100));
  }
  touchZone.addEventListener('pointerdown',e=>{
    if(!shown||journey||(morph&&morph.phase!=='tree')||!e.isPrimary)return;
    drag={id:e.pointerId,last:e.clientX,start:e.clientX,travel:0};
    try{touchZone.setPointerCapture(e.pointerId);}catch{}
  });
  touchZone.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const shift=e.clientX-drag.last;
    drag.last=e.clientX;drag.travel=Math.max(drag.travel,Math.abs(e.clientX-drag.start));
    if(drag.travel>6)turn(shift*.0118);
  });
  touchZone.addEventListener('pointerup',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(drag.travel<=6)lightAgain();
    drag=null;
  });
  touchZone.addEventListener('pointercancel',()=>{drag=null;});
  touchZone.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-.40:.40);}
    else if(e.key===' '||e.key==='Enter'){e.preventDefault();lightAgain();}
  });
  function beginFlight(x,y,source){
    if(journey)return false;
    journey={source,mode:'trace',tx:x,ty:y,motion:flightMotion.create(W,H,x,y),history:[],trace:0,level:0};
    scene.classList.add('guiding');forceFrame=true;return true;
  }
  function landFlight(x,loop=false){
    if(journey?.mode!=='trace')return;
    const t=Math.max(0,(performance.now()-(start??performance.now()))*.001);
    targetSpin=spin=0;offset=clamp((x-.5)*.48,-.074,.074);fit();
    const landingMotion=flightMotion.landing(journey.motion,W,H,cx,baseY-4);
    journey={...journey,mode:'land',start:t,loop,landingMotion,treeAt:landingMotion.duration+.97};
    scene.classList.remove('touch-flight');flightPointer=null;forceFrame=true;
  }
  function stopTouch(){
    if(journey?.source!=='touch'||journey.mode!=='trace')return;
    journey=null;flightPointer=null;scene.classList.remove('touch-flight','guiding');forceFrame=true;
  }
  function beginTouch(){
    if(!beginFlight(W*.24,H*.35,'touch'))return;
    flightPointer=null;instruction.textContent='牵着星光，去接远处的雪橇';
    scene.classList.add('touch-flight');
  }
  function moveTouch(e){
    const r=scene.getBoundingClientRect(),x=clamp(e.clientX-r.left,0,W),y=clamp(e.clientY-r.top,0,H);
    const dist=Math.hypot((x-flightPointer.x)/W,(y-flightPointer.y)/H);
    if(dist>.004){journey.trace+=Math.min(.15,dist);flightPointer.x=x;flightPointer.y=y;}
    journey.tx=x;journey.ty=y;journey.level=Math.min(.92,journey.trace/.42);
    journey.landing=journey.trace>=.085&&Math.hypot((x-W*.5)/(W*.158),(y-H*.5236)/(H*.1525))<=1.04;
    const message=journey.landing?'松手，让雪橇降落':journey.trace>.085?'把星光拖进光圈，再松手':'牵着星光，去接远处的雪橇';
    if(instruction.textContent!==message)instruction.textContent=message;
  }
  scene.addEventListener('aurora-touch-start',()=>setMorph('touch'));
  scene.addEventListener('aurora-touch-off',stopTouch);
  scene.addEventListener('aurora-hand-touch-fallback',()=>setMorph('touch'));
  document.getElementById('touch-replay').onclick=()=>{removeMorph();beginTouch();};
  document.getElementById('touch-exit').onclick=stopTouch;
  air.addEventListener('pointerdown',e=>{
    if(journey?.source!=='touch'||!e.isPrimary||flightPointer||e.button!==0)return;
    const r=scene.getBoundingClientRect();
    flightPointer={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};
    try{air.setPointerCapture(e.pointerId);}catch{}
    moveTouch(e);
  });
  air.addEventListener('pointermove',e=>{if(flightPointer?.id===e.pointerId&&journey?.source==='touch')moveTouch(e);});
  air.addEventListener('pointerup',e=>{
    if(flightPointer?.id!==e.pointerId||journey?.source!=='touch')return;
    moveTouch(e);flightPointer=null;
    if(journey.landing)landFlight(journey.tx/W,journey.trace>.65);
  });
  air.addEventListener('pointercancel',()=>{flightPointer=null;});
  scene.addEventListener('aurora-hand-unlock',e=>{
    const x=W*(.105+.79*(e.detail?.x??.2)),y=H*(.52+.61*((e.detail?.y??.24)-.53));
    beginFlight(x,y,'camera');
  });
  scene.addEventListener('aurora-hand-move',e=>{
    if(journey?.mode!=='trace'||journey.source!=='camera')return;
    const {x,y,trace,level,landing}=e.detail;
    if(!Number.isFinite(x+y))return;
    journey.tx=W*(.105+.79*x);journey.ty=H*(.52+.61*(y-.53));
    journey.trace=Number.isFinite(trace)?trace:(journey.trace??0);journey.level=level;journey.landing=landing;
  });
  scene.addEventListener('aurora-hand-off',()=>{
    // A recognized landing closes the camera immediately, then emits done in the same event turn.
    queueMicrotask(()=>{if(journey?.mode==='trace'&&journey.source==='camera'){journey=null;scene.classList.remove('guiding');forceFrame=true;}});
  });
  scene.addEventListener('aurora-hand-done',e=>{
    if(journey?.source==='camera')landFlight(e.detail.x,e.detail.loop);
  });
  starButton.onclick=open;
  const a=new URLSearchParams(location.hash.slice(1)),person=(a.get('to')||'').trim().slice(0,24),msg=(a.get('wish')||'').trim().slice(0,100);
  if(person)document.getElementById('cardTitle').textContent=person+'，圣诞快乐';
  if(msg)document.getElementById('cardText').textContent=msg;
  addEventListener('resize',()=>{fit();if(reduced)shown=false;});
  fit();requestAnimationFrame(render);
})();
