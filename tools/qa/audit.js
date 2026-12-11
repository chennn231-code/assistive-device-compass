// usage: node audit.js <rootdir> <outdir> [page]
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const http=require('http');
const root=process.argv[2],out=process.argv[3],pages=(process.argv[4]||'index.html,en/index.html').split(',');
const W=[320,375,390,430,768,1024,1280,1440,1920,2560];
const axe=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const mime={html:'text/html',js:'text/javascript',json:'application/json',mp3:'audio/mpeg',webp:'image/webp',jpg:'image/jpeg',css:'text/css',png:'image/png'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[f.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(8765);
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch();const rep={};
for(const pg of pages){for(const w of W){
 const ctx=await b.newContext({viewport:{width:w,height:w<768?800:1000},hasTouch:w<768,isMobile:w<768,reducedMotion:'reduce'});const p=await ctx.newPage();const errs=[];
 p.on('pageerror',e=>errs.push('pageerror '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
 await p.goto('http://localhost:8765/'+pg,{waitUntil:'load'});await p.waitForTimeout(800);await p.evaluate(()=>{const b=document.getElementById('allTg');if(b&&b.dataset.on!=='1')b.click();document.querySelectorAll('#main details').forEach(d=>d.open=true)});await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const de=document.documentElement;const vw=de.clientWidth;const over=[];
  document.querySelectorAll('body *').forEach(e=>{const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden')return;const b=e.getBoundingClientRect();if(b.width&&b.right>vw+1&&!e.closest('[style*="overflow"],.scrollx'))over.push((e.id?'#'+e.id:'')+e.tagName+'.'+[...e.classList].join('.')+' r='+Math.round(b.right))});
  const small=[];document.querySelectorAll('a,button,input,select,summary,[role=button],[tabindex="0"]').forEach(e=>{const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden')return;const b=e.getBoundingClientRect();if(!b.width)return;if(e.tagName==='A'&&s.display==='inline')return;if(b.width<44||b.height<44)small.push(e.tagName+'.'+[...e.classList].join('.')+' '+Math.round(b.width)+'x'+Math.round(b.height)+' "'+(e.textContent||e.value||e.getAttribute('aria-label')||'').trim().slice(0,20)+'"')});
  return {scrollW:de.scrollWidth,vw,over:over.slice(0,15),nOver:over.length,small:small,h:de.scrollHeight}});
 r.errs=errs;
 if([320,390,768,1440].includes(w)) await p.screenshot({path:`${out}/${pg.replace('/','_')}_${w}_top.png`});
 if([390,1440].includes(w)) await p.screenshot({path:`${out}/${pg.replace('/','_')}_${w}_full.png`,fullPage:true});
 if(w===1280||w===390){await p.addScriptTag({content:axe});const a=await p.evaluate(async()=>{const r=await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']});return r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,help:v.help,ex:v.nodes.slice(0,4).map(n=>n.target.join(' ')+' :: '+(n.failureSummary||'').slice(0,160))}))});r.axe=a}
 rep[pg+'@'+w]=r;await ctx.close()}}
fs.writeFileSync(out+'/report.json',JSON.stringify(rep,null,1));await b.close();srv.close()})();
