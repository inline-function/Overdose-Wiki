const { chromium } = require('@playwright/test');
const SAVE = { version: 1, consent: { version: 2, acceptedAt: '2026-11-17T00:00:00.000Z' }, progress: { beat: 0, reportId: '7', segmentId: 'ch01.s01', sceneId: 'ch01.s01' }, read: {}, completedScenes: ['ch01.s14'], choices: {}, unlocks: [], deck: {}, ownedCards: {}, boxes: 30, claimedDocs: [], claimedQuests: [], readEffects: [], seenIntros: [], analysis: [], completedMinigames: [], settings: { scale: 'auto', font: 'normal', motion: 'auto', contrast: 'normal', scanlines: false, spoilers: false, audio: { bgm: 0, sfx: 0, mute: true }, lang: 'zh' }, history: [] };
const DLC = { version: 1, endlessBest: 0, gacha: { pity2: 0, pity1: 0, pityN: 0, guaranteed: false }, upgrades: { phys: 0, mental: 0, ap: 0, apCap: 0, draw: 0 }, stage: 8, completed: ['dlc-1','dlc-2','dlc-3','dlc-4','dlc-5','dlc-6','dlc-7','dlc-8'], deck: ['sertraline','sertraline','fluoxetine','fluoxetine','escitalopram','escitalopram','diazepam','zopiclone','pregabalin','magnesium','caffeine','vitamin_b6'], collection: {}, currency: 300, seenIntro: true, battleWins: ['dlc-b1','dlc-b2','dlc-b3','dlc-b4','dlc-b5','dlc-b6','dlc-b7','dlc-b8'] };
(async () => {
  const browser = await chromium.launch({ executablePath: '/root/.cache/ms-playwright/chromium-1255/chrome-linux-arm64/chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await ctx.addInitScript(([s, d]) => { localStorage.setItem('odw.save.v1', JSON.stringify(s)); localStorage.setItem('odw.dlc.v1', JSON.stringify(d)); sessionStorage.setItem('odw.session.v1', JSON.stringify({ booted: true, loggedIn: true, loginAt: '2026-11-17T00:00:00.000Z' })); sessionStorage.setItem('odw.test.consent', '1'); }, [SAVE, DLC]);
  const page = await ctx.newPage();
  const errs = []; const badImg = [];
  page.on('pageerror', (e) => errs.push('PAGE: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text().slice(0, 120)); });
  page.on('response', (r) => { if (r.status() >= 400 && /\.(png|mp3|woff2)/.test(r.url())) badImg.push(r.status() + ' ' + r.url().split('/').pop()); });
  const routes = ['/', '/dlc/cover', '/dlc', '/dlc/story/interlude-1', '/dlc/story/interlude-8', '/dlc/story/tail', '/dlc/battle?stage=1', '/dlc/battle?stage=5', '/dlc/battle?stage=8', '/dlc/endless', '/dlc/shop', '/dlc/ending'];
  for (const rt of routes) {
    await page.goto('http://127.0.0.1:4173/#' + rt, { waitUntil: 'load' });
    await page.waitForTimeout(700);
  }
  // shop tabs
  await page.goto('http://127.0.0.1:4173/#/dlc/shop', { waitUntil: 'load' });
  await page.waitForTimeout(500);
  for (const tab of ['牌组', '抽卡', '强化']) { await page.getByRole('button', { name: tab, exact: true }).click(); await page.waitForTimeout(300); }
  console.log('ROUTES OK:', routes.length, '+ shop tabs');
  console.log('ERRORS:', errs.length ? errs.join(' | ') : 'none');
  console.log('BAD ASSETS:', badImg.length ? badImg.join(' | ') : 'none');
  await browser.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
