// 正月初一在公历中的年内序号，来自 .NET ChineseLunisolarCalendar。
// 以设备的年月日计算天数，避免午夜时区、夏令时和不同浏览器 ICU 数据差异。
const newYearDays=[50,39,29,47,35,25,44,33,22,41,30,49,37,26,45,34,23,42,32,51,39,28,47,36,24,44,33,23,41,30,48,37,26,45,35,24,42,31,50,39,27,46,36,25,44,33,22,41,29,48,37,27,45,34,24,43,31,49,39,28,46,36,25,44,33,21,40,30,48,37,27,46,34,23,42,31,49,38,28,47,36,25,44,33,51,40,29,48,37,27,46,35,23,41,31,50,38,28,47,36,24,43,32,22,40,29,49,38,26,45,34,23,41,31,50,39,28,47,36,25,43,32,22,41,29,48,37,26,44,34,23,42,31,50,39,28,46,35,24,43,32,22,41,30,48,37,26,45,33,23,42,32,50,39,28,46,35,24,43,33,21,40,29,48,36,26,45,34,23,42,31,50,38,27,46,36,24,43,33,22,40,29,48,37,26,45,34,24,41,30,49,38,27,46,36,25,43,32,21,40];
function festival(d){
  const y=d.getFullYear(),m=d.getMonth(),day=d.getDate();
  if(!m&&day<=3)return 'january';
  if(m>1)return '';
  let first=newYearDays[y-1901];
  if(!first){
    const fmt=new Intl.DateTimeFormat('en-u-ca-chinese',{month:'numeric',day:'numeric',timeZone:'Asia/Shanghai'});
    for(let i=21;i<=52;i++)if(fmt.format(Date.UTC(y,0,i,4))==='1/1'){first=i;break}
  }
  const offset=m*31+day-first;
  return offset>=-1&&offset<=6?'spring':'';
}
function period(hour){
  return hour<6?'night':hour<9?'dawn':hour<17?'day':hour<20?'dusk':'night';
}
const pick=list=>list[Math.floor(Math.random()*list.length)];
class Events extends World{
  constructor(){
    super();
    this.eventDelay=range(15,32);
    this.light='day';this.energy=1;
    this.cooldowns={};
  }
  interrupt(){
    if(this.scene?.cross){
      const [a,b]=this.cats;
      if(Math.abs(a.x-b.x)<this.gap)this.separate(a,b);
    }
    this.scene=null;this.eventDelay=range(15,35);
    this.stopVisit();
    for(const c of this.cats){c.turn=false;c.phase=0;c.hop=0}
  }
  begin(type){
    if(this.paused||!this.social||this.cats.some(busy))return false;
    const [a,b]=this.cats;
    if((type==='pass'||(type==='sulk'&&a.x<b.x))&&this.height<1000*this.u)return false;
    if(type==='guard'){
      if(asleep(a)===asleep(b))return false;
    }else if(type==='wake'){
      if(a.manual||b.manual||asleep(a)===asleep(b))return false;
    }else if(this.cats.some(asleep))return false;
    this.interrupt();
    const side=a.x<b.x?1:-1;
    this.scene={type,side,time:0,stay:range(3,7),limit:Math.max(14,this.width/60+5)};
    this.onScene?.(type);
    this.cooldowns[type]=range(65,140);
    for(const c of this.cats)c.wait=c.walk=0;
    if(type==='watch'){
      this.scene.ready=true;
      a.turn=side>0;
    }
    return true;
  }
  stepScene(dt){
    const s=this.scene,[a,b]=this.cats;
    const {type,side}=s;
    s.time+=dt;
    const finish=()=>{
      this.interrupt();
      for(const c of this.cats)c.wait=range(.5,2);
    };
    if(s.time>s.limit||this.paused||!this.social||this.cats.some(busy))return finish();
    const distance=(b.x-a.x)*side;
    if(type==='wake'){
      const sleeper=asleep(a)?a:b;
      sleeper.nap=Math.max(0,sleeper.nap-dt);
      if(!sleeper.nap)return finish();
    }
    if(!s.ready){
      let remaining=Math.max(0,distance-this.gap);
      const approach=(c,dir,speed)=>{
        const delta=Math.min(remaining,speed*dt);
        if(delta>0){c.x+=dir*delta;c.phase+=dt*9;remaining-=delta}
      };
      if(type==='wake'||type==='guard')approach(asleep(a)?b:a,asleep(a)?-side:side,85);
      else if(['wait','territory','visit'].includes(type))approach(a,side,83);
      else {approach(a,side,66);approach(b,-side,42)}
      if(remaining>.01)return;
      a.phase=b.phase=0;s.ready=true;s.time=0;s.limit=10;
      s.dir=a.x+b.x<this.width?1:-1;
      if(type==='sleep'){
        a.nap=b.nap=range(14,32);a.awake=b.awake=0;return finish();
      }
      if(type==='wake'){a.nap=b.nap=a.awake=b.awake=0}
      if(type==='sulk'||type==='pass'){
        // 高杉始终朝左。桂在右边时直接背对背，否则先错层走到另一侧。
        s.cross=type==='pass'||side>0;
        s.mid=(a.x+b.x)/2;

        if(type==='sulk')a.turn=true;
      }
      if(type==='cuddle'&&this.heartDelay<=0&&Math.random()<.22){
        this.heart=1.7;this.heartDelay=95;
      }
    }
    if(s.cross){
      const p=Math.min(1,s.time/2.3);
      a.x=s.mid-side*this.gap*.5*Math.cos(Math.PI*p);b.x=2*s.mid-a.x;
      a.hop=450*this.u*Math.sin(Math.PI*p);
      a.phase=b.phase=s.time*8;
      if(p===1){
        s.cross=false;a.hop=a.phase=b.phase=0;s.time=0;
        if(type==='pass'){
          finish();a.dir=side;b.dir=-side;a.walk=b.walk=3;a.wait=b.wait=0;
        }
      }
      return;
    }
    if(type==='chase'||type==='territory'){
      const distance=Math.min(118*dt,side>0?this.width-286*this.u-b.x:b.x-275*this.u);
      if(distance<=0||s.time>3)return finish();
      b.x+=side*distance;b.phase+=dt*12;
      if(type==='chase'){a.x+=side*distance*.94;a.phase+=dt*12}
      return;
    }
    if(type==='walk'){
      if(Math.min(a.x,b.x)<275*this.u+6)s.dir=1;
      if(Math.max(a.x,b.x)>this.width-286*this.u-6)s.dir=-1;
      for(const c of this.cats){c.x+=s.dir*43*dt;c.phase+=dt*9;this.bound(c)}
    }
    if(s.time>s.stay)finish();
  }
  advance(dt){
    if(this.scene){
      this.heart=Math.max(0,this.heart-dt);this.heartDelay-=dt;
      this.stepScene(dt);return;
    }
    super.advance(dt);
    if(this.paused||!this.social||this.cats.some(busy)||this.greeting)return;
    for(const key in this.cooldowns)this.cooldowns[key]-=dt;
    this.eventDelay-=dt*this.energy*(this.cats.every(c=>c.full===3)?1.45:1);
    if(this.eventDelay>0||this.visit)return;
    this.eventDelay=range(20,42);
    const [a,b]=this.cats;
    if(this.cats.some(asleep)){
      if(Math.random()<.33&&! (this.cooldowns.wake>0))this.begin('wake');
      else if(!(this.cooldowns.guard>0))this.begin('guard');
      return;
    }
    const options=['chase','visit','territory','walk','wait','sleep','pass','sulk','watch','idle','cuddle'];
    if(this.light==='dusk')options.push('walk','walk');
    if(this.light==='night'||this.fest==='spring')options.push('sleep','sleep','sleep');
    if(a.x>b.x)options.push('sulk');
    const choice=pick(options.filter(t=>!(this.cooldowns[t]>0)));
    if(choice)this.begin(choice);
  }
}