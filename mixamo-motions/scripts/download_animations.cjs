// Downloads every Mixamo motion as FBX (without skin, 30 fps) on the account's current character.
// A visible Brave window opens on mixamo.com: log in there once (the profile is kept, so later runs skip the login).
// Resumable: files already on disk are skipped; failures go to _failed.json and are retried on the next run.
//   node download_animations.cjs [--limit N] [--out DIR] [--browser PATH]
// Default DIR: ~/MixamoAll. Browser: Brave, Chrome or Edge, found automatically (or --browser / BROWSER env).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const IDS = (arg('--ids', '') || '').split(',').filter(Boolean), LIMIT = +arg('--limit', 1e9), OUT = arg('--out', path.join(os.homedir(), 'MixamoAll')), PROFILE = path.join(OUT, '_chrome');
fs.mkdirSync(OUT, { recursive: true });
const BROWSER = arg('--browser', process.env.BROWSER) || [
  'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/brave-browser',
].find((p) => fs.existsSync(p));
if (!BROWSER) throw new Error('no Brave/Chrome/Edge found: pass --browser PATH');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const safe = (s) => s.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();

(async () => {
  // Brave is started as a plain browser (no automation flags, so Google/Adobe sign-in accepts it) and we attach over CDP
  const brave = require('child_process').spawn(BROWSER,
    ['--remote-debugging-port=9333', `--user-data-dir=${PROFILE}`, '--no-first-run', 'https://www.mixamo.com/#/'], { detached: true, stdio: 'ignore' });
  brave.unref();
  let browser;
  for (let k = 0; k < 30 && !browser; k++) { await sleep(1000); browser = await chromium.connectOverCDP('http://127.0.0.1:9333').catch(() => null); }
  if (!browser) throw new Error('could not attach to the browser on port 9333');
  const ctx = browser.contexts()[0];
  let page;
  for (let k = 0; k < 20 && !page; k++) { page = ctx.pages().find((p) => p.url().includes('mixamo.com')); if (!page) await sleep(500); }
  page = page || await ctx.newPage();
  if (!page.url().includes('mixamo.com')) await page.goto('https://www.mixamo.com/#/');
  console.log('waiting for login in the Brave window...');
  let token;
  for (;;) { token = await page.evaluate(() => localStorage.getItem('access_token')).catch(() => null); if (token) break; await sleep(2000); }
  console.log('logged in');

  // every API call runs inside the logged-in page, with the same headers the site uses
  const api = (url, method = 'GET', body = null) => page.evaluate(async ([url, method, body]) => {
    const r = await fetch(url, { method, headers: { Authorization: 'Bearer ' + localStorage.getItem('access_token'), 'X-Api-Key': 'mixamo2', 'Content-Type': 'application/json', Accept: 'application/json' }, body });
    if (!r.ok) throw new Error(method + ' ' + url + ' -> ' + r.status + ' ' + (await r.text()).slice(0, 200));
    return r.json();
  }, [url, method, body ? JSON.stringify(body) : null]);

  const ch = await api('https://www.mixamo.com/api/v1/characters/primary');
  const cid = ch.primary_character_id || ch.id;
  console.log('character', ch.primary_character_name || ch.name || '', cid);

  // the full motion list
  const list = [];
  for (const id of IDS) { const full = id.length > 8 ? id : id + '-b96c-11e4-a802-0aaa78deedf9', d = await api(`https://www.mixamo.com/api/v1/products/${full}?similar=0&character_id=${cid}`); list.push({ id: full, name: d.name, description: d.description }); }   // --ids: fetch these directly (the paged listing is not stable)
  for (let p = 1; !IDS.length; p++) {
    const r = await api(`https://www.mixamo.com/api/v1/products?page=${p}&limit=96&order=&type=Motion&query=`);
    list.push(...r.results);
    console.log(`list page ${p}/${r.pagination.num_pages}: ${list.length}`);
    if (p >= r.pagination.num_pages) break;
  }
  if (!IDS.length) fs.writeFileSync(path.join(OUT, '_list.json'), JSON.stringify(list.map((m) => ({ id: m.id, name: m.name, description: m.description })), null, 1));

  const failed = [];
  let n = 0;
  for (const m of IDS.length ? list.filter((x) => IDS.some((i) => x.id.startsWith(i))) : list) {   // --ids: only these (id prefixes)
    if (n >= LIMIT) break;
    const file = path.join(OUT, safe(`${m.name} - ${m.description || ''}`).slice(0, 150) + ` [${m.id.slice(0, 8)}].fbx`);
    if (fs.existsSync(file)) continue;
    n++;
    try {
      const d = await api(`https://www.mixamo.com/api/v1/products/${m.id}?similar=0&character_id=${cid}`);
      const g = d.details.gms_hash, params = g.params.map((p) => p[1]).join(',');
      await api('https://www.mixamo.com/api/v1/animations/export', 'POST', {
        character_id: cid, product_name: d.name, type: 'Motion',
        preferences: { format: 'fbx7_2019', skin: 'false', fps: '30', reducekf: '0' },
        gms_hash: [{ 'model-id': g['model-id'], mirror: false, trim: g.trim, overdrive: 0, params, 'arm-space': g['arm-space'] || 0, inplace: false }],
      });
      let url = null;
      for (let k = 0; k < 120 && !url; k++) {
        await sleep(1500);
        const s = await api(`https://www.mixamo.com/api/v1/characters/${cid}/monitor`);
        if (s.status === 'completed') url = s.job_result;
        else if (s.status === 'failed') throw new Error('export failed: ' + JSON.stringify(s).slice(0, 200));
      }
      if (!url) throw new Error('export timed out');
      const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
      fs.writeFileSync(file, buf);
      console.log(`${n} ok  ${path.basename(file)}  ${(buf.length / 1024) | 0} KB`);
    } catch (e) {
      failed.push({ id: m.id, name: m.name, err: String(e.message || e) }); console.log(`${n} FAIL ${m.name}: ${e.message}`);
      const msg = String(e.message);
      if (/-> 429/.test(msg)) { console.log('rate limited: pausing 2 min'); await sleep(120000); }
      else if (/-> 401/.test(msg)) {   // session expired: wait until the user logs in again in the Brave window
        console.log('session expired: log in again in the Brave window');
        await page.reload().catch(() => {});
        for (;;) { await sleep(5000); try { await api('https://www.mixamo.com/api/v1/characters/primary'); break; } catch { } }
      } else await sleep(3000);
      fs.writeFileSync(path.join(OUT, '_failed.json'), JSON.stringify(failed, null, 1));
    }
    await sleep(400);   // be gentle with the server
  }
  fs.writeFileSync(path.join(OUT, '_failed.json'), JSON.stringify(failed, null, 1));
  console.log(`done: ${n} attempted, ${failed.length} failed`);
  await browser.close();
})();
