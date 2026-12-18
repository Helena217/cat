// One context, one looping buffer. Serialize decoding so rapid scene changes cannot stack tracks.
(() => {
  const $=id=>document.getElementById(id);
  const key='joui.sound.v1', options={music:false,fx:false,musicLevel:24,fxLevel:40};
  let saved;
  try { saved=JSON.parse(localStorage.getItem(key)) } catch {}
  let ctx,bed,bus,source,current='',wanted='',loading=false,special=false,last=-1;
  const status=$('soundStatus');
  const desired=()=>!options.music?'':$('arcade').open?'michikusa':special?'sakuya3':
    document.body.dataset.light==='night'?'shizima4':'michikusa3';
  function volume(node,value,tau=.035){
    node.gain.setTargetAtTime(value,ctx.currentTime,tau);
  }
  async function sync(){
    wanted=desired();
    if(!ctx||document.hidden||loading||current===wanted)return;
    loading=true;
    try {
      while(current!==wanted&&!document.hidden){
        if(source){
          volume(bed,0,.055);
          await new Promise(resolve=>setTimeout(resolve,320));
          if(current===wanted){volume(bed,options.musicLevel/100,.1);break}
          source.stop();source.disconnect();source=null;current='';
        }
        const name=wanted;
        if(!name)break;
        const response=await fetch('./assets/'+name+'.mp3');
        if(!response.ok)throw Error();
        const bytes=await response.arrayBuffer();
        const decoded=await new Promise((ok,fail)=>ctx.decodeAudioData(bytes,ok,fail));
        if(name!==wanted||document.hidden)continue;
        source=ctx.createBufferSource();
        source.buffer=decoded;source.loop=true;source.connect(bed);
        bed.gain.cancelScheduledValues(ctx.currentTime);
        bed.gain.setValueAtTime(0,ctx.currentTime);
        source.start();current=name;
        volume(bed,options.musicLevel/100,.105);
        status.textContent='';
      }
    } catch {status.textContent='音乐暂未加载，联网后轻点页面重试。'}
    finally {loading=false}
  }
  function unlock(){
    if(document.hidden||(!options.music&&!options.fx))return;
    try {
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        bed=ctx.createGain();bus=ctx.createGain();
        bed.connect(ctx.destination);bus.connect(ctx.destination);
        bus.gain.value=options.fx?options.fxLevel/100:0;
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{status.textContent='轻点页面恢复声音。'});
      sync();
    }catch {status.textContent='浏览器暂时无法播放声音。'}
  }
  for(const id of Object.keys(options)){
    const control=$(id),toggle=control.type==='checkbox';
    if(typeof saved?.[id]===typeof options[id])options[id]=toggle?saved[id]:Math.max(0,Math.min(100,saved[id]));
    control[toggle?'checked':'value']=options[id];
    control.oninput=()=>{
      options[id]=toggle?control.checked:+control.value;
      try {localStorage.setItem(key,JSON.stringify(options))}catch {status.textContent='声音设置仅本次有效。'}
      unlock();
      if(!ctx||!bus)return;
      volume(bus,options.fx?options.fxLevel/100:0);
      if(id==='musicLevel'&&current===desired())volume(bed,options.musicLevel/100);
      sync();
      if(id==='fx'&&options.fx)effect('merge');
    };
  }
  for(const event of ['click','touchend','keydown','pointerdown'])document.addEventListener(event,e=>{if(e.isTrusted)unlock()},true);
  const pause=()=>{if(ctx)ctx.suspend().catch(()=>{})};
  function restore(){if(ctx){unlock();sync()}}
  document.addEventListener('visibilitychange',()=>document.hidden?pause():restore());
  window.addEventListener('pagehide',pause);window.addEventListener('pageshow',restore);
  const observer=new MutationObserver(sync);
  observer.observe(document.body,{attributes:true,attributeFilter:['data-light']});
  observer.observe($('arcade'),{attributes:true,attributeFilter:['open']});
  const notes={
    slide:[262],merge:[330,494],bonus:[392,494,587,784],
    hit:[523,659],oops:[294,196],open:[349],flag:[392,523],
    boom:[175,131,98],win:[330,392,494,659],take:[440],
    clear:[494,587,740],warn:[330,294],loss:[294,247,196]
  };
  function effect(name){
    if(!options.fx||!ctx||document.hidden||!options.fxLevel)return;
    const t=ctx.currentTime;
    if(t-last<.08&&['slide','take','open','hit'].includes(name))return;
    last=t;
    notes[name].forEach((hz,i)=>{
      const osc=ctx.createOscillator(),env=ctx.createGain(),start=t+i*.082;
      osc.frequency.value=hz;
      env.gain.setValueAtTime(0,start);
      env.gain.linearRampToValueAtTime(.115,start+.012);
      env.gain.exponentialRampToValueAtTime(.0001,start+.22);
      osc.connect(env);env.connect(bus);osc.start(start);osc.stop(start+.23);
    });
  }
  window.jouiSound={effect,anniversary(on){special=on;sync()}};
})();