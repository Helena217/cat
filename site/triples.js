'use strict';
const trioCapacity=5;
// A saved seven-slot board may have six occupied slots or require a longer solution.
const slotLimit=s=>s.capacity===7?7:trioCapacity;
function resumeTrio(s){
 if(s?.hard&&!s.generation&&s.slots&&!s.result&&!s.used.shuffle&&s.slots.every(i=>i>=0))return newTrio(true,s.seed).s;
 if(!s?.slots||s.capacity)return s;
 if(!s.result&&s.slots.every(i=>i>=0)&&!s.used.shuffle)return newTrio(s.hard,s.seed).s;
 s.capacity=7;
 return s;
}
const trioTalk={
 intro:['桂高杉，仓库里的东西实在太多了。','高把你的东西扔出去不就行了。','桂不行，这些都是重要的攘夷物资。','高……荞麦面也算？'],
 practice:['桂高杉，看来这次作战比预想中顺利。','高这才是演习吧。'],
 losses:[['桂高杉，只剩最后几个了！','高你上一局也是这么说的。'],['桂看来敌人的数量超出了我们的预期。','高你出发之前没数过吗？'],['桂再给我一次机会，这次的作战计划一定没有问题。','高……你随便。']],
 ten:['桂高杉，我们距离胜利只差一步了。','高这句话我已经听了十遍了。','桂这说明我们的作战计划非常稳定。','高稳定地失败吗？'],
 win:['桂高杉，我们赢了。','高嗯。','桂那么，庆功宴就去吃荞麦面吧。','高你请客？','桂……我们还是讨论一下下一次作战吧。','高喂。']
};
function trioRng(seed){
 let x=seed||1;
 return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296};
}
function mix(a,r){
 for(let i=a.length-1;i>0;i--){
   const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}
function trioDate(d=new Date()){return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()}
// Ten offset planes. Existing 138-card saves retain the original coordinates.
const campaignLayers=[[6,6],[6,6],[6,5],[5,5],[5,4],[4,5],[4,4],[5,3],[4,3],[4,2],[2,2]];
const previousLayers=[[6,6],[6,5],[5,6],[5,5],[5,5],[5,4],[4,5],[4,4],[4,3],[4,2]];
function campaignFaces(path,layout,r){
 // Keep two incomplete sets between matches. Introduce a new symbol
 // before completing an older set, with a cooldown on reused symbols.
 const faces=[],left=Array(8).fill(9),recent=[],open=[];
 for(const t of mix([0,1,2,3,4,5,6,7],r).slice(0,2))left[t]++;
 let pos=0;
 while(pos<path.length){
   while(open.length<3){
     const available=left.map((_,t)=>t).filter(t=>left[t]&&!open.includes(t));
     if(!available.length)break;
     const rank=t=>left[t]+(recent.includes(t)?0:4);
     const t=mix(available,r).sort((a,b)=>rank(b)-rank(a))[0];
     left[t]--;open.push(t);faces[path[pos++]]=t;
   }
   const t=open.splice(r()<.78?0:Math.floor(r()*open.length),1)[0];
   faces[path[pos++]]=t;faces[path[pos++]]=t;
   recent.push(t);if(recent.length>2)recent.shift();
 }
 return faces;
}
function trioGeometry(hard,r,classic=false){
 const cards=[];
 // Unit squares with gaps on each plane, rendered in this exact order.
 const layers=classic===15?previousLayers:hard&&!classic?campaignLayers:hard?[[6,6],[6,6],[5,5],[5,5],[4,4]]:[[4,4],[4,2]];
 layers.forEach(([w,h],z)=>{
   const shift=(z%2?1:-1),dx=shift*(.13+r()*.12),dy=shift*(.13+r()*.12);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     cards.push({x:3.5+(x-(w-1)/2)*1.07+dx+(r()-.5)*.04,
       y:3.5+(y-(h-1)/2)*1.07+dy+(r()-.5)*.04,z,above:[]});
   }
 });
 cards.forEach(c=>cards.forEach((b,i)=>{
   if(b.z>c.z&&Math.abs(c.x-b.x)<1&&Math.abs(c.y-b.y)<1)c.above.push(i);
 }));
 return cards;
}
function freeTrio(layout,slots,i){
 return slots[i]>=0&&layout[i].above.every(j=>slots[j]<0);
}
function takeTrio(s,layout,i,reserve=false){
 const src=reserve?s.reserve:s.slots;
 if(s.result||!(src[i]>=0)||(!reserve&&!freeTrio(layout,s.slots,i)))return false;
 const id=src[i],type=s.faces[id];
 s.undo={id,i,reserve,tray:s.tray.slice()};
 if(reserve)src.splice(i,1);else src[i]=-1;
 s.tray.push(id);
 const matched=s.tray.filter(k=>s.faces[k]===type).length===3;
 if(matched)s.tray=s.tray.filter(k=>s.faces[k]!==type);
 s.undo.matched=matched;
 if(s.tray.length>=slotLimit(s))s.result='loss';
 else if(!s.tray.length&&!s.reserve.length&&s.slots.every(k=>k<0))s.result='win';
 return true;
}
function trioTool(s,key,r=Math.random){
 if(s.result||s.used[key])return false;
 if(key==='undo'){
   const u=s.undo;if(!u)return false;
   // A subsequent move-out can have moved the selected card into reserve.
   s.reserve=s.reserve.filter(k=>k!==u.id);
   s.tray=u.tray.filter(k=>!s.reserve.includes(k));
   if(u.reserve)s.reserve.splice(u.i,0,u.id);else s.slots[u.i]=u.id;
   s.undo=null;
 }else if(key==='move'){
   if(!s.tray.length)return false;
   s.reserve.push(...s.tray.splice(0,3));
 }else if(key==='shuffle'){
   const ids=s.slots.filter(k=>k>=0);
   if(ids.length<2)return false;
   mix(ids,r);s.slots=s.slots.map(k=>k<0?-1:ids.pop());
 }else return false;
 s.used[key]=true;return true;
}
function makeTrio(hard,seed,fallback=false){
 const r=trioRng(fallback?8261216:seed),layout=trioGeometry(hard,r);
 const ids=layout.map((_,i)=>i),path=[],remaining=ids.slice();
 // Construct a legal removal order, then distribute triples in small interleaved groups.
 while(path.length<ids.length){
   const choices=ids.filter(i=>freeTrio(layout,remaining,i));
   let pool=choices;
   if(hard&&!fallback&&path.length){
     const recent=choices.filter(i=>layout[i].above.includes(path[path.length-1]));
     if(recent.length&&r()<.84)pool=recent;
   }
   const k=pool[Math.floor(r()*pool.length)];
   if(k===undefined)return null;
   path.push(k);remaining[k]=-1;
 }
 let faces;
 if(hard&&!fallback)faces=campaignFaces(path,layout,r);
 else{
 const types=mix(Array.from({length:ids.length/3},(_,i)=>i%(hard?8:4)),r);
 faces=[];let cursor=0;
 while(types.length){
   const group=types.splice(0,fallback?1:2).flatMap(t=>[t,t,t]);
   for(const t of mix(group,r))faces[path[cursor++]]=t;
 }
 }
 const s={...(hard?{generation:16}:{}),capacity:trioCapacity,hard,seed,fallback,faces,slots:ids,tray:[],reserve:[],used:{},result:'',ms:0};
 const replay={...s,slots:ids.slice(),tray:[]};
 for(const i of path)if(!takeTrio(replay,layout,i))return null;
 return replay.result==='win'?{s,layout,path}:null;
}
function newTrio(hard,day){
 const seed=hard?day:826;
 return makeTrio(hard,seed)||makeTrio(hard,seed,true);
}
function trioOutcome(stats,s){
 if(s.result==='win'){
   stats.wins++;stats.best=Math.min(stats.best??Infinity,s.ms);
   return s.hard?trioTalk.win:trioTalk.practice;
 }
 stats.losses++;
 if(!s.hard)return [];
 if(stats.losses===10&&!stats.ten){stats.ten=true;return trioTalk.ten}
 return pick(trioTalk.losses);
}
const trioNames=['高杉猫','桂猫','Justaway','荞麦面','伊丽莎白','养乐多','和伞','三味线'];
const trioIcons=['takasugi-walk','katsura-walk','justaway'].map(n=>'<img draggable="false" alt="" src="assets/'+n+'.png">');
for(const shape of [
 '<path d="M9 22L54 6M10 25L55 13"/><path d="M24 18v17m6-20v19m6-20v20" stroke="#dfa951"/><path fill="#86b6a1" d="M5 29h54Q51 55 32 55T5 29Z"/><path stroke="white" d="M12 37h40"/><path d="M23 56h18"/>',

 '<path fill="#ffefd3" d="M19 10h26l-4 12 7 29q1 6-5 6H21q-6 0-5-6l7-29Z"/><path fill="#d96359" d="M17 6h30v7H17zM21 27h22l3 15H18Z"/><circle cx="32" cy="34" r="5" fill="#fff" stroke="none"/>',
 '<path d="M32 4v53"/><path fill="#d77880" d="M3 33Q9 13 32 9Q55 13 61 33Z"/><path d="M32 10L16 33M32 10l16 23M32 10v23" stroke="#fff1c9" stroke-width="2"/>',
 '<g transform="rotate(33 32 32)"><path stroke-width="7" d="M32 4v53"/><rect x="18" y="34" width="28" height="23" rx="6" fill="#fff4dc"/><path stroke="#da9c58" d="M32 8v44"/><path d="M24 7h16m-16 6h16M25 49h14"/></g>'
])trioIcons.push('<svg viewBox="0 0 64 64" stroke="#624758" stroke-width="3" stroke-linecap="round" fill="none">'+shape+'</svg>');
// Keep face 4 stable for saved boards.
trioIcons.splice(4,0,'<img draggable="false" alt="" src="assets/elizabeth.png">');
trioIcons[5]='<img draggable="false" alt="养乐多" src="assets/milk.png">';
trioIcons[6]='<img draggable="false" alt="相合伞" src="assets/umbrella.png">';
function initTriples(box){
 const panel=document.createElement('section');panel.id='trove';panel.hidden=true;
 panel.innerHTML=`<div class="trioSide">
 <div class="trioBar"><b id="trioStage"></b><span id="trioTime"></span><button id="trioPause">暂停</button><button id="trioReset">重开</button></div>
 <div id="trioWatch"><img src="assets/katsura-walk.png" alt="桂猫"><span id="trioVoice" role="status"></span><img src="assets/takasugi-walk.png" alt="高杉猫"></div>
 <div id="trioStats"></div></div>
 <div id="trioField"><div id="trioCards"></div><div id="trioMask" hidden><b></b><button></button></div></div>
 <div id="trioBottom"><div id="trioTray"></div>
 <div class="trioBar"><button id="trioUndo">撤销</button><button id="trioShuffle">洗牌</button><button id="trioMove">移出</button><div id="trioReserve"></div></div>
 <small id="trioHelp">点亮牌入槽 · 同图三张消除 · 槽满失败</small></div>`;
 box.append(panel);
 const cards=el('trioCards'),mask=el('trioMask'),chat={queue:[],until:0,now:0};
 const data=loadGame('triples');
 if(!Array.isArray(data.stats)||data.stats.length!==2)data.stats=[0,1].map(()=>({tries:0,wins:0,losses:0}));
 let advanceAt=0;
 let s=resumeTrio(data.run),layout,active=false,paused=false,timer,last,saved;
 const stats=()=>data.stats[+s.hard];
 const clock=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
 function saveRun(){
   data.run=s;storeGame('triples',data);saved=performance.now();
 }
 function speak(lines){
   chat.queue=lines.slice();line();
 }
 function line(){
   chat.now=performance.now()/1000;
   const row=nextDialogueLine(chat);
   el('trioVoice').textContent=row?row.slice(1):s.result?'':s.hard?'攘夷作战 · 每日挑战':'作战演习 · 同图三张消除';
   el('trioWatch').dataset.cat=row?chat.speaker:'';
   if(!row)chat.until=0;
 }
 function register(run){
   run.ticket=supply.id();run.day=run.hard?run.seed:trioDate();
   const k=run.day+'-'+Number(run.hard);
   data.daily??={};run.attempt=data.daily[k]=(data.daily[k]||0)+1;
 }
 if(s&&!s.result&&!s.ticket){register(s);saveRun()}
 function start(hard){
   const board=newTrio(hard,trioDate());
   s=board.s;layout=board.layout;stats().tries++;register(s);
   last=performance.now();paused=false;
   if(!hard||!advanceAt)speak(hard?[]:trioTalk.intro);
   advanceAt=0;saveRun();draw();
 }
 function update(){
   const t=performance.now();
   if(!paused&&!s.result)s.ms+=t-last;
   last=t;el('trioTime').textContent=clock(s.ms);
 }
 function dayChanged(){
   if(!s.hard||s.result==='loss'||s.seed===trioDate())return false;
   start(true);paused=true;draw();return true;
 }
 function tick(){
   if(!active||document.hidden||el('report').open||dayChanged()||paused)return;
   update();
   if(!s.hard&&s.result==='win'&&last>=advanceAt){start(true);return}
   if(chat.until&&last/1000>=chat.until)line();
   if(!s.result&&last-saved>5000)saveRun();
 }
 function card(id,action){
   const btn=document.createElement('button'),type=s.faces[id];
   btn.className='trioPiece';btn.innerHTML=trioIcons[type];
   btn.setAttribute('aria-label',trioNames[type]);btn.disabled=!action;
   if(action)btn.onclick=action;
   return btn;
 }
 function draw(){
   const result=s.result,win=result==='win',lock=paused||!!result;
   el('trioStage').textContent=slotLimit(s)===7?'旧局 · 重开五格':s.hard?'攘夷作战':'作战演习';
   el('trioPause').textContent=paused?'继续':'暂停';el('trioPause').disabled=!!result;
   const a=stats();
   el('trioStats').textContent='挑战 '+a.tries+' · 失败 '+a.losses+' · 通关 '+a.wins+' · 最快 '+(a.best==null?'—':clock(a.best));
   el('trioTime').textContent=clock(s.ms);
   cards.replaceChildren();cards.classList.toggle('practice',!s.hard);
   s.slots.forEach((id,i)=>{
     if(id<0)return;
     const c=layout[i],free=freeTrio(layout,s.slots,i);
     const btn=card(id,free&&!lock?()=>take(i,false):null);
     btn.classList.toggle('covered',!free);
     btn.style.left=(c.x-.5)*100/7+'%';btn.style.top=(c.y-.5)*100/7+'%';
     btn.dataset.slot=i;cards.append(btn);
   });
   const tray=el('trioTray'),reserve=el('trioReserve');
   tray.replaceChildren();reserve.replaceChildren();
   const limit=slotLimit(s);
   tray.style.setProperty('--slots',limit);
   for(let i=0;i<limit;i++)tray.append(i<s.tray.length?card(s.tray[i]):document.createElement('i'));
   s.reserve.forEach((id,i)=>reserve.append(card(id,lock?null:()=>take(i,true))));
   el('trioUndo').disabled=lock||s.used.undo||!s.undo;
   el('trioShuffle').disabled=lock||s.used.shuffle||s.slots.filter(k=>k>=0).length<2;
   el('trioMove').disabled=lock||s.used.move||!s.tray.length;
   el('trioHelp').textContent=s.reserve.length?'点击右侧移出的牌，可重新放入槽中':'点亮牌入槽 · 同图三张消除 · 槽满失败';
   mask.hidden=!lock;supply.finish(mask,'trio',result?s:null);
   mask.querySelector('b').textContent=paused?'已暂停':win?'仓库清理完成！':'暂存槽已满';
   const promoted=win&&!s.hard;
   mask.querySelector('button').hidden=promoted;
   mask.querySelector('button').textContent=paused?'继续':result==='loss'?'重新挑战':'再来一局';
   if(promoted)mask.querySelector('b').textContent='演习完成 · 即将进入攘夷作战';
   if(result==='loss'&&s.hard)mask.querySelector('b').textContent='暂存槽已满 · 从演习重新开始';

 }
 function take(i,reserve){
   if(!active||paused||dayChanged())return;
   update();if(!takeTrio(s,layout,i,reserve))return;
   globalThis.jouiSound?.effect(s.result||(s.undo.matched?'clear':s.tray.length===slotLimit(s)-1?'warn':'take'));
   if(s.result){
     speak(trioOutcome(stats(),s));
     if(!s.hard&&s.result==='win')advanceAt=performance.now()+2600;
   }
   draw();saveRun();
   if(s.undo.matched&&!reduced.matches){
     const paw=document.createElement('span');paw.textContent='🐾';paw.className='trioPop';
     el('trioTray').append(paw);setTimeout(()=>paw.remove(),520);
   }
 }
 function toggle(){
   if(!active||dayChanged()||s.result)return;
   update();paused=!paused;draw();saveRun();
 }
 function stop(){
   if(!active)return;
   update();active=false;clearInterval(timer);saveRun();
   panel.hidden=true;box.classList.remove('sorting');updateEntry();
 }
 for(const key of ['Undo','Move','Shuffle'])el('trio'+key).onclick=()=>{
   if(!active||paused||dayChanged())return;
   update();if(trioTool(s,key.toLowerCase())){draw();saveRun()}
 };
 // Restart always creates a fresh practice run. Resume only via pause or re-entry.
 function restart(){
   if(!active)return;
   advanceAt=0;
   start(false);
 }
 el('trioReset').onclick=restart;
 el('trioPause').onclick=toggle;
 mask.querySelector('button').onclick=()=>paused?toggle():restart();
 function updateEntry(){
   el('triples').querySelector('small').textContent=s&&!s.result?
     '继续游戏 · '+(s.hard?'攘夷作战':'作战演习'):'叠层三消 · 每日挑战';
 }
 updateEntry();
 el('triples').onclick=()=>{
   if(active)return;
   active=true;paused=false;last=performance.now();saved=last;
   box.classList.add('sorting');el('choices').hidden=true;panel.hidden=false;
   el('gameTitle').textContent='攘夷杂物清理计划';el('switchGame').style.visibility='';
   if(!s?.slots||!s?.faces)start(false);
   else if(!s.hard&&s.result==='win'){advanceAt=0;start(true)}
   else if(!dayChanged()){
     layout=trioGeometry(s.hard,trioRng(s.fallback?8261216:s.seed),s.slots.length===138?true:s.hard&&!s.generation?15:false);speak([]);draw();
   }
   timer=setInterval(tick,250);
 };
 function suspend(){if(active&&!paused&&!s.result)toggle()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
 window.addEventListener('pagehide',suspend);
 return stop;
}