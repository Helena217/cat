'use strict';
const supply=(()=>{
 const key='joui.funds.v1',survey='https://v.wjx.cn/vm/rnjbq8E.aspx';
 const read=()=>JSON.parse(localStorage.getItem(key)||'null')||{gold:0,total:0,items:[0,0,0,0],paid:{}};
 const id=()=>Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
 function notify(msg){
   const n=document.createElement('span');n.className='notice';n.role='status';n.textContent=msg;
   (document.querySelector('dialog[open]:last-of-type')||document.querySelector('dialog[open]')||document.body).append(n);
   setTimeout(()=>n.remove(),2400)
 }
 // One write commits the receipt and balance together. Serialize tabs where Web Locks is available.
 function change(fn){
   function write(){
     try{
       const w=read(),done=fn(w);
       if(!done)return;
       localStorage.setItem(key,JSON.stringify(w));
       done()
     }catch{notify('本地存储不可用，请检查浏览器设置或剩余空间')}
   }
   return navigator.locks?navigator.locks.request(key,write):write()
 }
 function feedback(title='体验反馈'){
   const a=document.createElement('a');a.textContent=title;a.className='feedback';a.href=survey;a.target='_blank';a.rel='noopener noreferrer';
   a.onclick=e=>{if(!navigator.onLine){e.preventDefault();notify('请联网后填写反馈问卷')}};
   return a
 }
 function left(s){return s.slots.filter(i=>i>=0).length+s.tray.length+s.reserve.length}
 function reward(game,s){
   if(game==='tiles')return 5*Math.floor(s.score/500);
   if(game==='hit')return 5*Math.floor(s.score/100);
   if(game==='mine')return ['win','record'].includes(s.result)?20:0;
   return !s.hard?0:s.result==='win'?100:left(s)*2<s.faces.length?5:0
 }
 function finish(host,game,s,hide=false){
   let row=host.querySelector('.settled');
   if(!s){row?.remove();return}
   if(row&&row.dataset.run===String(s.ticket)){row.hidden=hide;return}
   row?.remove();row=document.createElement('div');row.className='settled';row.hidden=hide;row.dataset.run=String(s.ticket);
   const note=document.createElement('strong');note.role='status';row.append(note);
   if(game==='trio'){
     const btn=document.createElement('button');btn.textContent='保存作战战报';
     const snapshot=JSON.parse(JSON.stringify(s));btn.onclick=()=>report(snapshot);row.append(btn)
   }
   row.append(feedback());host.append(row);
   if(!s.ticket){note.textContent='历史结算 · 未补发';return}
   const token=s.ticket,coins=reward(game,s);
   note.textContent='经费结算中…';
   change(w=>{
     const paid=w.paid[token]??coins;
     const show=()=>{note.textContent='本局经费 +'+paid+' 金币'};
     if(Object.hasOwn(w.paid,token)){show();return}
     w.paid[token]=coins;w.total+=coins;w.gold+=coins;return show
   })
 }
 const foods=['荞麦面','养乐多','饭团','烤鱼'],cost=[20,20,10,30];
 const lines=[
 [['桂这位同志，你很有觉悟。','高一碗荞麦面就把你收买了？'],['高假发，你的那份在那边。','桂不是假发，是桂。原来你也喜欢荞麦面啊。','高……我还没吃呢。']],
 [['桂原来如此，这就是高杉平时喝的东西。','高你连这个都要研究？'],['桂高杉，分我一点。','高你不是刚吃过荞麦面吗？','桂那是两回事。']],
 ['桂吃饱了才有力气攘夷！','高你倒是什么都能和攘夷扯上关系。'],
 ['桂高杉，今天居然有鱼。','高你别连我的那份也吃了。']
 ];
 const icon=i=>[trioIcons[3],trioIcons[5],'<svg viewBox="0 0 64 64"><path d="M7 45 23 14Q32 1 41 14L57 45Q61 56 47 56H17Q3 56 7 45Z" fill="#fff" stroke="#76575c" stroke-width="3"/><rect x="23" y="35" width="18" height="22" rx="3" fill="#42665a"/><path d="M25 23l3-3m9 6 3 2" stroke="#d6b37d" stroke-width="3"/></svg>',
 '<svg viewBox="0 0 64 64" stroke="#784e46" stroke-width="3" stroke-linejoin="round"><path fill="#edaf72" d="M4 35Q20 10 47 30L60 21 58 44 46 38Q22 55 4 35Z"/><path d="m24 29 6 10m3-11 6 10"/><circle cx="14" cy="33" r="1"/><path d="M23 20q-5-4 0-9m11 8q-5-5 0-10" stroke="#c89a7a" fill="none"/></svg>'][i];
 function feed(i,c){
   el('shop').close();takeControl();
   const bite=document.createElement('b');bite.className='snack';bite.innerHTML=icon(i);nodes[c].append(bite);
   if(!reduced.matches){
     bite.animate?.([{opacity:1},{transform:'translateY(-12px) scale(.55)',opacity:0}],{duration:1300,fill:'forwards'});
     nodes[c].firstElementChild.animate?.([{rotate:'0deg'},{rotate:'-5deg'},{rotate:'4deg'},{rotate:'0deg'}],700)
   }
   setTimeout(()=>bite.remove(),1350);diary.play(i<2?lines[i][c]:lines[i],'user')
 }
 function render(){
   const box=el('goods');box.replaceChildren();
   let w;try{w=read()}catch{return notify('无法读取本地背包')}
   el('funds').textContent='攘夷经费 '+w.gold+' 金币 · 累计获得 '+w.total;
   foods.forEach((name,i)=>{
     const line=document.createElement('div');
     line.innerHTML='<i>'+icon(i)+'</i><span>'+name+'<small>背包 × '+w.items[i]+'</small></span><button>兑换<br>'+cost[i]+' 金币</button><button>投喂</button>';
     const [buy,give]=line.querySelectorAll('button');
     buy.disabled=w.gold<cost[i];give.disabled=!w.items[i];
     buy.onclick=()=>{buy.disabled=true;change(x=>{
       if(x.gold<cost[i])return render();
       x.gold-=cost[i];x.items[i]++;return render
     })};
     give.onclick=()=>{give.disabled=true;const c=+el('recipient').value;
       change(x=>{
         if(!el('shop').open||!x.items[i])return render();
         x.items[i]--;return ()=>feed(i,c)
       })
     };
     box.append(line)
   })
 }
 function init(){
   el('choices').append(feedback('小游戏体验反馈'));
   el('info').querySelector('fieldset').before(feedback('使用反馈'));
   el('supply').onclick=()=>{el('shop').showModal();render()};
   window.addEventListener('storage',e=>{if(e.key===key&&el('shop').open)render()})
 }
 async function report(s){
   const ok=s.result==='win',canvas=document.createElement('canvas');
   canvas.width=1200;canvas.height=1680;
   const ctx=canvas.getContext('2d'),img=new Image();img.src='assets/pair.webp';
   try{await img.decode()}catch{return notify('合照加载失败，请检查离线缓存')}
   ctx.fillStyle='#fffbf3';ctx.fillRect(0,0,1200,1680);ctx.textAlign='center';
   const purple='#664d78',green='#396857';
   function text(t,y,n,color=purple){ctx.fillStyle=color;ctx.font='600 '+n+'px sans-serif';ctx.fillText(t,600,y,1080)}
   text('作 战 战 报   /   '+(s.hard?'攘夷作战':'作战演习'),112,38,green);
   text('攘夷杂物清理计划',226,82);
   text(ok?'作战成功':'作战失败',322,58,green);
   const scale=Math.min(1020/img.width,560/img.height),w=img.width*scale,h=img.height*scale;
   ctx.drawImage(img,(1200-w)/2,640-h/2,w,h);
   const day=String(s.day||(s.hard?s.seed:'未记录')).replace(/^(....)(..)(..)$/,'$1.$2.$3');
   text('挑战日期 '+day+(s.attempt?'    当日该关第 '+s.attempt+' 次挑战':'    旧局次数未记录'),1010,41);
   text('本关有效用时 '+(s.ms/1000).toFixed(1)+' 秒（不含暂停）',1090,40);
   text('本关使用道具 '+Object.values(s.used).filter(Boolean).length+' 次'+(ok?'':'    剩余 '+left(s)+' 张'),1170,42);
   text(ok?'桂：高杉，我们终于赢了！':'桂：距离胜利只差一点了。',1320,46,green);
   text(ok?'高杉：仓库总算能清净几天了。':'高杉：你上次也是这么说的。',1400,46);
   text('《攘夷猫猫观察日记》',1580,38,green);
   const url=canvas.toDataURL('image/png');
   el('poster').src=url;el('download').href=url;el('report').showModal()
 }
 return {id,finish,init,reward}
})();
window.addEventListener('DOMContentLoaded',supply.init,{once:true});