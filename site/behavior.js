// v0.9.2 的行为模型。坐标原点在活动区左下角，时间单位为秒。
const range = (a,b) => a + Math.random()*(b-a);
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
const asleep = c => c.manual || c.nap>0;
const busy = c => c.press || c.drag || c.fall;
const pose = c => c.drag || c.fall ? 'held' : asleep(c) ? 'sleep' : 'walk';

class World {
  constructor(){
    this.cats = ['katsura','takasugi'].map((name,i)=>({
      name,x:i?.64:.36,y:0,dir:i?-1:1,speed:0,walk:i?0:range(4,7),
      wait:i?range(1,4):0,nap:0,manual:false,awake:0,phase:0
    }));
    this.width=1;
    this.size=1;
    this.social=true;
    this.paused=false;
    this.visit=this.heart=this.heartDelay=0;
    this.followAt=12;
    this.meetingAt=4;
  }
  bound(c){
    c.x=clamp(c.x,275*this.u,this.width-286*this.u);
    c.y=c.drag||c.fall ? clamp(c.y,0,this.height-540*this.u) : 0;
  }
  separate(a,b){
    const side=a.x<b.x?-1:1;
    const place=(c,x)=>{c.x=x;this.bound(c)};
    place(a,b.x+side*this.gap);
    if(Math.abs(a.x-b.x)<this.gap*.96) place(a,b.x-side*this.gap);
    if(Math.abs(a.x-b.x)<this.gap*.96) place(b,a.x+side*this.gap);
  }
  layout(width,height){
    if(!width||!height)return;
    const ratio=width/this.width;
    this.width=width;
    this.height=height;
    // 在窄屏上也给三个尺寸留下差别以及足够的行走空间。
    this.u=Math.min([.26,.37,.5][this.size],width/[2050,1580,1250][this.size],height/[1050,840,620][this.size]);
    this.gap=472*this.u;
    for(const c of this.cats){c.x*=ratio;this.bound(c)}
    const [a,b]=this.cats;
    if(!busy(a)&&!busy(b)&&Math.abs(a.x-b.x)<this.gap*.96)this.separate(a,b);
  }
  stopVisit(){
    this.visit=this.heart=0;
    this.followAt=range(10,28);
  }
  summon(){
    if(this.cats.some(c=>c.press))return;
    this.stopVisit();
    this.meetingAt=1;
    this.cats.forEach((c,i)=>{
      c.speed=c.walk=c.phase=0;
      c.wait=6;c.fall=false;c.x=this.width/2+(i-.5)*this.gap;
      this.bound(c);
    });
  }
  release(c,cancel=false){
    if(!c.press)return;
    c.press=null;
    if(c.drag){c.drag=false;c.fall=true}
    else if(!cancel)c.manual=!asleep(c);
    else return;
    c.speed=c.walk=c.nap=c.wait=c.awake=c.phase=0;
    this.stopVisit();
  }
  move(i,dt){
    const c=this.cats[i], other=this.cats[1-i], active=i===0;
    if(c.press||c.drag)return;
    if(c.fall){
      c.speed+=1920*dt;c.y-=c.speed*dt;
      if(c.y<=0){
        c.fall=false;c.y=0;c.wait=.45;
        if(!busy(other)&&Math.abs(c.x-other.x)<this.gap*.96)this.separate(c,other);
      }
      return;
    }
    if(c.manual)return;
    if(c.nap>0){
      c.nap=Math.max(0,c.nap-dt);
      if(!c.nap)c.wait=c.awake=0;
      return;
    }
    if(this.paused)return;
    c.awake+=dt;
    const following=active&&this.visit>0&&!busy(other);
    if(following){c.dir=c.x<other.x?1:-1;c.wait=0;c.walk=.4}
    if(c.wait>0){c.wait-=dt;return}
    if(c.walk<=0){
      if(c.awake>(active?55:32)&&Math.random()<(active?.18:.38)*(this.light==="night"?1.65:1)){
        c.nap=range(12,active?25:40);c.phase=0;return;
      }
      c.dir=Math.random()<.5?1:-1;
      c.walk=active?range(3,8):range(2,5);
    }
    let goal=c.x+c.dir*dt*(following?87:active?56:34)*(this.energy||1);
    const blocked=!other.drag&&!other.fall&&(other.x-c.x)*c.dir>=0&&(other.x-goal)*c.dir<this.gap;
    if(blocked)goal=other.x-c.dir*this.gap;
    c.x=goal;this.bound(c);c.walk-=dt;c.phase+=dt*9;
    if(blocked||goal!==c.x||c.walk<=0){
      c.dir*=-1;c.walk=c.phase=0;c.wait=active?range(1,3):range(3,8);
    }
  }
  advance(dt){
    const [k,t]=this.cats;
    this.heart=Math.max(0,this.heart-dt);this.heartDelay-=dt;
    const skip=()=>this.greeting||this.paused||!this.social||busy(k)||busy(t);
    if(skip())this.visit=0;
    this.move(1,dt);this.move(0,dt);
    if(skip())return;
    this.visit=Math.max(0,this.visit-dt);this.followAt-=dt;this.meetingAt-=dt;
    const d=Math.abs(k.x-t.x);
    if(this.followAt<=0){
      this.followAt=range(18,42);
      if(!asleep(k)&&d>this.gap*1.18&&Math.random()<(asleep(t)?.8:.4))this.visit=range(12,22);
    }
    if(d>this.gap*1.04||asleep(k))return;
    const arrived=this.visit>0;
    this.visit=0;
    if(this.meetingAt>0&&!arrived)return;
    this.meetingAt=range(24,48);
    if(Math.random()<(asleep(t)?.72:this.light==="night"?.58:.35)){
      const nap=range(14,32);
      for(const c of this.cats)if(!c.manual){c.nap=nap;c.awake=c.walk=c.phase=0}
      if(this.heartDelay<=0&&Math.random()<.24){this.heart=1.7;this.heartDelay=95}
    }else if(arrived){k.walk=k.phase=0;k.wait=range(4,10)}
  }
}
