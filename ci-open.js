// opens the installed app itself and reads its first screen. Usage: node ci-open.js <program> <picture>
const { chromium } = require('playwright-core'), { spawn } = require('child_process');
(async () => {
  const p = spawn(process.argv[2], ['--remote-debugging-port=9333'], { stdio: 'inherit' }); let gone = null; p.on('exit', c => gone = c); let b;
  for (let i = 0; i < 60 && !b; i++) { await new Promise(r => setTimeout(r, 1000)); if (gone !== null) throw new Error('the app closed by itself, code ' + gone); try { b = await chromium.connectOverCDP('http://127.0.0.1:9333'); } catch (e) {} }
  if (!b) throw new Error('no window after 60 seconds'); let w; for (let i = 0; i < 30 && !w; i++) { w = b.contexts()[0].pages()[0]; await new Promise(r => setTimeout(r, 500)); }
  await w.waitForSelector('#pc', { timeout: 30000 }); await w.waitForTimeout(800); const id = (await w.textContent('#pc')).trim(), t = await w.evaluate(() => document.body.innerText);
  console.log(t); await w.screenshot({ path: process.argv[3] }); if (!/^[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(id)) throw new Error('no PC ID: ' + id); console.log('OPENED, PC ID shown:', id); p.kill(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
