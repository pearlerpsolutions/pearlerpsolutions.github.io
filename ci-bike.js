/* a bike shop: setup, items, Excel, purchase, sale, invoice, order, production-free menu, reports */
// a sample bike shop, from first setup to profit, in the app's own files. Usage: node ci-bike.js <app.asar> <folder>
const { _electron } = require('playwright-core'), fs = require('fs'), path = require('path'), OUT = path.resolve(process.argv[3]);
const T = { launch: async dir => { const app = await _electron.launch({ executablePath: require('electron'), args: ['--disable-gpu', path.resolve(process.argv[2])], env: { ...process.env, PEARL_TEST_DIR: dir, PEARL_TEST_MACHINE: 'pearl-check-1' } });
  const w = await app.firstWindow(); w.errs = []; w.on('pageerror', e => w.errs.push('PAGE ' + e.message)); w.on('console', m => { if (m.type() === 'error') w.errs.push('CON ' + m.text()); });
  await app.evaluate(({ BrowserWindow }) => { const b = BrowserWindow.getAllWindows()[0]; b.unmaximize(); b.setSize(1366, 860); }); await w.waitForLoadState(); return { app, w }; }, code: () => '23NBVMEY-2W248127-0H2RVD45-MQRASFY7-7CHAM4CN-2STJ531Y-JBTY8767-1B3N5R83-86HZANYG-SYRZ9YC9-AJDYM1AC-NW8DFNE7-6W1WG9BY-1DRF15PT-RM5WESY7-0J72ABRA' };
const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  -> ' + JSON.stringify(x))); if (!c) process.exitCode = 1; };
(async () => {
  const dir = path.join(OUT, 'data'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir + '/Downloads', { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
  const { app, w } = await T.launch(dir); w.setDefaultTimeout(9000); const shot = n => w.screenshot({ path: OUT + '/bike-' + n + '.png' }), W = ms => w.waitForTimeout(ms || 250), tx = s => w.textContent(s);
  await w.waitForSelector('#pc'); await w.waitForTimeout(300); await w.fill('#c', T.code(await tx('#pc'), 0, 364)); await w.click('#go'); await w.waitForURL(/setup/); await W(400);
  await w.fill('#n', 'Speed Cycle House'); await w.fill('#g', '05ABCDE1234F1Z5'); await w.dispatchEvent('#g', 'input'); await w.fill('#a', 'Main Bazar\nHaldwani - 263139'); await w.fill('#p', '9876543210');
  await w.fill('#gn', 'Bikes, Spare parts,  bikes , Accessories'); await w.fill('#ip', 'SCH'); await w.fill('#on', 'Amit Verma'); await w.fill('#o1', 'secret12'); await w.fill('#o2', 'secret12'); await w.screenshot({ path: OUT + '/bike-setup.png', fullPage: true });
  await w.click('#go'); await w.waitForURL(/index/); await W(700); await w.fill('#lid', 'amit'); await w.fill('#lpw', 'secret12'); await w.click('#lgo'); await W(700); await shot('dash0');
  const nav = await w.$$eval('#nav .sbn', L => L.map(x => x.querySelector('.sl').textContent)); console.log(nav.join(' | '));
  ok('own groups in the menu, no bags or rolls', ['Bikes', 'Spare parts', 'Accessories', 'All stock', 'Sales order book', 'Item groups'].every(n => nav.includes(n)) && !nav.some(n => /\b(bag|roll|sheet|production)/i.test(n)), nav);
  const go = async id => { await w.evaluate(i => { const b = document.querySelector('#nav .sbn[data-s="' + i + '"]') || document.querySelector('#nav .ni[data-g="' + i + '"] .nb'); b.click(); }, id); await W(150); };
  /* add an item by hand */
  await go('sku'); await w.click('#skAdd'); await W(); await shot('item');
  await w.fill('#siN', 'Sprint 26T Bicycle, Red'); await w.fill('#siH', '8712'); await w.fill('#siT', '5'); await w.fill('#siB', '4200'); await w.fill('#siS', '5000'); await w.fill('#siO', '4'); await w.fill('#siR', '3'); ok('item code made by itself', await w.inputValue('#siC') === 'BIK-001', await w.inputValue('#siC')); await w.click('#siA'); await W(300);
  await w.fill('#siN', 'sprint 26t bicycle, red'); await w.click('#siK'); ok('same name refused', /already exists/.test(await tx('#siM')), await tx('#siM')); await w.click('#siQ');
  /* the rest from Excel */
  await w.click('#skImp'); await W(); await w.setInputFiles('#imF', path.join(__dirname, 'ci-items.xlsx')); await W(400); await shot('import');
  const im = await w.$$eval('#imR .tot b', L => L.map(x => x.textContent)); ok('Excel: 5 new, 1 new group, 1 repeat, 1 blank', im.join() === '5,1,1,1', im); await w.click('#imS'); await W(500); await w.evaluate(() => [...document.querySelectorAll('div[style*="z-index: 1"] button')].pop().click()); await W(200); await shot('sku');
  const rows = await w.$$eval('#skList tr.skr', L => L.map(r => [...r.cells].map(c => c.innerText.replace(/\n/g, ' / ')).join(' ; '))); console.log(rows.join('\n'));
  ok('6 items, units and GST read', rows.length === 6 && rows.some(r => /Tube 26 inch \/ SPA-001 ; Spare parts ; 4013 · 18% ; 90 ; 140 ; 100 Pcs ; In stock/.test(r)) && rows.some(r => /Chain.*SPA-002.*10 Pcs ; Low/.test(r)) && rows.some(r => /Riding gloves \/ CLO-001 ; Clothing.*12 Pair/.test(r)), rows);
  ok('new group in the menu', (await w.$$eval('#nav .sl', L => L.map(x => x.textContent))).includes('Clothing'));
  /* purchase */
  await go('pur'); await w.fill('#gu_by', 'Hero Distributors, Delhi'); await w.fill('#gu_inv', 'HD/881'); const R = (m, i) => `#g${m === 'u' ? 'Pu' : 'Box'} .grs >> visible=true >> nth=0 >> .gr >> nth=${i}`;
  const line = async (m, i, name, q, rate) => { const r = w.locator(m === 'u' ? '#gPu .gr' : '#gBox .grs:visible .gr').nth(i); await r.locator('.gitm').fill(name); await r.locator('.gitm').dispatchEvent('change'); await r.locator('.gq').fill(String(q)); if (rate != null) await r.locator('.gp').fill(String(rate)); return r; };
  await line('u', 0, 'BIK-001', 6, 4400); await w.click('#gPu .gadd'); await line('u', 1, 'Chain 116 link', 20); await shot('purchase');
  ok('purchase total 26400+4200, GST 1320+756', /30,600.*2,076.*32,676/.test((await tx('#gPu .gtot')).replace(/\s+/g, ' ')), await tx('#gPu .gtot')); await w.click('#gPu .gsave'); await W(400); ok('saved', /2 items added to stock from Hero/.test(await tx('#gPu .gm')), await tx('#gPu .gm'));
  await w.fill('#gu_by', 'hero distributors, delhi'); await w.fill('#gu_inv', 'hd/881'); await line('u', 0, 'Bottle holder', 1); await w.click('#gPu .gsave'); await W(); ok('same bill warned', /already recorded/.test(await tx('#gPu .gm')), await tx('#gPu .gm'));
  /* stock */
  await go((await w.evaluate(() => [...document.querySelectorAll('#nav .sbn')].find(b => b.querySelector('.sl').textContent === 'Bikes').dataset.s))); await shot('stock-bikes');
  const st = async () => w.$$eval('#gsL tr.gsr', L => L.map(r => [...r.cells].map(c => c.innerText.replace(/\n/g, ' / ')).join(' ; '))); let s = await st(); console.log(s.join('\n'));
  ok('Bikes stock: 10 red bikes at average 4320', s.length === 2 && s.some(r => /Sprint.*10 Nos ; - ; 10 ; 3 ; In stock ; 43,200/.test(r)), s);
  /* order for 12: 10 ready, 2 to buy */
  await go('so'); await w.fill('#go_by', 'Kumaon Riders Club'); await w.fill('#go_ph', '9811111111'); await w.fill('#go_ad', 'Nainital Road, Haldwani'); await line('o', 0, 'Sprint 26T Bicycle, Red', 12); ok('sale rate filled in', await w.locator('#gBox .gr:visible .gp').first().inputValue() === '5000'); await shot('order'); await w.click('#gBox .gsave:visible'); await W(500);
  ok('order saved box', /Order SO-\d+-01 saved for Kumaon/.test(await w.evaluate(() => document.body.innerText)), 0); await w.click('.gch >> text=Pro-forma PDF'); await W(700); await shot('orders');
  let ot = (await tx('#t-orders')).replace(/\s+/g, ' '); ok('order book: 10 ready, 2 to buy', /Ready: 10 Nos/.test(ot) && /To buy: 2 Nos/.test(ot) && !/To make/.test(ot), ot.slice(0, 700));
  await go('stk'); s = await st(); ok('kept for orders 12, free -2', s.some(r => /Sprint.*10 Nos ; 12 ; -2/.test(r)), s); await shot('stock-all');
  await go('po'); await w.click('.gfill'); await W(); const po = await w.$$eval('#gBox .gr', L => L.filter(r => r.offsetParent).map(r => r.querySelector('.gitm').value + ' ' + r.querySelector('.gq').value + ' ' + r.querySelector('.gp').value)); console.log(po); ok('short items filled for the purchase order', po.includes('Sprint 26T Bicycle, Red 5 4400') && po.includes('Bottle holder 5 60'), po);
  await w.fill('#gq_by', 'Hero Distributors, Delhi'); await w.click('#gBox .gsave:visible'); await W(400); await w.click('.gch >> text=Purchase order PDF'); await W(600); await shot('po');
  /* sale from the order */
  await go('sob'); await w.click('#oList button[data-a=sell]'); await W(300); ok('sale filled with what is ready', await w.inputValue('#gd_by') === 'Kumaon Riders Club' && await w.locator('#gBox .gr:visible .gq').first().inputValue() === '10', 0);
  await w.locator('#gBox .gd:visible').first().fill('Frame no. SP1001 to SP1010'); await w.click('#gBox .gadd:visible'); await line('d', 1, 'Tube 26 inch', 120); await shot('sale'); await w.click('#gBox .gsave:visible'); await W(300);
  ok('too much stock warned', /Not enough stock:[\s\S]*Tube 26 inch: in stock 100 Pcs, entered 120/.test(await w.evaluate(() => document.body.innerText)), 0); await w.click('text="Cancel" >> visible=true >> nth=-1'); await W(200);
  await w.locator('#gBox .gr:visible .gq').nth(1).fill('20'); await w.click('#gBox .gsave:visible'); await W(500); await w.click('.gch >> text=Make tax invoice'); await W(400); await shot('invoice');
  const L1 = await w.$$eval('#iv_L .line', L => L.map(x => ['.il_n', '.il_s', '.il_h', '.il_g', '.il_k', '.il_u', '.il_r'].map(c => x.querySelector(c).value).join(' | '))); console.log(L1);
  ok('invoice lines in units, serial numbers under the item', L1[0] === 'Sprint 26T Bicycle, Red | Frame no. SP1001 to SP1010 | 8712 | 5 | 10 | Nos | 5000' && L1[1] === 'Tube 26 inch |  | 4013 | 18 | 20 | Pcs | 140', L1);
  await w.click('#iv_ok'); await W(900); await go('sal'); await shot('invoices'); console.log(fs.readdirSync(dir + '/Downloads'));
  /* retail sale, rate with GST, no address */
  await go('mo'); await w.fill('#gd_by', 'Walk-in customer'); await w.selectOption('#gd_tx', 'in'); await line('d', 0, 'Riding gloves', 2); ok('rate shown with GST', await w.locator('#gBox .gr:visible .gp').first().inputValue() === '273', await w.locator('#gBox .gr:visible .gp').first().inputValue()); await w.click('#gBox .gsave:visible'); await W(400); await w.click('.gch >> text=Make tax invoice'); await W(300);
  ok('invoice box in GST-included rates', await w.inputValue('#iv_tx') === 'in' && /546\.00/.test(await tx('#iv_T')), await tx('#iv_T')); await w.click('#iv_ok'); await W(800); ok('small bill needs no address', !(await w.$('#iv_ok')), 0);
  await go('stk'); s = await st(); console.log(s.join('\n')); ok('stock after sales', s.some(r => /Sprint.*Bikes ; 0 Nos ; 2 ; -2.*Out of stock/.test(r)) && s.some(r => /Tube.*80 Pcs/.test(r)) && s.some(r => /gloves.*10 Pair/.test(r)), s);
  /* receipt of money, dues */
  await go('deb'); await w.click('#pTable tr.pick >> nth=0'); await W(); await shot('dues'); let pt = (await tx('#pTable')).replace(/\s+/g, ' '); ok('customer owes the invoice total', /Kumaon Riders Club.*55,804/.test(pt), pt);
  await go('cre'); await w.click('#cTable tr.pick >> nth=0'); await W(); pt = (await tx('#cTable')).replace(/\s+/g, ' '); ok('supplier due with GST', /Hero Distributors.*32,676/.test(pt), pt); await shot('creditors');
  for (const [id, f] of [['rpd', 'rep-sales'], ['rpu', 'rep-purchase'], ['rpo', 'rep-owner']]) { await go(id); await w.selectOption('#rper', 'm'); await W(200); await shot(f); }
  let r = (await tx('#rOwner')).replace(/\s+/g, ' '); ok('owner summary: sales 53,320, margin', /53,320/.test(r) && /Bikes50,00043,2006,80013\.6%/.test(r), r.slice(0, 600)); await w.click('#ownPdf'); await W(600);
  await go('rpd'); r = (await tx('#rSum')).replace(/\s+/g, ' '); console.log(r); ok('sales report', /Rs\. 53,320sales before GST2sales2customers/.test(r), r);
  await go('fin'); for (const f of ['pl', 'bs', 'gst']) { await w.click('#finSeg button[data-f=' + f + ']'); await W(200); await shot('fin-' + f); } r = await tx('#t-acc'); ok('no fabric wording in statements', !/fabric|bags|sheets/i.test(await w.evaluate(() => document.querySelector('#finBox').innerText)), 0);
  await go('dbk'); await shot('daybook'); await go('log'); await shot('log'); await go('dash'); await W(400); await shot('dash');
  /* leftover words on every screen */
  const bad = []; for (const id of (await w.$$eval('#nav .sbn', L => L.map(b => b.dataset.s))).concat(['dash', 'log'])) { await go(id); const t = await w.evaluate(() => { const c = document.querySelector('main').innerText; return (c.match(/[^\n]{0,40}\b(bags?|fabric|gsm|nw[bfs]|rolls?|(?<!balance |salary )sheets?|packing list|scrap|kg|dispatches)\b[^\n]{0,40}/gi) || []); }); if (t.length) bad.push([id, t.slice(0, 4)]); } ok('no bag, roll or kg wording on any screen', !bad.length, bad);
  /* search by frame number */
  await go('dash'); await w.fill('#q', 'SP1001'); await W(); r = await tx('#qres'); ok('search finds the frame number', /Sprint 26T Bicycle, Red sold to Kumaon/.test(r), r); await w.fill('#q', '');
  console.log('files', fs.readdirSync(dir + '/Downloads')); ok('no page errors', !w.errs.length, w.errs); await app.close();
})().catch(e => { console.error(e); process.exit(1); });
