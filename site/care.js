const meals=[['🌽','玉米浓汤味美味棒','多谢款待！','食物也是攘夷的重要物资！','如果有荞麦面就更好了。','已经吃不下了，剩下的留给高杉吧。'],
 ['🥛','养乐多','……味道还行。','放在那里就好。','又是你送来的？','够了，你当我是猪吗？']];
const dayId=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
const bounded=(n,max,v=0)=>Number.isFinite(n)?clamp(Math.floor(n),0,max):v;
const careHour=3600000;
function restoreCare(data={}){
  const now=Date.now();
  const since=t=>Number.isFinite(t)&&t<=now?t:now;
  world.cats.forEach((c,i)=>{
    const s=data?.pets?.[i];
    c.mood=bounded(s?.mood,100,60);c.full=bounded(s?.full,3);
    // Older saves contain only active seconds since the last digestion tick.
    const legacy=now-bounded(s?.elapsed,599)*1000;
    c.fedAt=since(s?.fedAt??legacy);
    c.caredAt=since(s?.caredAt??legacy);
  });
  digest(now);
  world.log=data?.log||{};
  today();
}
function today(d=new Date()){
  if(world.log?.day!==dayId(d))world.log={day:dayId(d),feed:0,pet:0,events:0,festival:''};
  return world.log;
}
function careState(){
  return {pets:world.cats.map(({mood,full,fedAt,caredAt})=>({mood,full,fedAt,caredAt})),log:world.log};
}
function digest(now=Date.now()){
  let changed=false;
  for(const c of world.cats){
    if(c.full && now-c.fedAt>=careHour){c.full=0;changed=true}
    if(c.mood>50 && now-c.caredAt>=careHour){c.mood=50;changed=true}
  }
  return changed;
}
function refreshCare(){
  if(digest()){
    if(el('care').open)careMenu();
    save();
  }
}
function careMenu(){
  digest();
  const log=today(),panel=el('care');
  panel.querySelector('small').textContent='今日 · 喂食 '+log.feed+' 次 · 抚摸 '+log.pet+' 次 · 特殊互动 '+log.events+' 次 '+(log.festival||'');
  world.cats.forEach((c,i)=>{
    const row=panel.querySelectorAll('section')[i],food=world.days?.[0]?.food||meals[i];
    row.querySelector('p').textContent=['桂猫','高杉猫'][i]+'　心情 '+c.mood+' / 100　饱腹 '+c.full+' / 3';
    const [feed,pet]=row.querySelectorAll('button');
    feed.textContent=food[0]+' 喂'+food[1];
    feed.onclick=()=>careFor(i,true,food[0]);pet.onclick=()=>careFor(i,false,'💕');
  });
}
function careFor(i,feed,icon){
  const c=world.cats[i],log=today(),menu=meals[i];
  el('care').close();
  if(busy(c))return;
  takeControl();diary.clear();
  const now=Date.now();digest(now);
  const full=feed&&c.full>=3;
  if(!full){
    c.caredAt=now;
    if(feed){c.fedAt=now;c.full++;log.feed++}else log.pet++;
    c.mood=Math.min(100,c.mood+(feed?5:2));
    c.walk=0;c.wait=2;c.phase=0;
    const badge=document.createElement('b');
    badge.textContent=icon;nodes[i].append(badge);
    if(!reduced.matches&&badge.animate){
      nodes[i].querySelector('img').animate(feed?[{translate:'0 0'},{translate:'0 -7%'},{translate:'0 0'}]:[{rotate:'0deg'},{rotate:'-3deg'},{rotate:'3deg'},{rotate:'0deg'}],650);
    }
    setTimeout(()=>badge.textContent='💗',720);setTimeout(()=>badge.remove(),1550);
  }
  if(feed)diary.play(['桂高'[i]+(full?menu[5]:pick(menu.slice(2,5)))],'user');
  save();render();
}
function initCare(){
  queueMicrotask(save);
  setInterval(()=>{if(!document.hidden)refreshCare()},1000);
  window.addEventListener('pageshow',refreshCare);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshCare()});
  world.onScene=type=>{
    today().events++;
    if(!diary.options.chat||diary.kind||diary.now<(world.talkAfter||0))return;
    if((type==='sleep'||type==='walk'&&world.cats.every(c=>c.full))&&Math.random()<.4){
      diary.play(mealTalk[type==='sleep'?1:0],'scene');world.talkAfter=diary.now+90;
    }
  };
  el('treat').onclick=()=>{takeControl();careMenu();el('care').showModal()};
}
