// Read back an ad-hoc signed app. Structural checks, not a macOS launch or trust assessment.
const fs=require('fs'),assert=require('assert').strict,crypto=require('crypto');
const root=(process.argv[2]||'build/mac/JouiCats.app')+'/Contents/';
const read=p=>fs.readFileSync(root+p),sha=b=>crypto.createHash('sha256').update(b).digest();
const info=read('Info.plist'),resources=read('_CodeSignature/CodeResources');
const sealed=resources.toString().split('<key>files2</key>')[1];
assert(info.toString().includes('<string>JouiCats</string>'));
let checked=0;
for(const m of sealed.matchAll(/<key>(Resources\/[^<]+)<\/key>\s*<dict>\s*<key>hash2<\/key>\s*<data>\s*(\S+)\s*<\/data>/g)){
    const data=read(m[1]);assert.equal(sha(data).toString('base64'),m[2],m[1]);
    if(m[1].endsWith('.png'))assert(read(m[1]).equals(fs.readFileSync('assets/'+m[1].split('/')[1])));
    checked++;
}
assert.equal(checked,8);console.log('8 sealed resources including 7 original PNGs');
const fat=read('MacOS/JouiCats');assert.equal(fat.readUInt32BE(),0xcafebabe);assert.equal(fat.readUInt32BE(4),2);
for(let i=0;i<2;i++){
    const p=8+20*i,off=fat.readUInt32BE(p+8),len=fat.readUInt32BE(p+12);
    assert.equal(off%16384,0);
    const b=fat.subarray(off,off+len),u=x=>b.readUInt32LE(x);
    assert.equal(b.length,len);assert.equal(u(0),0xfeedfacf);
    assert.equal(u(4),fat.readUInt32BE(p));assert.equal(u(4),i?0x100000c:0x1000007);
    assert.equal(u(12),2);
    let q=32, sig,entry=0,platform=0;const libs=[];
    for(let j=0;j<u(16);j++){
        const cmd=u(q);
        if(cmd===12)libs.push(b.toString('utf8',q+u(q+8),b.indexOf(0,q+u(q+8))));
        if(cmd===50){platform=u(q+8);assert.equal(u(q+12),13<<16);}
        if(cmd===0x80000028)entry=u(q+8);
        if(cmd===29){sig=u(q+8);assert.equal(sig+u(q+12),len);}
        q+=u(q+4);
    }
    assert.equal(q,32+u(20));assert.equal(platform,1);assert(entry>0&&entry<sig);
    assert(libs.every(lib=>lib.startsWith('/System/Library/')||lib.startsWith('/usr/lib/')));
    for(const [fw,version] of Object.entries({AppKit:'C',Foundation:'C',ServiceManagement:'A',CoreFoundation:'A'})){
        const expected='/System/Library/Frameworks/'+fw+'.framework/Versions/'+version+'/'+fw;
        assert(libs.includes(expected),'Wrong framework path: expected '+expected);
    }
    console.log('Checked framework paths:',libs.join(', '));
    const s=b.subarray(sig),be=x=>s.readUInt32BE(x);assert.equal(be(0),0xfade0cc0);
    const slots={};for(let j=0;j<be(8);j++){
        let a=be(16+j*8);slots[be(12+j*8)]=s.subarray(a,a+be(a+4));
    }
    const cd=slots[0],v=k=>cd.readUInt32BE(k);
    assert.equal(v(0),0xfade0c02);assert(v(12)&2);assert.equal(v(32),sig);
    assert.equal(cd[36],32);assert.equal(cd[37],2);
    assert.equal(cd.toString('utf8',v(20),cd.indexOf(0,v(20))),'org.jouicats.diary');
    const step=1<<cd[39],hashAt=j=>cd.subarray(v(16)+j*32,v(16)+(j+1)*32);
    assert.equal(v(28),Math.ceil(sig/step));
    for(let j=0;j<v(28);j++)assert(hashAt(j).equals(sha(b.subarray(j*step,Math.min(sig,(j+1)*step)))),'page '+j);
    [info,slots[2],resources].forEach((data,k)=>assert(hashAt(-1-k).equals(sha(data)),'special slot '+k));
    console.log(i?'arm64':'x86_64','macOS 13+, entry',entry,'code page hashes',v(28),'and three special slots OK');
}
