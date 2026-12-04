const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),http=require('http');const root=process.argv[2];
const mime={html:'text/html',js:'text/javascript',json:'application/json',mp3:'audio/mpeg',webp:'image/webp',jpg:'image/jpeg'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[f.split('.').pop()]});fs.createReadStream(f).pipe(r)}).listen(8769);
(async()=>{const b=await chromium.launch();const pg=process.argv[3]||'index.html';
for(const thr of [true,false]){const ctx=await b.newContext({viewport:{width:390,height:850},isMobile:true,hasTouch:true});const p=await ctx.newPage();const cdp=await ctx.newCDPSession(p);
if(thr){await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6e6/8,uploadThroughput:750e3/8});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});}
await p.addInitScript(()=>{window.__s=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)window.__s.push({t:Math.round(e.startTime),v:+e.value.toFixed(3),src:e.sources.map(s=>{const n=s.node;return (n&&n.nodeType===1?n.tagName+'#'+n.id+'.'+n.className:String(n&&n.nodeName))+' '+JSON.stringify([s.previousRect.y,s.currentRect.y,s.previousRect.height,s.currentRect.height])})})})).observe({type:'layout-shift',buffered:true})});
await p.goto('http://localhost:8769/'+pg,{waitUntil:'load'});await p.waitForTimeout(2500);
console.log('throttled',thr,JSON.stringify(await p.evaluate(()=>__s),null,0));await ctx.close()}await b.close();srv.close()})();
