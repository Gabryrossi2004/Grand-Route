// node render.js out_dir ID1 ID2 ...  (rende slides.html#ID a 1080x1920)
const { chromium } = require('playwright');
(async () => {
  const [out, ...ids] = process.argv.slice(2);
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const id of ids) {
    await p.goto('file://' + __dirname + '/slides.html#' + id, { waitUntil: 'networkidle' });
    await p.reload({ waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${id}.png` });
  }
  await b.close();
})();
