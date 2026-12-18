'use strict';
const milestoneTitles=['08.26 · 高桂日','12.16 · 高桂相合伞日'];
const specialTalk=[
 ['桂高杉，你知道今天是什么日子吗？','高不知道。','桂是我们两个的日子。','高……谁定的？','桂据说是一些很有眼光的人。','高哼。'],
 ['桂高杉，下雨了，过来一点。','高你就不能买把大点的伞？','桂可是伞太大的话，两个人就不必挨得这么近了。','高……','桂高杉，你的肩膀淋湿了。','高知道了，往里面站点。'],
 ['桂看来我们遇到了一位相当优秀的指挥官。','高才这么点分数，你就开始招揽人才了？','桂有备无患。'],
 ['桂高杉，我们赢了！','高从头到尾都是人家在动手吧。','桂精神上的支持也是非常重要的。','高……']
];
const datesTalk=[
 ['桂高杉，今天要不要一起出去走走？','高你又有什么事？','桂没有，只是想和你一起走走。','高……随你。'],
 ['桂高杉，今天应该带伞。','高外面又没下雨。','桂万一下了呢？','高那你带两把。','桂一把就够了。','高……']
];
function loadGame(key){
 try{return JSON.parse(localStorage.getItem('joui-games-'+key))||{}}catch{return {}}
}
function storeGame(key,value){
 try{localStorage.setItem('joui-games-'+key,JSON.stringify(value))}catch{warning()}
}
const memory=loadGame('dates');
function anniversary(d,randomEvent=false){
 const w=diary.w,idx=['8-26','12-16'].indexOf((d.getMonth()+1)+'-'+d.getDate());
 if(w.paused||!w.social||!diary.options.chat||diary.kind||w.scene||w.cats.some(c=>busy(c)||asleep(c)))return false;
 if(idx>=0){
   if(memory.day===dayId(d))return false;
   memory.day=dayId(d);
 }else if(!randomEvent||w.fest||w.days?.length||Date.now()<memory.next||Math.random()>=.03)return false;
 const which=idx>=0?idx:Math.floor(Math.random()*2);
 memory.next=Date.now()+600000;storeGame('dates',memory);
 w.interrupt();diary.play(datesTalk[which],'requested',()=>w.begin(which?'cuddle':'walk'));globalThis.jouiSound?.anniversary(true);
 return true;
}

// Read each line from the leading edge. A merged tile is emitted only once.
function slide(board,dir){
 const cells=Array(16).fill(0);
 let points=0;
 for(let i=0;i<4;i++){
   const ids=[0,1,2,3].map(j=>dir%2?4*j+i:4*i+j);
   if(dir>=2)ids.reverse();
   const values=ids.map(k=>board[k]).filter(Boolean);
   let pos=0;
   while(values.length){
     let n=values.shift();
     if(values[0]===n){n+=values.shift();points+=n}
     cells[ids[pos++]]=n;
   }
 }
 return {cells,points,changed:cells.some((n,i)=>n!==board[i])};
}
function spawnTile(cells){
 const free=cells.map((n,i)=>n?-1:i).filter(i=>i>=0);
 if(free.length)cells[pick(free)]=Math.random()<.9?2:4;
}
function fresh(best=0){
 const cells=Array(16).fill(0);spawnTile(cells);spawnTile(cells);
 return {cells,best,score:0,seen:[],queue:[],line:0};
}
function moveTiles(p,dir){
 const result=slide(p.cells,dir);
 if(!result.changed)return false;
 p.cells=result.cells;spawnTile(p.cells);
 p.score+=result.points;p.best=Math.max(p.best,p.score);
 [p.score>=826,p.score>=1216,p.score>=2048,p.cells.includes(2048)].forEach((hit,i)=>{
   if(hit&&!p.seen.includes(i)){p.seen.push(i);p.queue.push(i)}
 });
 p.over=![0,1,2,3].some(i=>slide(p.cells,i).changed);
 return true;
}
function arcadeUI(){
 const box=el('arcade');
 box.innerHTML=`<div class="gameTop"><button id="homeGame">返回主页</button><strong id="gameTitle">攘夷任务室</strong><button id="switchGame">换游戏</button></div>
 <div id="choices">
 <button id="tiles"><img src="assets/katsura-walk.png" alt=""><span>攘夷物资合成计划<small>数字合成 · 2048</small></span></button>
 <button id="whack"><img src="assets/justaway.png" alt=""><span>Justaway讨伐作战<small>限时反应 · 打地鼠</small></span></button><button id="sweeper"><img src="assets/takasugi-walk.png" alt=""><span>攘夷排雷行动<small>逻辑推理 · 扫雷</small></span></button><button id="triples"><img src="assets/umbrella.png" alt=""><span>攘夷杂物清理计划<small>叠层三消 · 每日挑战</small></span></button></div>
 <div id="match" hidden>
 <div class="gameSide">
 <div id="stats"></div>
 <div id="bench"><img src="assets/katsura-walk.png" alt=""><div id="comment" aria-live="polite"></div><img src="assets/takasugi-walk.png" alt=""></div>
 <div id="gameActions"><button id="holdGame">暂停</button><button id="resetGame">重新开始</button></div>
 </div>
 <div id="playArea"><div id="grid"></div><div id="cover" hidden><div><strong id="milestone" hidden></strong><p id="message"></p><button id="advanceGame">继续</button></div></div></div>
 </div>`;
 const stopTriples=initTriples(box);
 const stopMines=initMines(box);
 let puzzle=loadGame('tiles'),best=Number(loadGame('hit').best)||0;
 if(!Array.isArray(puzzle.cells)||puzzle.cells.length!==16||!puzzle.cells.every(Number.isSafeInteger)||!Array.isArray(puzzle.queue)||!Array.isArray(puzzle.seen))puzzle=fresh();
 const grid=el('grid'),say=t=>el('comment').textContent=t;
 let hitRun;let mode='',paused=false,raf=0,start=0,elapsed=0,next=0,score=0,targets=[],gesture;
 function pause(){
   if(mode==='hit'&&!paused&&elapsed<30000)step(performance.now());
   paused=true;cancelAnimationFrame(raf);gesture=null;
   if(mode)display();
 }
 function home(){
   stopTriples();stopMines();pause();mode='';box.close();
 }
 function choose(){
   stopTriples();stopMines();pause();mode='';el('choices').hidden=false;el('match').hidden=true;
   el('gameTitle').textContent='攘夷任务室';el('switchGame').style.visibility='hidden';
 }
 el('games').onclick=()=>{choose();box.showModal()};
 el('homeGame').onclick=home;box.oncancel=e=>{e.preventDefault();home()};
 el('switchGame').onclick=choose;
 function display(){
   const tile=mode==='tiles',q=tile&&puzzle.queue.length,over=tile?puzzle.over:elapsed>=30000;
   el('stats').textContent=tile?'积分 '+puzzle.score+'　最高 '+puzzle.best:
     Math.ceil((30000-elapsed)/1000)+' 秒　积分 '+score+'　最高 '+best;
   el('holdGame').disabled=!!(q||over);el('holdGame').textContent=paused?'继续':'暂停';
   el('cover').hidden=!(q||over||paused);
   el('advanceGame').textContent=over?'再来一局':'继续';
   let msg=over?'本局结束 · '+(tile?puzzle.score:score)+' 分':'已暂停';
   if(q){
     const seq=specialTalk[puzzle.queue[0]],line=seq[puzzle.line];
     msg=(line[0]==='桂'?'桂猫':'高杉猫')+'　'+line.slice(1);
     el('advanceGame').textContent=puzzle.line+1<seq.length?'下一句':q>1?'下一段':'关闭';
   }
   const title=q ? milestoneTitles[puzzle.queue[0]] : '';
   el('milestone').textContent=title||'';
   el('milestone').hidden=!title;
   el('message').textContent=msg;
   supply.finish(el('message').parentNode,tile?'tiles':'hit',over?(tile?puzzle:{...hitRun,score}):null,!!q);
   if(tile){
     grid.replaceChildren(...puzzle.cells.map(n=>{
       const cell=document.createElement('div');cell.textContent=n||'';
       if(n)cell.className='tile t'+Math.min(8,Math.log2(n));
       if(n>=10000)cell.style.fontSize='4cqw';
       return cell;
     }));
     say(over?'桂猫　再来一次吧。':puzzle.score>=2048?'高杉猫　干得不错。':'滑动棋盘 · 方向键 / WASD');
   }
 }
 function begin(name,restart=false){
   cancelAnimationFrame(raf);mode=name;paused=false;gesture=null;
   el('choices').hidden=true;el('match').hidden=false;el('switchGame').style.visibility='';
   el('gameTitle').textContent=name==='tiles'?'攘夷物资合成计划':'Justaway讨伐作战';
   grid.className=name;grid.replaceChildren();
   if(name==='tiles'){
     if(restart)puzzle=fresh(puzzle.best);
     if(!puzzle.over)puzzle.ticket??=supply.id();
     storeGame('tiles',puzzle);
   }else{
     hitRun={ticket:supply.id()};elapsed=next=score=0;start=performance.now();targets=[];
     say('打中 +10 · 误点猫猫 −20');
     for(let i=0;i<9;i++){
       const hole=document.createElement('button');hole.className='hole';hole.setAttribute('aria-label','洞口 '+(i+1));
       hole.innerHTML='<div><img alt="" draggable="false"></div><span></span>';
       hole.onclick=()=>strike(i);grid.append(hole);
     }
     raf=requestAnimationFrame(step);
   }
   display();
 }
 function toggle(){
   if(!paused)return pause();
   paused=false;display();
   if(mode==='hit'){start=performance.now()-elapsed;raf=requestAnimationFrame(step)}
 }
 el('tiles').onclick=()=>begin('tiles');el('whack').onclick=()=>begin('hit');
 el('holdGame').onclick=toggle;el('resetGame').onclick=()=>begin(mode,true);
 el('advanceGame').onclick=()=>{
   if(mode==='tiles'&&puzzle.queue.length){
     if(++puzzle.line===specialTalk[puzzle.queue[0]].length){puzzle.queue.shift();puzzle.line=0}
     storeGame('tiles',puzzle);display();
   }else if(paused&&!(mode==='tiles'?puzzle.over:elapsed>=30000))toggle();
   else begin(mode,true);
 };
 function move(dir){
   if(mode!=='tiles'||paused||puzzle.over||puzzle.queue.length)return;
   const before=puzzle.score;
   if(moveTiles(puzzle,dir)){
     globalThis.jouiSound?.effect(puzzle.queue.length?'bonus':puzzle.score>before?'merge':'slide');
     storeGame('tiles',puzzle);display()}
 }
 box.onkeydown=e=>{
   if(mode!=='tiles'||e.altKey||e.ctrlKey||e.metaKey)return;
   const dir=({arrowleft:0,a:0,arrowup:1,w:1,arrowright:2,d:2,arrowdown:3,s:3})[e.key.toLowerCase()];
   if(Number.isInteger(dir)){e.preventDefault();move(dir)}
 };
 grid.onpointerdown=e=>{
   if(mode==='tiles'&&e.isPrimary){grid.setPointerCapture(e.pointerId);gesture=e}
 };
 grid.onpointercancel=()=>gesture=null;
 grid.onpointerup=e=>{
   if(gesture?.pointerId!==e.pointerId)return;
   const x=e.clientX-gesture.clientX,y=e.clientY-gesture.clientY;gesture=null;
   if(Math.max(Math.abs(x),Math.abs(y))>20)move(Math.abs(x)>Math.abs(y)?x<0?0:2:y<0?1:3);
 };

 function strike(i){
   const t=targets[i],now=performance.now()-start;
   if(paused||mode!=='hit'||!t||t.used||now>=t.until||now>=30000)return;
   t.used=true;t.until=now+240;
   const good=t.type===0,delta=good?10:-20;
   globalThis.jouiSound?.effect(good?'hit':'oops');
   score=Math.max(0,score+delta);
   if(score>best){best=score;storeGame('hit',{best})}
   const hole=grid.children[i];
   hole.className='hole struck who'+t.type;hole.lastChild.textContent=good?'+10':'−20';
   if(!good)say(t.type===1?'高杉猫　'+pick(['喂。','你看清楚了再打。','……想打架吗？']):
     '桂猫　'+pick(['不是Justaway，是桂！','误伤友军了！','高杉，掩护我！']));
   display();
 }
 function step(now){
   if(mode!=='hit'||paused)return;
   const before=elapsed;
   elapsed=clamp(now-start,0,30000);
   if(elapsed>=30000){
     say(score>=150?'桂：高杉，看来Justaway已经被彻底消灭了。\n高杉：……你这东西到底还有多少？':'桂：一次失败并不能决定战争的胜负。\n高杉：这只是打地鼠吧。');
     display();return;
   }
   if(Math.floor(before/1000)!==Math.floor(elapsed/1000))display();
   const free=[];
   for(let i=0;i<9;i++){
     const t=targets[i],hole=grid.children[i];
     if(t&&elapsed>=t.until){
       if(!t.used){hole.className='hole retreat';t.used=true;t.until=elapsed+150}
       else{targets[i]=null;hole.className='hole';hole.lastChild.textContent=''}
     }
     if(!targets[i])free.push(i);
   }
   if(elapsed>=next&&free.length){
     const i=pick(free),type=pick([0,0,0,1,2]),hole=grid.children[i],p=elapsed/30000;
     targets[i]={type,until:elapsed+1400-720*p};
     hole.querySelector('img').src='assets/'+['justaway','takasugi-walk','katsura-walk'][type]+'.png';
     hole.className='hole up';
     next=elapsed+range(730,890)-475*p;
   }
   raf=requestAnimationFrame(step);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode&&!paused)pause()});
 window.addEventListener('pagehide',()=>{if(mode)pause()});
}
window.addEventListener('DOMContentLoaded',arcadeUI,{once:true});
// Check for a date change or newly eligible cats; random rolls only happen in Diary.random.
setInterval(()=>{
 if(!document.hidden&&!el('arcade').open&&!el('shop').open&&!el('info').open&&!el('care').open&&!window.previewDate)anniversary(new Date());
},3000);