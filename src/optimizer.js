(function(root,factory){if(typeof module==="object"&&module.exports){module.exports=factory();}else{root.PortalGameOptimizer=factory();}})(typeof self!=="undefined"?self:this,function(){
"use strict";
var MIME={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",webp:"image/webp",avif:"image/avif",svg:"image/svg+xml",ico:"image/x-icon",mp3:"audio/mpeg",wav:"audio/wav",ogg:"audio/ogg",m4a:"audio/mp4",mp4:"video/mp4",webm:"video/webm",glb:"model/gltf-binary",gltf:"model/gltf+json",json:"application/json",css:"text/css",js:"text/javascript",mjs:"text/javascript",wasm:"application/wasm",ttf:"font/ttf",otf:"font/otf",woff:"font/woff",woff2:"font/woff2",txt:"text/plain"};
function mimeFor(name){var e=String(name||"").split(/[?#]/)[0].split(".").pop().toLowerCase();return MIME[e]||"application/octet-stream";}
function isOfficialSdkUrl(url){var m=/^https?:\/\/([^\/?#]+)/i.exec(String(url||""));if(!m)return false;var h=m[1].toLowerCase().split("@").pop().split(":")[0];return h==="poki.com"||h==="crazygames.com"||/\.poki\.com$/.test(h)||/\.crazygames\.com$/.test(h);}
function noteExternal(stats,ref){if(isOfficialSdkUrl(ref))stats.allowedSdk.push(ref);else stats.external.push(ref);}
function baseName(p){return String(p).replace(/\\/g,"/").split("/").pop();}
function norm(p){
 var s=String(p||"").replace(/\\/g,"/").split("?")[0].split("#")[0];
 try{s=decodeURIComponent(s);}catch(e){}
 s=s.replace(/^\//,"");
 var parts=[],seg=s.split("/");
 for(var i=0;i<seg.length;i++){var x=seg[i];if(x===""||x===".")continue;if(x===".."){parts.pop();}else parts.push(x);}
 return parts.join("/");
}
function lookup(files,ref,stats){
 var r=norm(ref);if(!r)return null;
 if(Object.prototype.hasOwnProperty.call(files,r))return files[r];
 // suffix match: ref "assets/a.png" vs key "mygame/assets/a.png"
 var suffix=[],keys=Object.keys(files),i,k;
 for(i=0;i<keys.length;i++){k=norm(keys[i]);if(k===r||k.slice(-(r.length+1))==="/"+r)suffix.push(keys[i]);}
 if(suffix.length===1)return files[suffix[0]];
 if(suffix.length>1){if(stats)stats.ambiguous.push(ref);return null;}
 var b=baseName(r),matches=[];
 for(i=0;i<keys.length;i++){if(baseName(keys[i])===b)matches.push(keys[i]);}
 if(matches.length===1)return files[matches[0]];
 if(matches.length>1&&stats)stats.ambiguous.push(ref);
 return null;
}
// --- safe minifiers: never touch string / template / regex-sensitive content ---
function minifyCss(css){
 var out="",i=0,n=css.length;
 while(i<n){
  var c=css[i];
  if(c==="/"&&css[i+1]==="*"){var e=css.indexOf("*/",i+2);i=e<0?n:e+2;continue;}
  if(c==='"'||c==="'"){var j=i+1;while(j<n&&css[j]!==c){if(css[j]==="\\")j++;j++;}out+=css.slice(i,Math.min(j+1,n));i=j+1;continue;}
  if(/\s/.test(c)){var k=i;while(k<n&&/\s/.test(css[k]))k++;
   var prev=out.slice(-1),next=css[k]||"";
   // keep a space where removing it could change meaning (calc(), descendants, media queries)
   if(prev&&next&&!/[{}:;,>(]/.test(prev)&&!/[{}:;,>)]/.test(next))out+=" ";
   i=k;continue;}
  out+=c;i++;
 }
 return out.replace(/;}/g,"}").trim();
}
function minifyJs(js){
 // Only collapse 3+ blank lines and trim trailing spaces, outside template literals.
 // Comment stripping is unsafe without a real parser (strings/regex), so we don't.
 var lines=String(js).split("\n"),out=[],inTpl=false,blank=0;
 for(var li=0;li<lines.length;li++){
  var line=lines[li];
  if(!inTpl&&line.trim()===""){blank++;if(blank<=1)out.push("");continue;}
  blank=0;out.push(inTpl?line:line.replace(/[ \t]+$/,""));
  // track template literal state (approx: ignore ${} nesting)
  for(var i=0;i<line.length;i++){var c=line[i];
   if(c==="\\"){i++;continue;}
   if(c==="`")inTpl=!inTpl;
   else if(!inTpl&&(c==='"'||c==="'")){var q=c;i++;while(i<line.length&&line[i]!==q){if(line[i]==="\\")i++;i++;}}
   else if(!inTpl&&c==="/"&&line[i+1]==="/")break;
  }
 }
 return out.join("\n").trim();
}
function minifyHtml(html){
 // Protect script/style/pre/textarea content completely.
 var blocks=[];
 var tmp=String(html).replace(/<(script|style|pre|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,function(m){blocks.push(m);return "\u0001"+(blocks.length-1)+"\u0001";});
 tmp=tmp.replace(/<!--(?!\[if)[\s\S]*?-->/g,"").replace(/>\s+</g,"><").replace(/[ \t]{2,}/g," ");
 tmp=tmp.replace(/\u0001(\d+)\u0001/g,function(m,i){return blocks[+i];});
 return tmp.trim();
}
function inlineCssUrls(css,files,stats,depth){
 depth=depth||0;
 var out=css.replace(/@import\s+(?:url\(\s*)?['"]([^'")]+)['"]\s*\)?\s*;/gi,function(m,ref){
  if(/^(data:|https?:)/i.test(ref)){if(/^https?:/i.test(ref))noteExternal(stats,ref);return m;}
  var f=lookup(files,ref,stats);
  if(f&&f.text!=null&&depth<5){stats.inlined++;return inlineCssUrls(minifyCss(f.text),files,stats,depth+1);}
  stats.missing.push(ref);return m;
 });
 return out.replace(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g,function(m,ref){
  ref=ref.trim();
  if(/^(data:|#)/i.test(ref))return m;
  if(/^https?:/i.test(ref)){noteExternal(stats,ref);return m;}
  var f=lookup(files,ref,stats);if(f&&f.dataUri){stats.inlined++;return "url("+f.dataUri+")";}
  stats.missing.push(ref);return m;
 });
}
var ASSET_RE=/\.(png|jpe?g|gif|webp|avif|svg|ico|mp3|wav|ogg|m4a|mp4|webm|glb|gltf|wasm|ttf|otf|woff2?)$/i;
function optimize(html,files,opts){
 opts=opts||{};files=files||{};
 var stats={inlined:0,missing:[],external:[],allowedSdk:[],ambiguous:[],warnings:[]};
 var out=String(html||"");
 out=out.replace(/<link\b[^>]*>/gi,function(m){
  var hm=/href\s*=\s*["']([^"']+)["']/i.exec(m);if(!hm)return m;var ref=hm[1];
  if(/^https?:\/\//i.test(ref)){noteExternal(stats,ref);return m;}
  if(/^(data:|#)/i.test(ref))return m;
  if(/stylesheet/i.test(m)||/\.css($|[?#])/i.test(ref)){
   var f=lookup(files,ref,stats);
   if(f&&f.text!=null){stats.inlined++;return "<style>"+inlineCssUrls(minifyCss(f.text),files,stats)+"</style>";}
   stats.missing.push(ref);return m;
  }
  var f2=lookup(files,ref,stats);
  if(f2&&f2.dataUri){stats.inlined++;return m.replace(hm[0],'href="'+f2.dataUri+'"');}
  if(ASSET_RE.test(norm(ref)))stats.missing.push(ref);
  return m;
 });
 out=out.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,function(m,attrs,body){
  var sm=/\bsrc\s*=\s*["']([^"']+)["']/i.exec(attrs);
  if(!sm)return m;
  var ref=sm[1];
  if(/^https?:\/\//i.test(ref)){noteExternal(stats,ref);return m;}
  if(/^data:/i.test(ref))return m;
  var f=lookup(files,ref,stats);
  if(f&&f.text!=null){
   stats.inlined++;
   var keep="";
   var tm=/\btype\s*=\s*["'][^"']*["']/i.exec(attrs);if(tm)keep=" "+tm[0];
   if(/\b(defer|async)\b/i.test(attrs))stats.warnings.push(ref+": defer/async removed by inlining — script now runs in place");
   return "<script"+keep+">"+minifyJs(f.text).replace(/<\/script/gi,"<\\/script")+"<\/script>";
  }
  stats.missing.push(ref);return m;
 });
 out=out.replace(/\bsrcset\s*=\s*["']([^"']+)["']/gi,function(m,val){
  var parts=val.split(",").map(function(p){
   var bits=p.trim().split(/\s+/),ref=bits[0];
   if(!ref||/^(data:|https?:)/i.test(ref)){if(/^https?:/i.test(ref))noteExternal(stats,ref);return p.trim();}
   var f=lookup(files,ref,stats);
   if(f&&f.dataUri){stats.inlined++;bits[0]=f.dataUri;return bits.join(" ");}
   stats.missing.push(ref);return p.trim();
  });
  return 'srcset="'+parts.join(", ")+'"';
 });
 out=out.replace(/\b(src|href|poster)\s*=\s*["']([^"']+)["']/gi,function(m,attr,ref){
  if(/^(data:|#|mailto:|tel:|javascript:)/i.test(ref))return m;
  if(/^https?:\/\//i.test(ref)){noteExternal(stats,ref);return m;}
  if(/\.(html?|css|js|mjs)($|[?#])/i.test(ref))return m;
  var f=lookup(files,ref,stats);
  if(f&&f.dataUri){stats.inlined++;return attr+'="'+f.dataUri+'"';}
  if(ASSET_RE.test(norm(ref)))stats.missing.push(ref);
  return m;
 });
 // asset string references inside <script> blocks only (not visible page text)
 out=out.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,function(block){
  return block.replace(/(["'`])([^"'`\s]+\.(?:glb|gltf|png|jpe?g|gif|webp|avif|mp3|wav|ogg|m4a|mp4|webm|wasm))(\?[^"'`]*)?\1/gi,function(m,q,ref){
   if(/^(data:|https?:)/i.test(ref))return m;
   var f=lookup(files,ref,stats);
   if(f&&f.dataUri){stats.inlined++;return q+f.dataUri+q;}
   stats.missing.push(ref);return m;
  });
 });
 if(opts.minify!==false)out=minifyHtml(out);
 ["missing","external","allowedSdk","ambiguous","warnings"].forEach(function(k){stats[k]=Array.from(new Set(stats[k]));});
 return {html:out,stats:stats};
}
function compliance(html,sizeBytes){
 html=String(html||"");var mb=(sizeBytes||0)/1048576;
 var urls=[],seen={},m;
 var patterns=[/(?:src|href|poster)\s*=\s*["'](https?:\/\/[^"']+)["']/gi,/url\(\s*['"]?(https?:\/\/[^'")]+)['"]?\s*\)/gi,/(?:fetch|import)\s*\(\s*['"](https?:\/\/[^'"]+)['"]/gi];
 patterns.forEach(function(re){while((m=re.exec(html))!==null){if(!seen[m[1]]){seen[m[1]]=1;urls.push(m[1]);}}});
 var allowedSdk=urls.filter(isOfficialSdkUrl),external=urls.filter(function(u){return !isOfficialSdkUrl(u);});
 var poki=/PokiSDK|poki-sdk/i.test(html),cg=/CrazyGames|crazygames-sdk/i.test(html);
 return [
  {name:"Single file",ok:true,detail:"One index.html, "+mb.toFixed(2)+" MB"},
  {name:"Size (approx.)",ok:mb<=50,warn:mb>10&&mb<=50,detail:mb<=10?"Under 10 MB — good for fast loading":mb<=50?"10–50 MB — check portal docs, loading may be slow":"Over 50 MB — likely too big for web portals, check portal docs"},
  {name:"External requests",ok:external.length===0,detail:external.length?external.length+" external URL(s) found — portals usually block these":allowedSdk.length?"Official SDK URL — allowed":"None found"},
  {name:"Poki SDK",ok:true,warn:!poki,detail:poki?"Detected":"Not detected — add Poki SDK before submitting to Poki"},
  {name:"CrazyGames SDK",ok:true,warn:!cg,detail:cg?"Detected":"Not detected — add CrazyGames SDK before submitting there"},
  {name:"Loading tip",ok:true,detail:"Show a loading screen; start gameplay only after assets are ready. Limits are approximate — always check current Poki/CrazyGames docs."}
 ];
}
return {mimeFor:mimeFor,minifyCss:minifyCss,minifyJs:minifyJs,minifyHtml:minifyHtml,optimize:optimize,compliance:compliance,isOfficialSdkUrl:isOfficialSdkUrl,lookup:lookup,norm:norm};
});
