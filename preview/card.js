(() => {
  'use strict';
  const $=id=>document.getElementById(id), scene=$('scene');
  const lines=$('code-lines'), reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const code=[
    ['keyword','const ','call','sky','plain',' = aurora.open();'],
    ['comment','// Snow remembers the light'],
    ['keyword','let ','call','star','plain',' = light.seed(', 'literal','0x1225','plain',');'],
    ['plain','snow.spawn(', 'literal','"silver"','plain',');'],
    ['plain','wind.flow(', 'literal','0.24','plain',');'],
    ['keyword','for','plain',' (let turn of spiral) {'],
    ['plain','  star.follow(turn);'],
    ['plain','  snow.gather(turn.height);'],
    ['plain','  trail.write(', 'literal','"white"','plain',');'],
    ['plain','}'],
    ['plain','boughs.freeze(', 'literal','18','plain',');'],
    ['plain','lake.reflect(', 'literal','star','plain',');'],
    ['plain','star.ignite();'],
    ['comment','// The tree is ready'],
    ['plain','tree.glow(', 'literal','"silver"','plain',');'],
    ['plain','light.ripple(', 'literal','"lake"','plain',');'],
    ['plain','snow.drift(', 'literal','"north"','plain',');'],
    ['plain','aurora.breathe();'],
    ['plain','wish.keep(', 'literal','"warm"','plain',');'],
    ['plain','christmas.shine();'],
  ];
  let serial=0, index=0, tickId=null, timerStart=performance.now(), activeRow=null, letterCount=0, rowStart=0;
  function paintTokens(record,length){
    const f=document.createDocumentFragment();
    for(let i=0;i<record.length&&length>0;i+=2){
      const s=document.createElement('span');s.className=record[i];s.textContent=record[i+1].slice(0,length);f.append(s);length-=record[i+1].length;
    }
    activeRow.replaceChildren(f);
  }
  function nextRow(record,t){
    const row=document.createElement('div'), n=document.createElement('span'), body=document.createElement('span');
    row.className='code-row';n.className='code-no';body.className='code-text';
    n.textContent=String(++serial).padStart(2,'0');
    row.append(n,body);lines.append(row);if(lines.children.length>22)lines.firstElementChild.remove();
    activeRow=body;letterCount=-1;rowStart=t;
  }
  function lineAt(j){return j<code.length?code[j]:code[14+(j-14)%6];}
  function frame(t){
    const step=index<14?.42:1.15;
    if(!activeRow||t-rowStart>=step*1000){
      if(activeRow){paintTokens(lineAt(index),999);index++;}
      nextRow(lineAt(index),t);
    }
    const record=lineAt(index), count=Math.min(999,Math.floor((t-rowStart)/(index<14?11:29))+1);
    if(count!==letterCount){paintTokens(record,count);letterCount=count;}
  }
  function resetCode(){
    lines.replaceChildren();serial=0;index=0;activeRow=null;timerStart=performance.now();
    if(tickId!==null)clearInterval(tickId);
    if(reduce){for(const record of code.slice(9,16)){nextRow(record,timerStart);paintTokens(record,999);}return;}
    frame(timerStart);tickId=setInterval(()=>{if(!document.hidden)frame(performance.now());},45);
  }
  $('replay').addEventListener('click',resetCode);
  $('flare').addEventListener('click',()=>{if(!reduce&&activeRow){paintTokens(lineAt(index),999);index=15;nextRow(lineAt(index),performance.now());}});

  const sound=$('score'), mb=$('music'), audioNote=$('audio-note');
  sound.volume=.60;
  let errTimer=null;
  function syncSound(){
    const running=!sound.paused;
    mb.textContent=running?'关音乐':'开音乐';mb.setAttribute('aria-pressed',String(running));
  }
  async function begin(show=false){
    try{await sound.play();audioNote.hidden=true;}
    catch{if(show){audioNote.textContent='音乐暂时没能播放，可以再点一次。';audioNote.hidden=false;clearTimeout(errTimer);errTimer=setTimeout(()=>audioNote.hidden=true,3500);}}
    syncSound();
  }
  sound.addEventListener('play',syncSound);sound.addEventListener('pause',syncSound);
  mb.addEventListener('click',()=>{
    if(sound.paused)void begin(true);else sound.pause();
  });
  // Start playback inside the button's own click event, while browser
  // user activation is available. No separate tap on the audio control.
  function enter(camera=false){
    if(scene.classList.contains('entered'))return;
    sound.currentTime=0;
    void begin(true);
    scene.classList.add('entered');
    resetCode();
    if(camera)$('camera-toggle').click();
    else $('replay').focus({preventScroll:true});
  }
  $('enter-show').addEventListener('click',()=>enter());
  $('enter-touch').addEventListener('click',()=>{enter();scene.dispatchEvent(new CustomEvent('aurora-touch-start'));});
  $('enter-camera').addEventListener('click',()=>enter(true));
  $('replay').addEventListener('click',()=>{sound.currentTime=0;});
  window.addEventListener('pagehide',()=>sound.pause());

  const names=$('names'), toInput=$('to-input'), fromInput=$('from-input'),
    copyField=$('share-url'), status=$('share-status');
  const clean=x=>String(x||'').replace(/[\u0000-\u001F\u007F]/g,'').trim().slice(0,20);
  function values(){
    const p=new URLSearchParams(location.hash.slice(1));
    return {to:clean(p.get('to')),from:clean(p.get('from'))};
  }
  function showNames(){
    const {to,from}=values();
    for(const [id,label,v] of [['to-name','点击填写收礼人',to],['from-name','点击填写送礼人',from]]){
      const el=$(id);el.textContent=v||label;el.classList.toggle('placeholder',!v);el.title=v||label;
    }
    $('cardTitle').textContent=to?to+'，圣诞快乐':'圣诞快乐';
  }
  function setNames(){
    const u=new URL(location.href), p=new URLSearchParams(u.hash.slice(1));
    for(const [key,v] of [['to',clean(toInput.value)],['from',clean(fromInput.value)]]){
      if(v)p.set(key,v);else p.delete(key);
    }
    u.hash=p.toString();
    history.replaceState(null,'',u);
    showNames();
    return u.href;
  }
  function editNames(input){
    const d=values();toInput.value=d.to;fromInput.value=d.from;
    copyField.hidden=true;status.textContent='不填名字也可以复制通用链接。';
    if(typeof names.showModal==='function')names.showModal();
    else names.setAttribute('open','');
    input.focus();
  }
  function shut(){if(typeof names.close==='function')names.close();else names.removeAttribute('open');}
  $('share-card').addEventListener('click',()=>editNames(toInput));
  $('edit-to').addEventListener('click',()=>editNames(toInput));
  $('edit-from').addEventListener('click',()=>editNames(fromInput));
  $('cancel-names').addEventListener('click',shut);
  $('signature-form').addEventListener('submit',e=>{e.preventDefault();setNames();shut();});
  $('copy-card').addEventListener('click',async()=>{
    const url=setNames();
    try{
      await navigator.clipboard.writeText(url);
      status.textContent='专属链接已复制，可以转发给对方。';
      copyField.hidden=true;
    }catch{
      copyField.hidden=false;copyField.value=url;copyField.focus();copyField.select();
      status.textContent='请复制下面这条完整链接。';
    }
  });
  window.addEventListener('hashchange',showNames);
  showNames();
})();
