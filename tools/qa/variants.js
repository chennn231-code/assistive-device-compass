const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),http=require('http');
const root=process.argv[2],out=process.argv[3];fs.mkdirSync(out,{recursive:true});
const axe=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const mime={html:'text/html',js:'text/javascript',json:'application/json',mp3:'audio/mpeg',webp:'image/webp',jpg:'image/jpeg'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[f.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(8766);
const V=[['dark',{th:'dark'},'dark'],['contrast',{hc:'1'},'light'],['fz140',{fz2:'140'},'light'],['darkcontrast',{th:'dark',hc:'1'},'dark']];
(async()=>{const b=await chromium.launch();const rep={};
for(const pg of ['index.html','en/index.html'])for(const [name,ls,cs] of V)for(const w of [390,1280]){
 const ctx=await b.newContext({viewport:{width:w,height:900},colorScheme:cs,reducedMotion:'reduce',isMobile:w<768,hasTouch:w<768});
 await ctx.addInitScript(o=>{for(const k in o)localStorage.setItem(k,o[k])},ls);
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8766/'+pg);await p.waitForTimeout(600);await p.evaluate(()=>{const b=document.getElementById('allTg');if(b&&b.dataset.on!=='1')b.click();document.querySelectorAll('#main details').forEach(d=>d.open=true)});await p.waitForTimeout(300);
 const sw=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
 if(pg==='index.html')await p.screenshot({path:`${out}/${name}_${w}.png`});
 await p.addScriptTag({content:axe});
 const a=await p.evaluate(async()=>{const r=await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']});return r.violations.map(v=>({id:v.id,n:v.nodes.length,ex:v.nodes.slice(0,5).map(n=>n.target.join(' ')+' :: '+(n.any[0]&&n.any[0].message||'').slice(0,140))}))});
 rep[`${pg} ${name} ${w}`]={sw,errs,a};await ctx.close()}
fs.writeFileSync(out+'/variants.json',JSON.stringify(rep,null,1));await b.close();srv.close()})();
