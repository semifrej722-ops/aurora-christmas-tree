(() => {
  'use strict';
  const {sin,cos,PI,hypot}=Math, TAU=2*PI;
  const mix=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  let seed=9231;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const snow=Array.from({length:95},()=>[rand(),rand(),rand(),rand()]);
  const ridges=Array.from({length:3},(_,l)=>Array.from({length:33},(_,i)=>{
    const x=-1.1+i*.069, profile=Math.exp(-((x+.73)**2)*13)+.8*Math.exp(-((x-.77)**2)*12);
    return [x,profile*(.55+rand()*.45)+rand()*.09,l];
  }));
  const pines=Array.from({length:43},(_,i)=>{
    const sign=i%2?1:-1, d=rand();
    return [sign*(.26+rand()*.42),.26+d*.71,.038+rand()*.077,.66+rand()*.54];
  }).sort((a,b)=>a[1]-b[1]);
  const landStreaks=Array.from({length:82},()=>[rand(),rand(),rand(),rand()]);
  function poly(ctx,p,c){
    ctx.beginPath();ctx.moveTo(...p[0]);for(let i=1;i<p.length;i++)ctx.lineTo(...p[i]);
    ctx.closePath();ctx.fillStyle=c;ctx.fill();
  }
  function oval(ctx,x,y,w,h,c){
    ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,w),Math.max(.1,h),0,0,TAU);ctx.fillStyle=c;ctx.fill();
  }
  function world(ctx,{w,h,cx,base,r,orbit,t,build=1,front=false,journey=false,reduced=false}){
    const swing=sin(orbit)*.65+sin(t*.23)*.28;
    const horizon=h*(journey?.575:.583);
    ctx.save();
    if(front){
      for(let i=0;i<snow.length;i++){
        const [sx,sy,z,q]=snow[i];
        if(z<.40)continue;
        const f=(z-.4)/.60, y=((sy+t*(.018+f*.042))%1.06)*h;
        const x=(((sx+.060+cos(t*.54+q*12)*.033 -f*.029*swing)%1.10)+1.10)%1.10*w-w*.05;
        const size=(.8+f*f*3.2)*Math.min(1.15,w/410+.15);
        ctx.globalAlpha=(.17+.26*f)*(.52+.46*q);
        if(f>.80&&!reduced){ctx.fillStyle='#d3e4f4';oval(ctx,x,y,size*.50,size*.48,'#c6d8eb');ctx.globalAlpha*=.27;oval(ctx,x,y,size*1.35,size*1.28,'#d7f2ff');}
        else {ctx.fillStyle='#d9efff';ctx.fillRect(x,y,size,size*.86);}
      }
      ctx.restore();return;
    }
    const fog=ctx.createLinearGradient(0,horizon-h*.16,0,horizon+h*.16);
    fog.addColorStop(0,'#28436a00');fog.addColorStop(.58,'#536d8b29');fog.addColorStop(1,'#0a142700');
    ctx.fillStyle=fog;ctx.fillRect(0,horizon-h*.16,w,h*.32);
    ridges.forEach((row,l)=>{
      const k=l/2,y=horizon+(l-1)*h*.035, col=['#192339b9','#111c2fe6','#0b1322f2'][l];
      const top=row.map(([x,v])=>[w*(.5+x*.59-.018*k*swing),y-v*h*(.096+k*.019)]);
      poly(ctx,[[0,h],...top,[w,h]],col);
      for(let j=1;j<top.length-2;j++){
        const a=top[j],b=top[j+1];if(a[1]>y-h*.027||a[1]>b[1]||j%3===l)continue;
        poly(ctx,[a,b,[b[0]+w*.034,y+h*.034],[a[0]+(b[0]-a[0])*.65,a[1]+h*.023]],['#7188aa27','#6d86a72c','#374f6a55'][l]);
      }
    });
    const ice=ctx.createLinearGradient(0,horizon,0,h);
    ice.addColorStop(0,'#152134');ice.addColorStop(.39,'#080e1a');ice.addColorStop(1,'#020610');
    ctx.fillStyle=ice;ctx.fillRect(0,horizon+1,w,h);
    // Ground marks are projected using inverse distance, so near trails separate as the view moves.
    for(const [a,d,k,v] of landStreaks){
      const s=.08+.92*d*d,y=horizon+s*(h-horizon), x=w*(.5+(a-.5)*(.40+s*.85)-s*.038*swing);
      ctx.fillStyle=v>.48?'rgba(120,167,199,'+(.035+k*.11)+')':'rgba(0,3,11,'+(.15+k*.33)+')';
      ctx.fillRect(x,y,2+(k*k*34+9)*s,.38+s*.96);
    }
    const moon=ctx.createRadialGradient(cx,base,0,cx,base,Math.max(r*1.28,1));
    moon.addColorStop(0,'rgba(129,180,241,'+(.19*build)+')');moon.addColorStop(.58,'rgba(99,139,205,'+(.069*build)+')');moon.addColorStop(1,'#84b6f900');
    ctx.save();ctx.translate(cx,base);ctx.scale(1,.30);ctx.translate(-cx,-base);
    ctx.fillStyle=moon;ctx.fillRect(cx-r*1.4,base-r*1.4,r*2.8,r*2.8);ctx.restore();
    for(const [sx,d,sz,rag] of pines){
      if(journey&&d>.92)continue;
      const z=(d-.26)/.71, x=w*(.5+sx*(.93+z*.45)-swing*(.008+z*.044));
      const y=horizon+h*(.01+z*z*.31), tall=h*sz*(.48+z*.70), half=tall*(.22+z*.06);
      for(let i=4;i>=0;i--){
        const fl=1-i*.138, py=y-tall*fl, b=half*(1-i*.112);
        const ty=py-tall*.13, ly=py+tall*.18; const rx=x+b*.11*(i%2?-1:1);
        poly(ctx,[[rx,ty],[x+b,ly],[x+b*.20,ly-tall*.034],[x-b*.86,ly+tall*.025]],z>.64?'#07101d':'#121d2d');
        poly(ctx,[[rx,ty],[x+b,ly],[x+b*.06,ly-tall*.079]],z>.64?'#263c505e':'#455a744c');
      }
    }
    ctx.restore();
  }

  // Original low-poly meshes. Each vertex is stored in XYZ, rotated and perspective-projected.
  // Depth sorted faces and directional lighting keep the geometry legible on a mobile canvas.
  const colors={wood:[106,33,46],gold:[236,179,99],cream:[236,227,218],red:[211,60,66],
    fur:[149,103,78],hide:[100,63,54],black:[49,30,38],snow:[240,241,241],skin:[222,163,122],
    lantern:[255,215,139],dark:[62,34,45],pack:[151,107,71],green:[54,113,102],midnight:[83,94,144]};
  const ellipsoid=(rows,c,s,col,rings=6,steps=9)=> {
    const pt=(i,j)=>{
      const a=i*PI/rings,b=j*TAU/steps;
      return [c[0]+s[0]*sin(a)*cos(b),c[1]+s[1]*cos(a),c[2]+s[2]*sin(a)*sin(b)];
    };
    for(let i=0;i<rings;i++)for(let j=0;j<steps;j++){
      const a=pt(i,j),b=pt(i,j+1),d=pt(i+1,j),e=pt(i+1,j+1);
      rows.push([i===0?[a,d,e]:i===rings-1?[a,b,d]:[a,b,e,d],col]);
    }
  };
  function branch(rows,a,b,r,r2,col,count=6){
    const dy=b[1]-a[1], dx=b[0]-a[0], dz=b[2]-a[2], len=hypot(dx,dy,dz)||1;
    const ux=dx/len,uy=dy/len,uz=dz/len;
    const d=hypot(uy,ux), e=d?[-uy/d,ux/d,0]:[1,0,0];
    const f=[uy*e[2]-uz*e[1],uz*e[0]-ux*e[2],ux*e[1]-uy*e[0]];
    const ring=(v,rad,i)=>v.map((q,j)=>q+rad*(e[j]*cos(TAU*i/count)+f[j]*sin(TAU*i/count)));
    for(let i=0;i<count;i++)rows.push([[ring(a,r,i),ring(a,r,i+1),ring(b,r2,i+1),ring(b,r2,i)],col]);
  }
  function box(rows,c,s,col){
    const pts=Array.from({length:8},(_,i)=>c.map((v,j)=>v+s[j]*(i&(1<<j)?1:-1)));
    for(const ids of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])rows.push([ids.map(i=>pts[i]),col]);
  }
  let deck=[], deer=[], crystal=[];
  for(const z of [-.23,.23]){
    for(const [a,b] of [[[-1.31,-.34,z],[-.34,-.34,z]],[[-.34,-.34,z],[-.13,-.26,z]],[[-.13,-.26,z],[-.08,-.15,z]],
      [[-1.19,-.32,z],[-1.13,-.13,z]],[[-.44,-.33,z],[-.44,-.14,z]]])branch(deck,a,b,.023,.022,'gold');
    const shape=[[-1.40,.20],[-1.26,.12],[-1.12,-.025],[-.57,-.05],[-.38,0],[-.16,.17],[-.23,-.125],[-.43,-.235],[-1.12,-.232],[-1.29,-.16]];
    const side=shape.map(([x,y])=>[x,y,z]);deck.push([side,'red']);
    for(let i=0;i<shape.length;i++){
      const [x,y]=shape[i],[a,b]=shape[(i+1)%shape.length];
      branch(deck,[x,y,z],[a,b,z],.017,.017,'gold',5);
    }
    for(let i=0;i<3;i++)ellipsoid(deck,[-1.04+i*.20,-.10,z*1.016],[.027,.02,.012],'gold',4,6);
    branch(deck,[-.27,.02,z],[-.27,.122,z],.021,.020,'dark',6);
    ellipsoid(deck,[-.27,.140,z],[.033,.044,.031],'lantern',4,8);
    box(deck,[-.27,.179,z],[.037,.011,.036],'gold');
  }
  box(deck,[-.83,-.116,0],[.46,.044,.22],'wood');
  box(deck,[-1.17,-.018,0],[.135,.14,.19],'wood');
  ellipsoid(deck,[-1.17,.26,-.045],[.195,.217,.193],'pack',6,10);
  for(const [x,y,z,k,c] of [[-1.25,.31,.13,.086,'green'],[-1.13,.41,-.02,.07,'midnight']]){
    box(deck,[x,y,z],[k,k,k],c);box(deck,[x,y+k*.97,z],[k*.16,.009,k],'gold');box(deck,[x,y+k*.98,z],[k,.009,k*.16],'gold');
  }
  ellipsoid(deck,[-.80,.26,0],[.213,.229,.192],'red');
  branch(deck,[-.80,.18,0],[-.80,.226,0],.166,.179,'dark',12);
  box(deck,[-.615,.20,0],[.016,.040,.062],'gold');
  ellipsoid(deck,[-.74,.53,0],[.122,.132,.115],'skin');
  ellipsoid(deck,[-.710,.456,.002],[.108,.136,.114],'cream');
  ellipsoid(deck,[-.626,.534,0],[.034,.034,.040],'skin',5,7);
  ellipsoid(deck,[-.621,.495,0],[.035,.024,.081],'snow',5,7);
  branch(deck,[-.754,.597,0],[-.754,.633,0],.117,.115,'snow',10);
  branch(deck,[-.76,.630,0],[-.88,.752,-.045],.117,.026,'red',9);
  ellipsoid(deck,[-.89,.752,-.049],[.045,.043,.045],'snow',5,7);
  for(const z of [-.11,.11]){
    branch(deck,[-.73,.36,z],[-.55,.285,z*1.40],.066,.049,'red');
    branch(deck,[-.56,.285,z*1.38],[-.53,.284,z*1.45],.049,.048,'cream');
    ellipsoid(deck,[-.517,.284,z*1.48],[.036,.041,.032],'dark',4,7);
    ellipsoid(deck,[-.675,.564,z*.58],[.011,.014,.013],'dark',4,6);
  }
  ellipsoid(deer,[0,.06,0],[.235,.123,.097],'fur');
  ellipsoid(deer,[.115,.088,0],[.125,.133,.097],'hide');
  branch(deer,[.124,.114,0],[.25,.30,0],.103,.064,'fur',8);
  ellipsoid(deer,[.249,.302,0],[.114,.071,.070],'fur',6,8);
  ellipsoid(deer,[.328,.278,0],[.079,.045,.051],'pack',5,8);
  ellipsoid(deer,[.394,.278,0],[.025,.025,.033],'dark',4,8);
  branch(deer,[-.198,.103,0],[-.339,.192,0],.052,.012,'cream',6);
  for(const z of [-1,1]){
    branch(deer,[.238,.326,z*.039],[.160,.363,z*.115],.040,.014,'hide');
    ellipsoid(deer,[.279,.323,z*.055],[.014,.014,.010],'dark',4,6);
    const A=[.23,.346,z*.042],B=[.17,.465,z*.10],C=[.188,.553,z*.157];
    branch(deer,A,B,.018,.013,'cream',5);branch(deer,B,C,.013,.005,'cream',5);
    branch(deer,B,[.092,.508,z*.151],.012,.004,'cream',5);
    branch(deer,mixPoint(B,C,.55),[.238,.552,z*.20],.009,.004,'cream',5);
  }
  branch(deer,[.187,.196,0],[.208,.226,0],.079,.073,'red',8);
  ellipsoid(deer,[.22,.196,.062],[.032,.031,.027],'gold',5,7);
  function mixPoint(a,b,t){return a.map((x,i)=>mix(x,b[i],t));}
  const starTip=(i,z)=> {
    const a=i*PI/5+PI/2, d=i%2?.47:1;
    return [d*cos(a),d*sin(a),z];
  };
  for(let i=0;i<10;i++){
    const a=starTip(i,0),b=starTip(i+1,0);
    crystal.push([[a,b,[0,0,.27]],i%2?'gold':'cream'],[[b,a,[0,0,-.27]],i%2?'gold':'cream']);
  }
  function mesh(ctx,rows,x,y,scale,yaw,tilt,alpha,pitch=.12,transit=1){
    const a=cos(yaw),b=sin(yaw),c=cos(pitch),s=sin(pitch), ct=cos(tilt),st=sin(tilt);
    const faces=[];
    for (const [vs,col] of rows){
      const p=vs.map(([vx,vy,vz])=>{
        const dx=vx*a-vz*b, zz=vx*b+vz*a, dy=vy*c-zz*s, d=vy*s+zz*c;
        const k=scale/(1-d*.14);
        return [x+(dx*ct+dy*st)*k,y+(-dy*ct+dx*st)*k,d,dx,dy];
      });
      const u=p[1],v=p[0],w=p[2],nx=(u[4]-v[4])*(w[2]-v[2])-(u[2]-v[2])*(w[4]-v[4]),
        ny=(u[2]-v[2])*(w[3]-v[3])-(u[3]-v[3])*(w[2]-v[2]),nz=(u[3]-v[3])*(w[4]-v[4])-(u[4]-v[4])*(w[3]-v[3]);
      const f=.51+.47*Math.abs((nx*.28+ny*.83+nz*.49)/(hypot(nx,ny,nz)||1));
      const rgb=colors[col];
      faces.push([p.reduce((acc,q)=>acc+q[2],0)/p.length,p,'rgb('+rgb.map((e,i)=>Math.min(255,Math.round(e*f*(.76+.24*transit)+(i===2?50:21)*(1-f))) ).join(',')+')']);
    }
    faces.sort((a,b)=>a[0]-b[0]);
    ctx.save();ctx.globalAlpha=alpha;
    for(const [,p,col] of faces)poly(ctx,p.map(([x,y])=>[x,y]),col);
    ctx.restore();
  }
  function rider(ctx,x,y,k,yaw,t,alpha,tilt=0,transit=1){
    const rows=deck.slice();const bob=sin(t*3.1)*.045;
    for(const [i,dx,dz] of [[0,.37,-.09],[1,1.04,.055],[2,1.72,-.065]]){
      const f=1-i*.055, p=t*9+i*1.7, yOff=.08+i*.071+sin(p)*.029+bob;
      for(const [rs,c] of deer)rows.push([rs.map(([x,y,z])=>[dx+x*f,yOff+y*f,dz+z*f]),c]);
      for(const n of [-1,1])for(const sign of [-1,1]){
        const hip=[dx+sign*.131*f,yOff+.022,dz+n*.071*f], m=sin(p+sign*1.15+n*1.6);
        const knee=[hip[0]+m*.085,hip[1]-.104,hip[2]+n*.009], hoof=[knee[0]+(m-.39)*.10,knee[1]-.095+Math.abs(m)*.023,knee[2]];
        branch(rows,hip,knee,.023,.014,n>0?'fur':'hide',5);branch(rows,knee,hoof,.014,.009,'hide',5);
        branch(rows,hoof,[hoof[0]+.028,hoof[1]-.010,hoof[2]],.016,.014,'dark',5);
      }
      for(const sign of [-1,1]){
        const end=[dx+.19,yOff+.20,dz+sign*.058];
        branch(rows,[-.51,.28,sign*.14],mixPoint([-.51,.14,sign*.14],end,.46),.010,.009,'gold',4);
        branch(rows,mixPoint([-.51,.14,sign*.14],end,.46),end,.009,.008,'gold',4);
      }
    }
    mesh(ctx,rows,x,y,k,yaw,tilt,alpha,.16,transit);
  }
  const crystalDraw=(ctx,x,y,k,t)=>mesh(ctx,crystal,x,y,k,sin(t*.58)*.61+.25, .10*sin(t*.3),1,-.07);
  window.WinterSpace={world,rider,crystal:crystalDraw};
})();
