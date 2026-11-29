import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from './fixtures';

async function expectNoAxe(page: Page, label: string) {
  if (test.info().project.name !== 'chromium') return;
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations, label).toEqual([]);
}

async function visit(page: Page, reply: RegExp) {
  await page.getByTestId('as-open-visit').click();
  await page.getByTestId('as-visit').getByRole('button', { name: reply }).click();
  await page.waitForTimeout(60);
}

async function action(page: Page, title: RegExp, choice: RegExp) {
  await page.getByTestId('as-table').getByRole('button', { name: title }).click();
  await page.getByRole('button', { name: choice }).click();
  await page.waitForTimeout(60);
}

async function council(page: Page, lobbyCount: number) {
  const lobbies = await page.getByRole('button', { name: /游说 1PC/ }).all();
  for (let index = 0; index < Math.min(lobbyCount, lobbies.length); index += 1) {
    await lobbies[index].click();
  }
  await page.getByTestId('as-vote').click();
  await page.waitForTimeout(70);
}

async function endNight(page: Page) {
  await page.getByTestId('as-end-turn').click();
  await page.getByTestId('as-next-turn').click();
  await page.waitForTimeout(70);
}

test('afterstory entry: split DLC card, cover and first turn', async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.setViewportSize({ width: 960, height: 540 });
  await page.goto('/#/');
  const entry = page.getByRole('link', { name: /在漫长岁月之后/ });
  await expect(entry).toBeVisible();
  await expect(entry).toContainText('8 回合');
  await expect(page.getByRole('button', { name: /稍尽春风/ })).toBeVisible();

  await entry.click();
  await expect(page.getByRole('heading', { name: '在漫长岁月之后' })).toBeVisible();
  await expect(page.getByText('AFTERSTORY // 之后')).toBeVisible();
  await expect(page.getByText('非正史')).toHaveCount(0);
  await expect(page.getByText(/不是第五章|不改变主线/)).toHaveCount(0);
  await expectNoAxe(page, 'cover');

  await page.getByRole('button', { name: /打开档案/ }).click();
  await expect(page.getByTestId('as-map').getByRole('button')).toHaveCount(100);
  await expect(page.getByTestId('as-turn-title')).toHaveText('回来');
  await expect(page.getByText('减害 50%')).toBeVisible();
  await expect(page.getByText('群众 36 格 · 活跃 64')).toBeVisible();
  await expectNoAxe(page, 'brief');

  await page.getByTestId('as-open-visit').click();
  await expect(page.getByTestId('as-visit')).toContainText('减害值班人');
  await expectNoAxe(page, 'visit');
  await page.getByTestId('as-visit').getByRole('button', { name: /先坐下/ }).click();

  await expect(page.getByTestId('as-table')).toBeVisible();
  await expect(page.getByTestId('as-table').getByRole('button', { name: /培训值班人/ })).toBeVisible();
  await expectNoAxe(page, 'table');
  await page.getByTestId('as-manual-open').click();
  await expect(page.getByRole('heading', { name: '新药圈共用手册' })).toBeVisible();
  await expect(page.getByText('名字与边界')).toBeVisible();
  await expectNoAxe(page, 'manual');
  await page.getByRole('button', { name: /关闭手册/ }).click();

  await page.getByTestId('as-log-open').click();
  const receipts = page.getByRole('dialog', { name: '本周回执' });
  await expect(receipts).toBeVisible();
  await expect(receipts).toContainText('只记已发生的事');
  await expectNoAxe(page, 'receipts');
  await page.getByRole('button', { name: '关闭回执' }).click();

  await page.getByRole('button', { name: '派别理念' }).click();
  const help = page.getByRole('dialog', { name: '谁在这张桌子上' });
  await expect(help).toBeVisible();
  await expect(help.getByRole('heading', { name: '减害' })).toBeVisible();
  await expect(help.getByRole('heading', { name: '自由左' })).toBeVisible();
  await expect(help.getByRole('heading', { name: '自由右' })).toBeVisible();
  await expect(help.getByRole('heading', { name: '群众' })).toBeVisible();
  await expect(help.locator('svg')).toHaveCount(4);
  await expectNoAxe(page, 'factions');
  await page.getByRole('button', { name: '关闭派别说明' }).click();

  await page.getByTestId('as-meter-exposure').click();
  const meterInfo = page.getByTestId('as-meter-info');
  await expect(meterInfo).toContainText('按比例触发外界观察');
  await expect(meterInfo).toContainText('当前未进入警戒范围');
  await page.getByRole('button', { name: '关闭说明' }).click();

  expect(errors).toEqual([]);
});

test('afterstory full game: death, resume and the new-circle ending', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.setViewportSize({ width: 960, height: 540 });
  await page.goto('/#/afterstory');
  await page.getByRole('button', { name: /打开档案/ }).click();
  await expect(page.getByTestId('afterstory-game')).toHaveAttribute('data-phase', 'brief');

  // Freeze the run seed so the two weighted lobby rolls are repeatable.
  await page.waitForFunction(() => Boolean(JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}').afterstory?.active));
  await page.addInitScript(() => {
    const save = JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}');
    if (save.afterstory?.active) {
      save.afterstory.active.seed = 42;
      localStorage.setItem('odw.save.v1', JSON.stringify(save));
    }
  });
  await page.reload();
  await expect(page.getByTestId('afterstory-game')).toHaveAttribute('data-phase', 'brief');

  await visit(page, /先坐下/);
  await action(page, /旧 OD 公约/, /修订/);
  await expect(page.getByTestId('as-council')).toBeVisible();
  await expect(page.getByTestId('as-council')).toContainText('总票权 65');
  await expect(page.getByTestId('as-council')).toContainText('游说 1PC');
  await council(page, 2);
  await expectNoAxe(page, 'council');
  await action(page, /传播信息/, /发出这一周的值班表/);
  await endNight(page);

  await visit(page, /先听完/);
  await action(page, /起草手册/, /药圈/);
  await council(page, 2);
  await action(page, /传播信息/, /发出这一周的值班表/);
  await page.getByTestId('as-end-turn').click();
  await expect(page.getByTestId('afterstory-game')).toHaveAttribute('data-phase', 'interlude');
  await expect(page.getByTestId('as-interlude')).toBeVisible();
  await expect(page.getByText('2026 年 2 月 2 日')).toBeVisible();
  await expect(page.getByText(/镜音/).first()).toBeVisible();
  await expect(page.getByText('非正史')).toHaveCount(0);
  await expectNoAxe(page, 'interlude');
  await page.getByRole('button', { name: /先处理看护与急救/ }).click();
  await expect(page.getByTestId('as-turn-title')).toHaveText('春节');

  await page.getByTestId('as-open-visit').click();
  await expect(page.getByTestId('as-visit')).toBeVisible();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByTestId('afterstory-game')).toHaveAttribute('data-phase', 'visit');
  await expect(page.getByTestId('as-turn-title')).toHaveText('春节');
  await page.getByTestId('as-visit').getByRole('button', { name: /先问那天谁陪着他/ }).click();

  await action(page, /发表言论/, /温和/);
  await action(page, /传播信息/, /发出这一周的值班表/);
  await endNight(page);

  await visit(page, /只确认事实/);
  await action(page, /发表言论/, /温和/);
  await action(page, /传播信息/, /发出这一周的值班表/);
  await endNight(page);

  await visit(page, /先保证不曝光急救站/);
  await action(page, /起草手册/, /先叫救护车/);
  await council(page, 0);
  await action(page, /急救/, /先叫救护车/);
  await endNight(page);

  await visit(page, /承认知识会伤人/);
  await action(page, /起草手册/, /全公开/);
  await council(page, 0);
  await action(page, /培训值班人/, /只交接电话和地址/);
  await endNight(page);

  await visit(page, /拒绝旧渠道/);
  await action(page, /起草手册/, /选举/);
  await council(page, 0);
  await endNight(page);

  await visit(page, /先让四席签字/);
  await action(page, /召开成立会/, /现在召开成立会/);
  await expect(page.getByTestId('as-ending')).toBeVisible();
  await expect(page.getByTestId('as-ending')).toHaveAttribute('data-ending', 'new-circle');
  await expect(page.getByTestId('as-ending')).toContainText('减害');
  await expectNoAxe(page, 'ending');

  await expect
    .poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}').afterstory?.seenEndings ?? []))
    .toContain('new-circle');

  const endedRun = await page.evaluate(() => JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}').afterstory?.active);

  await page.getByTestId('as-ending-exit').click();
  await expect(page.getByRole('heading', { name: '在漫长岁月之后' })).toBeVisible();
  await expect
    .poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}').afterstory?.active ?? null))
    .toBeNull();
  await expect(page.getByTestId('as-seen-endings')).toContainText('已归档');
  await expect(page.getByRole('button', { name: /继续档案/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /打开档案/ })).toBeVisible();

  // 模拟旧存档仍把结局 run 留在 active：重新进入也必须落到入口页。
  await page.evaluate((run) => {
    const save = JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}');
    save.afterstory = { ...(save.afterstory ?? {}), active: run };
    localStorage.setItem('odw.save.v1', JSON.stringify(save));
  }, endedRun);
  await page.reload();
  await expect(page.getByRole('heading', { name: '在漫长岁月之后' })).toBeVisible();
  await expect(page.getByRole('button', { name: /继续档案/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /打开档案/ })).toBeVisible();

  // 退出结局后重新进入，应开一份新档案，而不是把已结束的 run 再显示一遍。
  await page.getByRole('button', { name: /打开档案/ }).click();
  await expect(page.getByTestId('as-turn-title')).toHaveText('回来');
  await expect(page.getByTestId('as-ending')).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('afterstory feedback: warning action, meter explanation and external event', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 960, height: 540 });
  await page.goto('/#/afterstory');
  await page.getByRole('button', { name: /打开档案/ }).click();
  await page.waitForFunction(() => Boolean(JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}').afterstory?.active));

  await page.addInitScript(() => {
    const save = JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}');
    const run = save.afterstory?.active;
    if (!run) return;
    run.seed = 42;
    run.phase = 'table';
    run.replied = true;
    run.meters.exposure = 58;
    run.meters.chaos = 0;
    run.meters.trust = 60;
    localStorage.setItem('odw.save.v1', JSON.stringify(save));
  });
  await page.reload();
  await expect(page.getByTestId('as-table')).toBeVisible();

  await page.getByTestId('as-table').getByRole('button', { name: /传播信息/ }).click();
  await page.getByRole('button', { name: /发出这一周的值班表/ }).click();
  const exposure = page.getByTestId('as-meter-exposure');
  await expect(exposure).toHaveAttribute('aria-label', /警戒/);
  await expect(exposure).toHaveClass(/meterWarn/);
  const spread = page.getByTestId('as-table').getByRole('button', { name: /传播信息/ });
  await expect(spread).toHaveClass(/actionWarn/);
  await expect(spread.getByLabel('进入警戒')).toBeVisible();

  await exposure.click();
  const info = page.getByTestId('as-meter-info');
  await expect(info).toContainText('当前已在警戒范围');
  await expect(info).toContainText('掷一次外界观察');
  await expect(page.getByTestId('as-external-chance')).toContainText('10%');
  await page.getByRole('button', { name: '关闭说明' }).click();

  await page.addInitScript(() => {
    const save = JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}');
    const run = save.afterstory?.active;
    if (!run) return;
    run.phase = 'table';
    run.turn = 4;
    run.meters.exposure = 100;
    run.meters.chaos = 0;
    localStorage.setItem('odw.save.v1', JSON.stringify(save));
  });
  await page.reload();
  await expect(page.getByTestId('as-table')).toBeVisible();
  await page.getByTestId('as-end-turn').click();
  await expect(page.getByTestId('as-external-event')).toBeVisible();
  await expect(page.getByTestId('as-external-event').locator('p').first()).toContainText('外界观察');
  await expectNoAxe(page, 'external');
});


test('afterstory cover lists archived endings', async ({ page }) => {
  await page.addInitScript(() => {
    const save = JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}');
    save.afterstory = { seenEndings: ['new-circle', 'clinic'] };
    localStorage.setItem('odw.save.v1', JSON.stringify(save));
  });
  await page.goto('/#/afterstory');
  const archive = page.getByTestId('as-seen-endings');
  await expect(archive).toContainText('已归档 2/7');
  await expect(archive).toContainText('新药圈');
  await expect(archive).toContainText('急救站');
});

test.describe('afterstory opening', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('plays the canvas intro, skips into the game and can be rewatched', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 540 });
    await page.goto('/#/afterstory');
    await page.getByRole('button', { name: /打开档案/ }).click();
    await expect(page.getByTestId('chapter-opening')).toBeVisible();
    await expect(page.getByTestId('opening-canvas')).toHaveAttribute('aria-label', '《在漫长岁月之后》开场动画');
    await expectNoAxe(page, 'opening');
    await page.getByRole('button', { name: '跳过' }).click();
    await expect(page.getByTestId('as-map')).toBeVisible();

    await page.getByRole('button', { name: '退出' }).click();
    await expect(page.getByRole('button', { name: /重看开场/ })).toBeVisible();
    await page.getByRole('button', { name: /重看开场/ }).click();
    await expect(page.getByTestId('chapter-opening')).toBeVisible();
    await page.getByRole('button', { name: '跳过' }).click();
    await expect(page.getByRole('button', { name: /继续档案/ })).toBeVisible();
  });
});
