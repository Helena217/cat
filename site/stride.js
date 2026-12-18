// Source-space hem contours. Only the original walk PNG is sampled.
const hems=[
 [[189,497,226,506,271,510],[287,508,320,509,357,508],[358,507,387,504,419,503],[421,502,462,497,490,480]],
 [[197,505,239,514,275,515],[290,511,327,514,363,514],[365,513,394,513,430,508],[432,508,478,502,504,485]]
];
function cut(img,legs){
  const sheet=()=>Object.assign(document.createElement('canvas'),{width:600,height:552});
  const body=sheet(),ctx=body.getContext('2d');ctx.drawImage(img,0,0);
  const feet=legs.map(([x,y,m,n,r,t])=>{
    const layer=sheet(),p=layer.getContext('2d');
    const path=new Path2D();
    path.moveTo(x,y);path.lineTo(m,n);path.lineTo(r,t);path.lineTo(r,552);path.lineTo(x,552);path.closePath();
    p.clip(path);p.drawImage(img,0,0);
    ctx.save();ctx.clip(path);ctx.clearRect(0,0,600,552);ctx.restore();
    return {layer,m,n};
  });
  return {body,feet};
}
function stride(node,c,state){
  const old=c.lastX,dx=c.x-old;c.lastX=c.x;
  const moving=state==='walk'&&!busy(c)&&Math.abs(dx)>.001&&Math.abs(dx)<world.gap*.25;
  if(moving)c.right=dx>0;
  if(world.scene?.type==='visit'&&world.scene.ready)c.right=world.scene.side>0;
  node.classList.toggle('turned',state==='walk'&&(world.scene?.type==='sulk'||world.scene?.type==='watch'?!!c.turn:!!c.right));
  node.classList.toggle('resting',!moving&&!busy(c));
  const img=node.querySelector('img');
  if(!moving||reduced.matches||!img.complete||!img.naturalWidth||!window.Path2D){
    node.classList.remove('stepping');return;
  }
  if(!node.rig){
    const canvas=document.createElement('canvas');canvas.width=600;canvas.height=552;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    node.rig={...cut(img,hems[nodes.indexOf(node)]),canvas,ctx};node.append(canvas);
  }
  const {body,feet,ctx}=node.rig;
  c.step=((c.step||0)+Math.abs(dx)/world.u*.036)%(2*Math.PI);
  ctx.clearRect(0,0,600,552);
  feet.forEach(({layer,m,n},i)=>{
    const phase=c.step+([0,3].includes(i)?0:Math.PI);
    ctx.save();ctx.translate(m,n-3-9*Math.max(0,Math.sin(phase)));
    ctx.rotate(-.23*Math.cos(phase));ctx.drawImage(layer,-m,-n);ctx.restore();
  });
  ctx.drawImage(body,0,0);node.classList.add('stepping');
}