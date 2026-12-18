'use strict';
const mineLevels=[[9,9,10],[16,16,40],[16,30,99]];
const mineLines={
 start:['桂高杉，这片区域被人埋下了大量Justaway。','高谁埋的？','桂目前还在调查。','高……该不会就是你吧？'],
 idle:['桂高杉，我们已经在这里待机很久了。','高你安静点，别干扰人家。'],
 loss:[['桂高杉！敌袭！','高那东西不是一直埋在那儿吗？'],['桂撤退！全员撤退！','高一共就我们两个。'],['高假发，你的作战计划呢？','桂不是假发，是桂。作战计划正在重新制定。']],
 win:['桂报告，所有Justaway均已排除！','高所以到底是谁埋的？','桂关于这一点，我们还是不要深究了。','高……果然是你。'],
 record:['桂高杉，此人的才能值得我们攘夷志士重视。','高别见到谁都想拉进你的队伍。']
};
class MineBoard{
 constructor(level,s){
   const [rows,cols,count]=mineLevels[level];
   Object.assign(this,{rows,cols,count,level});
   const n=rows*cols;
   this.values=Array(n).fill(0);
   this.state=Array(n).fill(0); // 0 covered, 1 open, 2 paw
   this.time=0;this.started=false;this.result='';
   if(s?.values?.length===n&&s.state?.length===n&&Array.isArray(s.values)&&Array.isArray(s.state)
      &&s.state.every(v=>[0,1,2].includes(v))&&s.values.every(v=>Number.isInteger(v)&&v>=-1&&v<=8)
      &&s.values.filter(v=>v===-1).length===(s.started?count:0)){
     this.values=s.values;this.state=s.state;this.started=!!s.started;
     this.time=Number.isFinite(s.time)?Math.max(0,s.time):0;
     this.ticket=s.ticket;
      if(['win','loss','record'].includes(s.result))this.result=s.result;
   }
 }
 around(i){
   const list=[],x=i%this.cols,y=Math.floor(i/this.cols);
   for(let r=Math.max(0,y-1);r<=Math.min(this.rows-1,y+1);r++)
     for(let c=Math.max(0,x-1);c<=Math.min(this.cols-1,x+1);c++)
       if(c!==x||r!==y)list.push(r*this.cols+c);
   return list;
 }
 plant(first){
   const pool=this.values.map((_,i)=>i).filter(i=>i!==first);
   for(let k=0;k<this.count;k++){
     const i=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
     this.values[i]=-1;
     for(const j of this.around(i))if(this.values[j]>=0)this.values[j]++;
   }
   this.started=true;
 }
 act(i,mark){
   if(this.result||this.state[i]===1||this.state[i]===undefined)return false;
   if(mark){this.state[i]=this.state[i]===2?0:2;return true}
   if(this.state[i]===2)return false;
   if(!this.started)this.plant(i);
   if(this.values[i]===-1){this.state[i]=1;this.result='loss';return true}
   const stack=[i];
   while(stack.length){
     const k=stack.pop();
     if(this.state[k]!==0)continue;
     this.state[k]=1;
     if(!this.values[k])stack.push(...this.around(k));
   }
   if(this.state.filter(v=>v===1).length===this.values.length-this.count)this.result='win';
   return true;
 }
}
function initMines(box){
 const panel=document.createElement('section');panel.id='minePanel';panel.hidden=true;
 panel.innerHTML=`<div class="mineControls"><select id="difficulty" aria-label="扫雷难度">
 <option>初级 9×9</option><option>中级 16×16</option><option>高级 16×30</option></select>
 <button id="minePause">暂停</button><button id="mineReset">重开</button></div>
 <div id="mineStats"><span id="remaining"></span><span id="mineTime"></span><span id="mineBest"></span></div>
 <div id="mineBench"><img alt="桂猫" src="assets/katsura-walk.png"><div role="status" id="mineSpeech"></div><img alt="高杉猫" src="assets/takasugi-walk.png"></div>
 <div id="mineView"><div id="mineGrid"></div></div>
 <div class="mineControls"><button id="reveal">翻开</button><button id="flag">标记</button><span id="mineResult" role="status"></span></div>
 <small>轻点翻开 · 长按或右键标记 · 滑动查看</small>`;
 box.append(panel);
 const grid=el('mineGrid'),view=el('mineView'),select=el('difficulty');
 const data=loadGame('mines');
 let level=[0,1,2].includes(data.level)?data.level:0;
 const runs=mineLevels.map((_,i)=>new MineBoard(i,data.runs?.[i]));
 const best=runs.map((_,i)=>Number.isFinite(data.best?.[i])?data.best[i]:null);
 let lastTouch=-Infinity;
 let board=runs[level],active=false,paused=false,mark=false,pointer,pressTimer,interval,last,lastSaved,idleAt;
 const talk={queue:[],now:0,until:0};
 const format=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
 function persist(){storeGame('mines',{level,runs,best});lastSaved=performance.now()}
 function time(now){
   if(active&&!paused&&board.started&&!board.result)board.time+=Math.max(0,now-last);
   last=now;el('mineTime').textContent='用时 '+format(board.time);
 }
 function speak(lines){
   talk.queue=lines.slice();nextLine();
 }
 function nextLine(){
   const row=nextDialogueLine(talk);
   el('mineSpeech').textContent=row?row.slice(1):'';
   el('mineBench').dataset.cat=row?String(talk.speaker):'';
 }
 function tick(){
   if(!active||paused)return;
   const now=performance.now();time(now);talk.now=now/1000;
   if(talk.until&&talk.now>=talk.until){talk.until=0;nextLine()}
   if(!board.result&&now>=idleAt){speak(mineLines.idle);idleAt=now+120000}
   if(board.started&&!board.result&&now-lastSaved>5000)persist();
 }
 function draw(){
   const lost=board.result==='loss',won=!!board.result&&!lost;
   const flags=board.state.filter(v=>v===2).length;
   el('remaining').textContent='待标记 '+(won?0:board.count-flags);
   el('mineBest').textContent='最佳 '+(best[level]===null?'—':format(best[level]));
   el('mineResult').textContent=paused?'已暂停':({loss:'踩中 Justaway',win:'成功排雷',record:'刷新纪录'})[board.result]||'';
   el('minePause').disabled=!!board.result;
   supply.finish(panel,'mine',board.result?board:null);
   el('minePause').textContent=paused?'继续':'暂停';
   el('flag').setAttribute('aria-pressed',mark);el('reveal').setAttribute('aria-pressed',!mark);
   grid.style.visibility=paused?'hidden':'';
   for(let i=0;i<grid.children.length;i++){
     const btn=grid.children[i],v=board.values[i],state=board.state[i];
     let type='',label='未翻开',content='';
     if(v===-1&&lost){type=state===1?'bomb boom':'bomb';label='Justaway'}
     else if(state===2||won&&v===-1){type=lost?'paw wrong':'paw';label='已标记'}
     else if(state===1){type='open n'+v;content=v||'';label=v||'空白'}
     if(btn.className!==type||btn.textContent!==String(content)){btn.className=type;btn.textContent=content}
     btn.setAttribute('aria-label',label);
   }
   for(const [i,img] of [...el('mineBench').querySelectorAll('img')].entries()){
     const src='assets/'+(i?'takasugi':'katsura')+'-'+(lost?'held':'walk')+'.png';
     if(img.getAttribute('src')!==src)img.src=src;
   }
 }
 function play(i,flag){
   if(!active||paused||board.result)return;
   const now=performance.now();time(now);
   const first=!board.started;
   if(!board.act(i,flag))return;
   globalThis.jouiSound?.effect(board.result==='loss'?'boom':board.result?'win':flag?'flag':'open');
   idleAt=now+55000;
   if(first&&board.started){speak([]);last=performance.now()}
   if(board.result==='win'){
     if(best[level]!==null&&board.time<best[level])board.result='record';
     best[level]=Math.min(best[level]??Infinity,board.time);
   }
   if(board.result)speak(board.result==='loss'?pick(mineLines.loss):mineLines[board.result]);
   draw();persist();
 }
 function cancel(){clearTimeout(pressTimer);pointer=null}
 grid.oncontextmenu=e=>{e.preventDefault();if(performance.now()-lastTouch<850||e.pointerType==='touch'||e.pointerType==='pen'||pointer?.touch)return;
   const btn=e.target.closest('button');if(btn)play(+btn.dataset.i,true)};
 grid.onpointerdown=e=>{
   cancel();if(!e.isPrimary||e.button!==0)return;
   const btn=e.target.closest('button');if(!btn)return;
   pointer={id:e.pointerId,x:e.clientX,y:e.clientY,i:+btn.dataset.i,touch:e.pointerType!=='mouse'};
   if(pointer.touch)lastTouch=performance.now();
   if(pointer.touch)pressTimer=setTimeout(()=>{if(pointer){pointer.long=true;play(pointer.i,true)}},470);
 };
 grid.onpointermove=e=>{
   if(pointer?.id===e.pointerId&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>9)cancel();
 };
 grid.onpointercancel=cancel;
 grid.onpointerup=e=>{
   if(pointer?.id!==e.pointerId)return;
   const p=pointer;cancel();
   if(!p.long&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<=9)play(p.i,mark);
 };
 grid.onclick=e=>{if(e.detail===0&&e.target.closest('button'))play(+e.target.closest('button').dataset.i,mark)};
 function open(){
   cancel();clearInterval(interval);active=true;paused=mark=false;
   board=runs[level];if(!board.result)board.ticket??=supply.id();select.selectedIndex=level;
   box.classList.add('sweeping');el('choices').hidden=true;panel.hidden=false;
   el('switchGame').style.visibility='';el('gameTitle').textContent='攘夷排雷行动';
   grid.style.setProperty('--cols',board.cols);
   grid.replaceChildren(...board.values.map((_,i)=>{
     const btn=document.createElement('button');btn.dataset.i=i;btn.setAttribute('aria-label','未翻开');return btn;
   }));
   view.scrollTo(0,0);last=performance.now();idleAt=last+55000;talk.now=last/1000;
   speak(board.started?[]:mineLines.start);time(last);draw();persist();interval=setInterval(tick,200);
 }
 function stop(){
   if(!active)return;
   time(performance.now());active=false;cancel();clearInterval(interval);persist();
   panel.hidden=true;box.classList.remove('sweeping');
 }
 function toggle(){
   if(!active||board.result)return;
   cancel();time(performance.now());paused=!paused;idleAt=last+55000;draw();persist();
 }
 el('sweeper').onclick=open;
 el('minePause').onclick=toggle;
 el('mineReset').onclick=()=>{runs[level]=new MineBoard(level);open()};
 select.onchange=()=>{time(performance.now());level=select.selectedIndex;open()};
 el('flag').onclick=()=>{mark=true;draw()};el('reveal').onclick=()=>{mark=false;draw()};
 const suspend=()=>{if(active&&!paused)toggle()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
 window.addEventListener('pagehide',suspend);
 return stop;
}