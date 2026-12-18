'use strict';
const el=id=>document.getElementById(id);
const stage=el('stage'), nodes=[...document.querySelectorAll('.cat')], world=new Events(),diary=new Diary(world);
const key='joui-diary-v1';
const warning=()=>el('storage').textContent='浏览器无法保存数据，本次仍可正常玩耍。';
function restore(){
  try{
    const data=JSON.parse(localStorage.getItem(key)||'null');
    if(!data)return;
    restoreCare(data.care);
    const o=data.settings||{};
    diary.options.chat=o.chat!==false;
    diary.options.effects=o.effects!==false;
    if(['auto','dawn','day','dusk','night'].includes(o.light))diary.options.light=o.light;
    if(Number.isInteger(o.year))diary.options.year=o.year;
    if(Number.isInteger(o.januaryNight))diary.options.januaryNight=o.januaryNight;
    if([0,1,2].includes(data.size))world.size=data.size;
    world.paused=data.paused===true;
    world.social=data.social!==false;
    world.cats.forEach((c,i)=>{
      const s=data.cats?.[i];
      if(!s)return;
      if(Number.isFinite(s.x))c.x=clamp(s.x,0,1);
      c.manual=s.manual===true;
      if(!c.manual&&Number.isFinite(s.nap))c.nap=clamp(s.nap,0,40);
    });
  }catch(e){if(!(e instanceof SyntaxError))warning()}
}
function save(){
  const {size,paused,social,width}=world;
  const cats=world.cats.map(c=>({x:c.x/width,manual:c.manual,nap:c.nap}));
  try{localStorage.setItem(key,JSON.stringify({size,paused,social,cats,care:careState(),settings:diary.options}))}catch{warning()}
}
restoreCare();restore();initCare();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function render(){
  const {u,cats,heart}=world;
  if(!u)return;
  cats.forEach((c,i)=>{
    const node=nodes[i], state=pose(c);
    if(node.dataset.pose!==state){
      node.dataset.pose=state;
      node.querySelector('img').src='assets/'+c.name+'-'+state+'.png';
      node.classList.toggle('held',state==='held');
      node.setAttribute('aria-pressed',String(asleep(c)));
    }
    stride(node,c,state);
    const bob=state==='walk'&&!reduced.matches?Math.abs(Math.sin(c.phase))*7*u:0;
    const pos='translate('+Math.round(c.x-300*u)+'px,'+Math.round(8*u-c.y-bob-(c.hop||0))+'px)';
    if(node.style.transform!==pos)node.style.transform=pos;
  });
  el('heart').hidden=!heart;
  if(heart)el('heart').style.transform='translate('+((cats[0].x+cats[1].x)/2-12)+'px,-'+((336+(1.7-heart)*50)*u)+'px)';
}
function layout(){
  if(world.scene&&(world.width!==stage.clientWidth||world.height!==stage.clientHeight))world.interrupt();
  world.layout(stage.clientWidth,stage.clientHeight);
  diary.measure();
  for(const n of nodes){
    n.style.width=600*world.u+'px';n.style.height=552*world.u+'px';
    n.style.visibility='visible';
  }
  render();
}
function refresh(){
  el('pause').setAttribute('aria-pressed',world.paused);
  el('pause').querySelector('span').textContent=world.paused?'继续':'暂停';
  el('pause').querySelector('path').setAttribute('d',world.paused?'M6 4v16l13-8Z':'M8 5v14M16 5v14');
  el('social').setAttribute('aria-label','互动，听猫猫聊天');
  el('size').querySelector('span').textContent='大小·'+'小中大'[world.size];
  layout();
}
function syncSettings(){
  el('events').checked=world.social;
  el('chat').checked=diary.options.chat;
  el('effects').checked=diary.options.effects;
  el('light').value=diary.options.light;
}
refresh();syncSettings();diary.clock();
requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.add('ready')));
for(const id of ['chat','events','effects','light'])el(id).onchange=()=>{
  if(id==='events'){world.social=el(id).checked;world.interrupt()}
  else diary.options[id]=id==='light'?el(id).value:el(id).checked;
  if(!diary.options.chat||(!diary.options.effects&&diary.kind==='holiday'))diary.clear();
  diary.clock();refresh();save();
};
function takeControl(){
  world.interrupt();
  if(diary.kind!=='user')diary.clear();
}
function releaseInput(i,c,cancel){
  const dragged=c.drag,sleep=asleep(c);
  world.release(c,cancel);
  if(dragged)c.landing=!cancel;
  else if(!cancel)diary.action(i,sleep?'wake':'click');
  render();save();
}
new ResizeObserver(layout).observe(stage);
for(const [i,n] of nodes.entries()){
  const c=world.cats[i];
  n.oncontextmenu=e=>e.preventDefault();
  n.onpointerdown=e=>{
    if(e.button!==0||busy(c))return;
    takeControl();n.setPointerCapture(e.pointerId);
    c.press={id:e.pointerId,x:e.clientX,y:e.clientY,grip:clamp(c.x-e.clientX+stage.getBoundingClientRect().left,-95*world.u,95*world.u)};
  };
  n.onpointermove=e=>{
    const p=c.press;
    if(!p||p.id!==e.pointerId)return;
    if(!c.drag){
      if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<(e.pointerType==='touch'?9:5))return;
      c.drag=true;world.stopVisit();diary.held[i]=0;diary.action(i,'lift');
    }
    const rect=stage.getBoundingClientRect();
    c.x=e.clientX-rect.left+p.grip;
    c.y=rect.bottom-e.clientY-463*world.u;
    world.bound(c);render();
  };
  n.onpointerup=n.onpointercancel=n.onlostpointercapture=e=>{
    if(c.press?.id!==e.pointerId)return;
    if(e.type==='pointerup')n.onpointermove(e);
    releaseInput(i,c,e.type!=='pointerup');
  };
  n.onclick=e=>{
    if(e.detail!==0||busy(c))return;
    takeControl();c.press={};releaseInput(i,c,false);
  };
}
const commands={
  pause(){world.paused=!world.paused},
  summon(){world.summon();diary.action(0,'summon')},
  size(){world.size=(world.size+1)%3},
  social(){diary.requestTalk()}
};
for(const [id,fn] of Object.entries(commands))el(id).onclick=()=>{takeControl();fn();syncSettings();refresh();save()};
function showGuide(install){
  el('guide').hidden=!install;el('about').hidden=install;
  el('info').showModal();
}
el('help').onclick=()=>showGuide(false);
el('install').onclick=()=>showGuide(true);
let installEvent;
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();installEvent=e;el('prompt').hidden=false;
});
el('prompt').onclick=async()=>{
  const request=installEvent;installEvent=null;el('prompt').hidden=true;
  if(request)await request.prompt();
};
window.addEventListener('appinstalled',()=>{el('prompt').hidden=true;installEvent=null});
let last=performance.now();
function frame(now){
  if(now-last>=30){
    if(!document.hidden&&!el('shop').open&&!el('info').open&&!el('care').open&&!el('arcade')?.open){const dt=Math.min(.1,(now-last)/1000);
      if(!world.greeting)world.advance(dt);
      else if(world.cats.some(busy))diary.clear();
      diary.tick(dt);render()}
    last=now;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
function suspend(){
  for(const c of world.cats)world.release(c,true);
  save();
}
window.addEventListener('pagehide',suspend);
function resume(){last=performance.now();diary.clock()}
window.addEventListener('pageshow',resume);
window.addEventListener('focus',resume);
function checkMinute(){
  if(!document.hidden)diary.clock();
  setTimeout(checkMinute,60030-Date.now()%60000);
}
checkMinute();
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else resume()});
setInterval(()=>{if(!document.hidden)save()},15000);
if('serviceWorker' in navigator && isSecureContext){
  const sw=navigator.serviceWorker;
  let updating=false;
  const controlled=!!sw.controller;
  sw.addEventListener('controllerchange',()=>{
    if(controlled&&!updating){updating=true;save();location.reload()}
  });
  sw.register('./sw.js',{updateViaCache:'none'})
    .then(()=>navigator.serviceWorker.ready)
    .then(()=>el('cache').textContent='离线资源已就绪，可以断网使用。')
    .catch(()=>el('cache').textContent='离线资源准备失败，请联网刷新后重试。');
}else el('cache').textContent='当前仅可预览。离线使用请通过 HTTPS 或本机 localhost 打开。';