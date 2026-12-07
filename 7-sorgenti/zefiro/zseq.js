// node zseq.js variant state size frames fps outdir [px py]  -> PNG trasparenti, tempo controllato
const { chromium } = require('playwright');
(async () => {
  const [v, s, n, frames, fps, out, px, py] = process.argv.slice(2);
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: Number(n), height: Number(n) }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 200)));
  await p.clock.install({ time: new Date('2026-12-07T10:00:00Z') });
  await p.goto(`http://localhost:3200/zz-zefiro?v=${v}&s=${s}&n=${n}`, { waitUntil: 'load', timeout: 120000 });
  await p.addStyleTag({ content: 'html,body{background:transparent!important} nextjs-portal{display:none!important}' });
  await p.clock.runFor(3000);
  await p.waitForTimeout(1500);
  if (px) await p.mouse.move(Number(px) * Number(n), Number(py) * Number(n));
  const el = await p.$('#z');
  for (let i = 0; i < Number(frames); i++) {
    await p.clock.runFor(Math.round(1000 / Number(fps)));
    await el.screenshot({ path: `${out}/${String(i).padStart(4, '0')}.png`, omitBackground: true });
  }
  await b.close();
})();
