const {chromium}=require('playwright');const path=require('path');
(async()=>{const dir=process.argv[2];const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:2000},deviceScaleFactor:1});
await p.goto('file://'+path.join(dir,'posts.html'));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(800);
const ids=await p.$$eval('section.s',e=>e.map(x=>x.id));
for(const id of ids){await p.locator('[id="'+id+'"]').screenshot({path:path.join(dir,'out',id+'.png')});}
console.log(ids.join('\n'));await b.close();})();
