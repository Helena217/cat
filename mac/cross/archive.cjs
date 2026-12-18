// ZIP with UTF-8 file names and the POSIX execute bit that Finder needs.
const fs=require('fs'),path=require('path'),assert=require('assert').strict,z=require('node:zlib');
const app='build/mac/JouiCats.app/Contents',dir='Mac版/攘夷猫猫观察日记.app/Contents/';
const files=[];
const add=(name,bytes,mode=0o100644)=>files.push({name,bytes,mode});
const win=fs.readFileSync('tools/安装版说明.txt','utf8').replace(/^\uFEFF/,'').trim();
const intro='攘夷猫猫观察日记   ·   Windows / Mac 试用版\r\n\r\n'+
    'Windows 10 / 11　请解压后运行 Setup.exe，具体步骤见下方。\r\n'+
    'macOS 13 及以上　请打开「Mac版」文件夹，先看「试用说明.txt」。\r\n'+
    'Mac 版尚未在 Mac 实机验证，只有本地测试签名，未经苹果公证。\r\n'+
    '请直接转发原始 ZIP，避免重新打包丢失 Mac 应用运行权限。\r\n\r\n';
add('使用说明.txt',Buffer.from('\uFEFF'+intro+win+'\r\n'));
add('Setup.exe',fs.readFileSync('release/Setup.exe'));
add('Mac版/试用说明.txt',fs.readFileSync('mac/试用说明.txt'));
for(const f of ['Info.plist','MacOS/JouiCats','_CodeSignature/CodeResources',
    ...fs.readdirSync(app+'/Resources').sort().map(n=>'Resources/'+n)])
    add(dir+f,fs.readFileSync(path.join(app,f)),f==='MacOS/JouiCats'?0o100755:0o100644);
if(process.argv.includes('--mac-only')){
    files.splice(0,2);
    for(const file of files)file.name=file.name.replace(/^Mac版\//,'');
}
const chunks=[],index=[];let offset=0;
const now=new Date(),date=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
const time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
for(const {name,bytes,mode} of files){
    const n=Buffer.from(name),def=z.deflateRawSync(bytes,{level:9});
    const l=Buffer.alloc(30),c=Buffer.alloc(46);
    l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt16LE(0x800,6);
    l.writeUInt16LE(8,8);l.writeUInt16LE(time,10);l.writeUInt16LE(date,12);
    l.writeUInt32LE(z.crc32(bytes),14);l.writeUInt32LE(def.length,18);
    l.writeUInt32LE(bytes.length,22);l.writeUInt16LE(n.length,26);
    c.writeUInt32LE(0x02014b50);c.writeUInt16LE(0x314,4);l.copy(c,6,4);
    c.writeUInt32LE(mode*65536,38);c.writeUInt32LE(offset,42);
    chunks.push(l,n,def);index.push(c,n);offset+=l.length+n.length+def.length;
}
const central=Buffer.concat(index),e=Buffer.alloc(22);
e.writeUInt32LE(0x06054b50);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);
e.writeUInt32LE(central.length,12);e.writeUInt32LE(offset,16);
assert.equal(files.length,process.argv.includes('--mac-only')?12:14);
const out=process.argv[2]||'build/mac/combined.zip';
fs.writeFileSync(out,Buffer.concat([...chunks,central,e]));
console.log('Packaged',files.length,'files in',out);
