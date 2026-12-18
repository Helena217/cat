// Combine two thin Mach-O executables and package the original art.
const fs=require('fs'),path=require('path'),assert=require('assert');
const work='build/mac',root=work+'/JouiCats.app/Contents';
for(const name of ['MacOS','Resources'])fs.mkdirSync(root+'/'+name,{recursive:true});
fs.copyFileSync('mac/Info.plist',root+'/Info.plist');
for(const name of fs.readdirSync('assets').filter(s=>s.endsWith('.png')))
    fs.copyFileSync('assets/'+name,root+'/Resources/'+name);
const slices=['x86_64','aarch64'].map(name=>fs.readFileSync(work+'/'+name));
const alignment=16384;
const round=n=>Math.ceil(n/alignment)*alignment;
const fat=Buffer.alloc(alignment+round(slices[0].length)+slices[1].length);
fat.writeUInt32BE(0xcafebabe,0);fat.writeUInt32BE(2,4);
let offset=alignment;
for(const [i,bin] of slices.entries()){
    assert.equal(bin.readUInt32LE(0),0xfeedfacf);
    assert.equal(bin.readUInt32LE(4),i?0x100000c:0x1000007);
    [bin.readUInt32LE(4),bin.readUInt32LE(8),offset,bin.length,14].forEach((v,j)=>fat.writeUInt32BE(v,8+20*i+4*j));
    bin.copy(fat,offset);offset+=round(bin.length);
}
fs.writeFileSync(root+'/MacOS/JouiCats',fat,{mode:0o755});
// Reuse the PNG layers of the project's multiresolution icon.
const ico=fs.readFileSync('assets/pair.ico'),blocks=[];
function chunk(kind,bytes){
    const b=Buffer.alloc(8);b.write(kind);b.writeUInt32BE(bytes.length+8,4);return Buffer.concat([b,bytes]);
}
for(let n=0;n<ico.readUInt16LE(4);n++){
    const p=6+16*n,size=ico[p]||256,off=ico.readUInt32LE(p+12);
    const png=ico.subarray(off,off+ico.readUInt32LE(p+8));
    assert.equal(png.toString('ascii',1,4),'PNG');
    for(const code of ({16:['icp4'],32:['icp5','ic11'],64:['icp6','ic12'],128:['ic07'],256:['ic08','ic13']})[size]||[])
        blocks.push(chunk(code,png));
}
assert.equal(blocks.length,8);
const icns=chunk('icns',Buffer.concat(blocks));
fs.writeFileSync(root+'/Resources/Pair.icns',icns);
fs.writeFileSync('mac/Pair.icns',icns);
console.log('Universal Mach-O bytes:',fat.length,'ICNS bytes:',icns.length);
