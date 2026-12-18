function nextDialogueLine(player,home=false){
  const row=player.queue.shift();
  if(row){
    player.speaker=row[0]==="桂"?0:1;
    const length=row.length-1;
    // Only shorten the wait before another home reply. Preserve game and closing durations.
    const duration=home&&player.queue.length
      ? 3+Math.max(0,length-12)*.18
      : 3+length*.105;
    player.until=player.now+Math.min(5,duration);
  }
  return row;
}
// All timers advance only when the page is visible.
class Diary {
  constructor(w){
    this.w=w;this.now=0;this.next=range(30,90);this.recent=[];
    this.options={chat:true,effects:true,light:'auto',year:0};
    this.clicks=[[],[]];this.held=[0,0];this.lastAction=[];
    this.sparkDelay=range(50,110);
  }
  clock(date=new Date()){
    const h=date.getHours(),o=this.options,w=this.w;
    w.light=o.light==='auto'?period(h):o.light;
    this.timed=w.light==='night'&&h<6?'late':w.light;
    w.energy=w.light==='night'?.72:w.light==='dawn'?.8+.1*(h>=6&&h<9?h-6:1):1;
    document.body.dataset.light=w.light;
    const f=o.effects?festival(date):'';
    const banner=el('festival');
    if(f!==w.fest){
      if(this.kind==='holiday')this.clear();
      this.closing=0;
      el('fire').classList.remove('burst');
      w.fest=f;document.body.dataset.fest=f;
      banner.hidden=!f;
      banner.firstChild.textContent=f==='spring'?'新春快乐':'新年快乐，观察员阁下！';
    }
    if(typeof season==='function')season(date);
    const y=date.getFullYear();
    if(f==='january'&&!w.cats.some(busy)&&!document.hidden){
      // 元旦零点单独保留。凌晨续接前晚，避免午夜刷新播放两遍。
      const evening=h>=20?date.getDate():h<6?date.getDate()-1:null;
      const nightKey=y*10+evening;
      const night=evening!==null&&o.januaryNight!==nightKey;
      if(!night&&o.year===y)return;
      o.year=y;
      if(night)o.januaryNight=nightKey;
      w.interrupt();w.summon();save();
      this.fire();
      if(!o.chat)return;
      if(!night){this.tell(holidayLines.january[0],'holiday');return}
      this.play(holidayLines.midnight,'holiday',()=>{
        banner.firstChild.textContent=holidayLines.closing;
        this.closing=6;
      });
    }
  }
  fire(){
    if(!this.w.fest||reduced.matches)return;
    const f=el('fire');f.classList.remove('burst');void f.offsetWidth;f.classList.add('burst');
  }
  clear(){
    if(this.kind==='requested')globalThis.jouiSound?.anniversary(false);
    el('bubble').hidden=true;this.kind=null;this.queue=[];this.end=null;
    this.w.greeting=false;
  }
  play(seq,kind,end){
    // A scheduled greeting can arrive while a conversation is still in progress.
    if(kind==='holiday'&&this.kind){
      this.waitingGreeting={seq,end};
      return;
    }
    this.clear();
    this.kind=kind;this.queue=seq.slice();this.end=end;
    this.w.greeting=kind==='holiday'||kind==='requested';
    this.show();
  }
  show(){
    const row=nextDialogueLine(this,true);
    if(!row){
      const cb=this.end;this.clear();if(cb)cb();return;
    }
    
    const bubble=el('bubble');
    bubble.textContent=row.slice(1);bubble.hidden=false;
    bubble.dataset.cat=this.speaker;
    
    this.measure();
  }
  measure(){
    if(!this.kind)return;
    const box=el('bubble');
    this.bw=box.offsetWidth;this.bh=box.offsetHeight;
    this.position();
  }
  position(){
    if(!this.kind)return;
    const w=this.w,c=w.cats[this.speaker],b=el('bubble');
    const left=clamp(c.x-this.bw/2,5,w.width-this.bw-5);
    const feet=c.y+(c.hop||0);
    let y=feet+w.u*(pose(c)==='held'?535:asleep(c)?340:420)+12;
    if(y+this.bh>w.height-6&&feet>this.bh+14)y=feet-this.bh-12;
    b.style.left=Math.round(left)+'px';
    b.style.bottom=Math.round(clamp(y,6,w.height-this.bh-6))+'px';
    b.style.setProperty('--tip',clamp(c.x-left,14,this.bw-14)+'px');
    b.classList.toggle('below',y<feet);
  }
  action(i,type){
    if(type==='click'||type==='wake'){
      const list=this.clicks[i]=this.clicks[i].filter(t=>this.now-t<1.8);
      if(list.push(this.now)>=3)type='repeat';
    }
    if(!this.options.chat)return;
    const token=i+type;
    if(this.lastAction[token]>this.now)return;
    this.lastAction[token]=this.now+2;
    const seq=type==='summon'?lines.action.summon.map((t,j)=>'桂高'[j]+t):['桂高'[i]+lines.action[type][i]];
    this.play(seq,'user');
  }
  requestTalk(){
    const w=this.w;
    if(w.cats.some(busy))return;
    const awake=[0,1].filter(i=>!asleep(w.cats[i]));
    if(!awake.length){this.play(['桂Zzz…','高Zzz…'],'requested');return}
    let pool;
    if(awake.length===1){
      const i=awake[0];
      pool=lines.solo[i].map(t=>['桂高'[i]+t]);
    }else{
      pool=w.days?.length?festivalPool(w):w.fest&&Math.random()<.25?holidayLines[w.fest]:
        Math.random()<.09?lines.rare:lines.pair;
    }
    const available=pool.filter(s=>!this.recent.includes(s[0]));
    this.tell(pick(available.length?available:pool.slice(0,1)),'requested');
  }
  random(){
    const w=this.w,[a,b]=w.cats;
    const awake=[0,1].filter(i=>!asleep(w.cats[i]));
    if(!awake.length||this.kind||w.cats.some(busy)||!this.options.chat)return;
    const night=w.light==='night';
    if(Math.random()>(night?.46:.82))return;
    const near=Math.abs(a.x-b.x)<w.gap*1.25;
    let pool,kind='normal';
    if(awake.length===2&&w.days?.length&&Math.random()<.44){pool=festivalPool(w);kind="holiday"}else if(awake.length===2&&w.fest&&Math.random()<.44){
      pool=holidayLines[w.fest];kind='holiday';
    }else if(awake.length===2&&Math.random()<.58){
      if(typeof anniversary==='function'&&anniversary(new Date(),true))return;
      pool=typeof mealTalk!=="undefined"&&Math.random()<.12?[mealTalk[2]]:Math.random()<(night||near?.091:.025)?lines.rare:lines.pair;
    }else{
      const i=pick(awake);
      pool=(Math.random()<.34?lines.timed[this.timed]:lines.solo)[i].map(t=>['桂高'[i]+t]);
    }
    const seq=pick(pool.filter(s=>!this.recent.includes(s[0])));
    if(!seq)return;
    this.tell(seq,kind);
  }
  tell(seq,kind){
    const w=this.w;
    this.recent.push(seq[0]);if(this.recent.length>6)this.recent.shift();
    this.play(seq,kind,()=>{
      if(seq===holidayLines.spring[3])this.fire();
      if(seq===holidayLines.spring[3]||seq===holidayLines.january[5])w.begin('walk');
    });
  }
  tick(dt){
    this.now+=dt;
    const w=this.w;
    if(this.closing>0&&(this.closing-=dt)<=0)el('festival').firstChild.textContent='新年快乐，观察员阁下！';
    if(w.fest&&(w.fest==='january'||w.light==='night')&&(this.sparkDelay-=dt)<=0){
      this.sparkDelay=range(70,145);this.fire();
    }
    w.cats.forEach((c,i)=>{
      if(c.drag){
        this.held[i]+=dt;
        if(this.held[i]>=5){this.action(i,'hold');this.held[i]=-Infinity}
      }else this.held[i]=0;
      if(c.landing&&!c.fall){c.landing=false;this.action(i,'drop')}
    });
    if(this.kind&&this.now>=this.until)this.show();
    if(this.kind==='normal'&&asleep(w.cats[this.speaker]))this.clear();
    if(!this.kind&&this.waitingGreeting){
      const {seq,end}=this.waitingGreeting;
      this.waitingGreeting=null;
      if(this.options.chat&&this.options.effects)this.play(seq,'holiday',end);
    }
    if(this.now>=this.next){this.next=this.now+range(30,90);this.random()}
    this.position();
  }
}