// node frames.js outdir fps [t1,t2,...]  -> fotogrammi del video (o solo gli istanti indicati)
const { chromium } = require('playwright');
(async () => {
  const [out, fps, list, part, parts] = process.argv.slice(2);
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: Number(process.env.W || 1920), height: Number(process.env.H || 1080) } });
  await p.goto('file://' + __dirname + '/' + (process.env.PAGE || 'video.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  const total = await p.evaluate(() => window.TOTAL);
  const times = list && list !== 'all' ? list.split(',').map(Number) : Array.from({ length: Math.round(total * Number(fps)) }, (_, i) => i / Number(fps));
  const P = Number(parts || 1), K = Number(part || 0);
  let i = 0;
  for (const t of times) {
    if (i % P !== K) { i++; continue; }
    await p.evaluate((tt) => window.draw(tt), t);
    await p.screenshot({ path: `${out}/${String(i++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
  }
  await b.close();
})();
