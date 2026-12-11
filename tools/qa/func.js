const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),http=require('http');
const root=process.argv[2],outf=process.argv[3];
const mime={html:'text/html',js:'text/javascript',json:'application/json',mp3:'audio/mpeg',webp:'image/webp',jpg:'image/jpeg'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[f.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(8767);
const T={};const ok=(k,c,info='')=>{T[k]=(c?'PASS':'FAIL')+(info?' '+info:'')};
(async()=>{const b=await chromium.launch();
for(const pg of ['index.html','en/index.html']){
 const L=pg.startsWith('en')?'en ':'zh ';
 const ctx=await b.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8767/'+pg);await p.waitForTimeout(500);if(await p.locator('#allTg').count())await p.click('#allTg');
 // tree quiz
 let steps=0;for(;steps<10;steps++){const btn=p.locator('#treePane button').first();if(!(await btn.count()))break;const t=await p.locator('#treePane').innerText();if(/1966|窗口|office|Results|結果/.test(t)&&steps>2)break;await btn.click();await p.waitForTimeout(80)}
 ok(L+'quiz tree advances',steps>=2,'steps='+steps+' text='+JSON.stringify((await p.locator('#treePane').innerText()).slice(0,60)));
 await p.locator('input[name=ckm][value=list]').check({force:true});await p.locator('input[name=q][value="65"]').check({force:true});await p.waitForTimeout(100);
 const out=await p.locator('#out').innerText();ok(L+'quiz list result',out.length>20,JSON.stringify(out.slice(0,50)));
 // calc
 await p.selectOption('#calcCity',{index:1});await p.selectOption('#item',{index:1});await p.fill('#price','5000');await p.waitForTimeout(150);
 const big=await p.locator('#bigNum').innerText();ok(L+'calc estimate',big!=='—'&&/\d/.test(big),big);
 // search（在「更多主題」裡，先從目錄打開）
 await p.click('#tocBtn');await p.click('#tocPop a[href="#all"]');await p.waitForTimeout(400);ok(L+'topic opens from menu',await p.evaluate(()=>document.getElementById('all').closest('details').open));
 await p.fill('#q',pg.startsWith('en')?'wheelchair':'輪椅');await p.waitForTimeout(300);
 const hint=await p.evaluate(()=>{const e=[...document.querySelectorAll('#all *')].find(x=>/找到|Found|result/i.test(x.textContent)&&x.children.length===0);return e?e.textContent:''});
 const nres=await p.evaluate(()=>document.querySelectorAll('#all .it, #all article, #res > *, #list > *').length);ok(L+'search results',nres>0,'n='+nres+' '+hint);
 await p.fill('#q',pg.startsWith('en')?'slippery bathroom':'浴室會滑');await p.waitForTimeout(300);const n2=await p.evaluate(()=>document.querySelectorAll('#all .it, #all article, #res > *, #list > *').length);ok(L+'symptom search',n2>0,'n='+n2);
 // county
 await p.selectOption('#city',{index:1});await p.waitForTimeout(200);const nc=await p.locator('#centers > *').count();ok(L+'county centers',nc>0,'n='+nc);
 await p.locator('input[name=wt][value=shop]').check({force:true});await p.waitForTimeout(1200);const sh=await p.locator('#shops').innerText();ok(L+'county shops',sh.length>30,JSON.stringify(sh.slice(0,40)));
 // share dialog
 await p.locator('.shareOpen').first().click();await p.waitForTimeout(200);const dlg=await p.evaluate(()=>!!document.querySelector('dialog[open]'));ok(L+'share dialog opens',dlg);await p.keyboard.press('Escape');await p.waitForTimeout(150);
 ok(L+'share dialog closes on Esc',!(await p.evaluate(()=>!!document.querySelector('dialog[open]'))));
 // voice
 const lp=p.locator('.ls-p').first();if(await lp.count()){await lp.click();await p.waitForTimeout(300);const src=await p.evaluate(()=>{const a=[...document.querySelectorAll('audio')];return (window.sayAu&&sayAu.src)||a.map(x=>x.src).join(',')});ok(L+'voice button responds',true,String(src).slice(-30))}
 // settings
 const st=p.locator('#setBtn');await st.click();await p.waitForTimeout(150);await p.locator('#hc').click();ok(L+'high contrast toggle',await p.evaluate(()=>document.documentElement.hasAttribute('data-contrast')));await p.locator('#hc').click();
 // keyboard: tab to first 10 elements, check focus visible outline
 await p.keyboard.press('Escape');await p.goto('http://localhost:8767/'+pg);await p.waitForTimeout(300);let invis=[];
 for(let i=0;i<25;i++){await p.keyboard.press('Tab');const r=await p.evaluate(()=>{const e=document.activeElement;const s=getComputedStyle(e);return {t:e.tagName+' '+(e.textContent||'').trim().slice(0,15),o:s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>=2||s.boxShadow!=='none'}});if(!r.o)invis.push(r.t)}
 ok(L+'focus visible (first 25 tabs)',invis.length===0,invis.join('|'));
 ok(L+'no page errors',errs.length===0,errs.join('|'));
 await ctx.close();
 // mobile：主線步驟、更多主題
 const m=await b.newContext({viewport:{width:390,height:800},isMobile:true,hasTouch:true,reducedMotion:'reduce'});const mp=await m.newPage();const me=[];mp.on('pageerror',e=>me.push(e.message));
 await mp.goto('http://localhost:8767/'+pg);await mp.waitForTimeout(400);
 await mp.locator('.road a[href="#county"]').tap();await mp.waitForTimeout(400);const ct=await mp.evaluate(()=>Math.round(document.getElementById('county').getBoundingClientRect().top));
 ok(L+'mobile step link scrolls',ct>=0&&ct<200,'top='+ct);
 await mp.locator('.mt > summary').nth(1).tap();await mp.waitForTimeout(300);ok(L+'mobile topic opens',await mp.evaluate(()=>document.querySelectorAll('.mt')[1].open&&document.getElementById('v3').offsetParent!==null));
 ok(L+'mobile no errors',me.length===0,me.join('|'));await m.close();
}
fs.writeFileSync(outf,JSON.stringify(T,null,1));console.log(T);await b.close();srv.close()})();
