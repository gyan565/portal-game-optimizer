
const test=require('node:test');const assert=require('node:assert');
const O=require('../src/optimizer.js');
test('inlines css/js/img',()=>{const html='<link rel="stylesheet" href="s.css"><script src="g.js"></script><img src="a.png">';
 const r=O.optimize(html,{'s.css':{text:'body{ color : red ; }'},'g.js':{text:'// hi\nconsole.log(1)'},'a.png':{dataUri:'data:image/png;base64,AA=='}});
 assert.match(r.html,/<style>body\{color:red\}<\/style>/);assert.match(r.html,/console\.log\(1\)/);assert.match(r.html,/data:image\/png/);assert.strictEqual(r.stats.inlined,3);});
test('css url + glb string inlined',()=>{const r=O.optimize('<link rel="stylesheet" href="s.css"><script>load("m.glb")</script>',
 {'s.css':{text:'a{background:url(bg.png)}'},'bg.png':{dataUri:'data:image/png;base64,BB'},'m.glb':{dataUri:'data:model/gltf-binary;base64,CC'}});
 assert.match(r.html,/url\(data:image\/png/);assert.match(r.html,/data:model\/gltf-binary/);});
test('external + missing reported',()=>{const r=O.optimize('<script src="https://x.com/a.js"></script><img src="no.png">',{});
 assert.strictEqual(r.stats.external.length,1);assert.ok(r.stats.missing.includes('no.png'));});
test('minify html keeps content',()=>{assert.strictEqual(O.minifyHtml('<div>  <p>hi there</p>  </div><!--x-->'),'<div><p>hi there</p></div>');});
test('compliance sdk + size',()=>{const c=O.compliance('<script>PokiSDK.init()</script>',5*1048576);
 assert.ok(c.find(x=>x.name==='Poki SDK').ok);assert.ok(c.find(x=>x.name.startsWith('Size')).ok);
 const big=O.compliance('',80*1048576);assert.ok(!big.find(x=>x.name.startsWith('Size')).ok);});

test('official SDK URLs allowed, other external still flagged',()=>{
 const html='<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script><script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script><script src="https://evil.example.com/x.js"></script>';
 const r=O.optimize(html,{});
 assert.strictEqual(r.stats.allowedSdk.length,2);assert.deepStrictEqual(r.stats.external,['https://evil.example.com/x.js']);
 const c=O.compliance(html,1024);const ext=c.find(x=>x.name==='External requests');
 assert.strictEqual(ext.ok,false);assert.match(ext.detail,/1 external/);
 const okOnly=O.compliance('<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>',1024);
 const ext2=okOnly.find(x=>x.name==='External requests');
 assert.strictEqual(ext2.ok,true);assert.strictEqual(ext2.detail,'Official SDK URL — allowed');
 assert.ok(O.isOfficialSdkUrl('https://sdk.crazygames.com/crazygames-sdk-v3.js'));
 assert.ok(!O.isOfficialSdkUrl('https://poki.com.evil.example.com/x.js'));
 assert.ok(!O.isOfficialSdkUrl('https://evilpoki.com/x.js'));
});

test('minify never touches script/pre/css-string content',()=>{
 assert.strictEqual(O.minifyHtml('<pre> a  b </pre><p> x </p>'),'<pre> a  b </pre><p> x </p>');
 assert.match(O.minifyHtml('<script>let s="a  >  <  b";</script>'),/a  >  <  b/);
 assert.match(O.minifyCss('a{content:"x  /*y*/  z";width:calc(100% - 10px)}'),/content:"x  \/\*y\*\/  z"/);
 assert.match(O.minifyCss('a{width:calc(100% - 10px)}'),/calc\(100% - 10px\)/);
 assert.match(O.minifyCss('@media screen and (max-width:600px){a{color:red}}'),/and \(max-width:600px\)/);
 assert.match(O.minifyJs('let t=`a\n// keep\n`;'),/\/\/ keep/);
});
test('duplicate basename is ambiguous, exact path wins',()=>{
 const files={'g/assets/a.png':{dataUri:'data:image/png;base64,AA'},'h/a.png':{dataUri:'data:image/png;base64,BB'}};
 const exact=O.optimize('<img src="assets/a.png">',files);
 assert.match(exact.html,/base64,AA/);
 const amb=O.optimize('<img src="a.png">',files);
 assert.strictEqual(amb.stats.inlined,0);assert.ok(amb.stats.ambiguous.includes('a.png'));
});
test('srcset, css @import, favicon, module script',()=>{
 const r=O.optimize('<link rel="icon" href="f.png"><img srcset="a.png 1x, b.png 2x"><link rel="stylesheet" href="s.css"><script type="module" src="m.js"></script>',
 {'f.png':{dataUri:'data:image/png;base64,F'},'a.png':{dataUri:'data:image/png;base64,A'},'b.png':{dataUri:'data:image/png;base64,B'},
  's.css':{text:'@import "base.css"; a{color:red}'},'base.css':{text:'b{margin:0}'},'m.js':{text:'console.log(1)'}});
 assert.match(r.html,/base64,F/);assert.match(r.html,/base64,A 1x/);assert.match(r.html,/b\{margin:0\}/);
 assert.match(r.html,/<script type="module">console\.log\(1\)<\/script>/);
});
test('asset strings only inside script, missing reported',()=>{
 const r=O.optimize('<p>bg.png</p><script>load("bg.png");load("no.glb")</script>',{'bg.png':{dataUri:'data:image/png;base64,AA'}});
 assert.match(r.html,/<p>bg\.png<\/p>/);assert.ok(r.stats.missing.includes('no.glb'));
});
test('empty and broken input do not crash',()=>{
 assert.strictEqual(O.optimize('',{}).html,'');
 assert.strictEqual(O.optimize(null,null).html,'');
 assert.ok(O.compliance('',0).length>=5);
 assert.strictEqual(O.mimeFor('model.GLB'),'model/gltf-binary');
 assert.strictEqual(O.mimeFor('x.unknownext'),'application/octet-stream');
});
test('compliance catches fetch/import external',()=>{
 const c=O.compliance('<script>fetch("https://api.example.com/x")</script>',1024);
 assert.strictEqual(c.find(x=>x.name==='External requests').ok,false);
});
