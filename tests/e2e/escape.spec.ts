import { expect, test } from './fixtures';

const SAVE = {
  version: 1,
  consent: { version: 2, acceptedAt: '2026-11-17T00:00:00.000Z' },
  progress: { beat: 0, reportId: '7', segmentId: 'ch01.s01', sceneId: 'ch01.s01' },
  read: { '50': ['rp-50-1'] },
  completedScenes: ['ch04.s40', 'ch03.s18b'],
  choices: {}, unlocks: [], deck: {}, ownedCards: {}, boxes: 0,
  claimedDocs: ['108'], claimedQuests: [], readEffects: ['解离'], seenIntros: [],
  analysis: [], completedMinigames: ['ch03.afterglow'],
  settings: { scale: 'auto', font: 'normal', motion: 'auto', contrast: 'normal', scanlines: true, spoilers: false, audio: { bgm: 60, sfx: 70, mute: true }, lang: 'zh' },
  history: [],
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript((seed) => {
    localStorage.setItem('odw.save.v1', JSON.stringify(seed));
    sessionStorage.setItem('odw.session.v1', JSON.stringify({ booted: true, loggedIn: true, loginAt: '2026-11-17T00:00:00.000Z' }));
    sessionStorage.setItem('odw.test.consent', '1');
  }, SAVE);
});

test('main-complete home button becomes escape; abort loses nothing', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByRole('button', { name: '逃离高原' })).toBeVisible();
  await page.getByRole('button', { name: '逃离高原' }).click();
  await expect(page.getByText('你本人不会消失')).toBeVisible();
  await page.getByRole('button', { name: '留下' }).click();
  await page.waitForURL('**/#/');
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('odw.save.v1')!));
  expect(save.completedScenes).toContain('ch04.s40');
});

test('escape ritual wipes save, keeps meta, shows escaped mark', async ({ page }) => {
  await page.goto('/#/escape');
  await page.getByRole('button', { name: '逃离', exact: true }).click();
  await page.getByRole('button', { name: '全部放下' }).click();
  await page.getByRole('button', { name: '去放下' }).click(); // collect->review
  await page.getByRole('button', { name: '去放下' }).click(); // review->commit
  await page.getByRole('textbox', { name: '输入「看海」以放下。' }).fill('看海');
  await page.getByRole('button', { name: '看海', exact: true }).click();
  await expect(page.getByText('感谢您的阅读。')).toBeVisible({ timeout: 30000 });
  const after = await page.evaluate(() => ({
    save: JSON.parse(localStorage.getItem('odw.save.v1')!),
    meta: localStorage.getItem('odw.meta.v1'),
  }));
  expect(after.save.completedScenes).toEqual([]);
  expect(after.meta).toBeTruthy();
  await page.getByRole('button', { name: '已逃离' }).click();
  await expect(page.getByTestId('escaped-mark')).toBeVisible();
});

test('reset mode clears save without meta', async ({ page }) => {
  await page.goto('/#/escape?mode=reset');
  await page.getByRole('button', { name: '逃离', exact: true }).click();
  await page.getByRole('button', { name: '去放下' }).click(); // review->commit
  await page.getByRole('textbox', { name: '输入「看海」以放下。' }).fill('看海');
  await page.getByRole('button', { name: '看海', exact: true }).click();
  await expect(page.getByText('档案已清空。')).toBeVisible({ timeout: 30000 });
  const after = await page.evaluate(() => ({
    save: JSON.parse(localStorage.getItem('odw.save.v1')!),
    meta: localStorage.getItem('odw.meta.v1'),
  }));
  expect(after.save.completedScenes).toEqual([]);
  expect(after.meta).toBeNull();
});
