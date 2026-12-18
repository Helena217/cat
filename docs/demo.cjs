// Node 22+. Create a disposable, isolated source tree. No network access.
const fs = require('node:fs');
const path = require('node:path');
const {crc32, deflateSync} = require('node:zlib');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'build', 'demo');
if (typeof crc32 !== 'function') throw Error('Node 22+ required');
if (fs.existsSync(out)) throw Error('build/demo already exists. Use another clean checkout.');
function put(file, bytes) {
  const dest = path.join(out, file);
  fs.mkdirSync(path.dirname(dest), {recursive:true});
  fs.writeFileSync(dest, bytes, {flag:'wx'});
}
for (const dir of ['site','src','mac']) {
  for (const name of fs.readdirSync(path.join(root,dir), {withFileTypes:true})) {
    if (name.isFile() && /\.(js|webmanifest|css|html|svg|cs|manifest|sh|m|h|c|plist)$/.test(name.name))
      put(dir+'/'+name.name,fs.readFileSync(path.join(root,dir,name.name)));
  }
}
function u32(n) {
  const b=Buffer.alloc(4); b.writeUInt32BE(n); return b;
}
function chunk(type, bytes) {
  const body=Buffer.concat([Buffer.from(type),bytes]);
  return Buffer.concat([u32(bytes.length),body,u32(crc32(body))]);
}
// Test markers only. Shape denotes pose, color denotes identity.
function marker(color,w=600,h=552,pose='walk') {
  const pixels=Buffer.alloc((4*w+1)*h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const a=(x/w-.5)/.32,b=(y/h-.55)/.37;
    const inside=pose==='held'?Math.abs(a)+Math.abs(b)<1:
      pose==='sleep'?Math.abs(a)<1 && b>.36 && b<1:a*a+b*b<1;
    if(inside)pixels.writeUInt32BE(color,y*(4*w+1)+1+x*4);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([u32(w),u32(h),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}
for(const [name,color] of [['katsura',0x418873ff],['takasugi',0x85579eff]]) {
  for(const pose of ['walk','sleep','held']){
    const file='assets/'+name+'-'+pose+'.png';
    const data=marker(color,600,552,pose);
    put(file,data); put('site/'+file,data);
  }
}
for(const prefix of ['','site/'])put(prefix+'assets/together.png', marker(0x675d92ff));
for(const [name,color] of Object.entries({justaway:0xd34a39ff,elizabeth:0xdbaa38ff,milk:0x5593c4ff,umbrella:0xde7197ff}))
  put('site/assets/'+name+'.png',marker(color,128,128,'held'));
for(const n of [180,192,512])put('site/icons/'+n+'.png',marker(0x418873ff,n,n));
const icon=marker(0x85579eff,512,512);
put('mac/Pair.icns',Buffer.concat([Buffer.from('icns'),u32(icon.length+16),Buffer.from('ic09'),u32(icon.length+8),icon]));
console.log('Demo source ready in build/demo. Music, report photo and offline install require additional assets.');
