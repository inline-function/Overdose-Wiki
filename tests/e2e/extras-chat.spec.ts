import { expect, test } from '@playwright/test';

const SAVE = {
  version: 1,
  consent: { version: 2, acceptedAt: '2026-11-17T00:00:00.000Z' },
  progress: { beat: 0, reportId: '7', segmentId: 'ch01.s01', sceneId: 'ch01.s01' },
  read: {},
  completedScenes: [],
  choices: {},
  unlocks: [],
  deck: {},
  ownedCards: {},
  boxes: 0,
  claimedDocs: [],
  claimedQuests: [],
  readEffects: [],
  seenIntros: [],
  analysis: [],
  completedMinigames: [],
  warTable: { goto: 50, chicken: 50, trust: 50, archive: 50, escalation: 1, decisions: {}, flags: [] },
  settings: {
    scale: 'auto',
    font: 'normal',
    motion: 'reduce',
    contrast: 'normal',
    scanlines: false,
    spoilers: true,
    audio: { bgm: 0, sfx: 0, mute: true },
  },
  history: [],
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript((save) => {
    localStorage.setItem('odw.save.v1', JSON.stringify(save));
    sessionStorage.setItem('odw.session.v1', JSON.stringify({ booted: true, loggedIn: true }));
    sessionStorage.setItem('odw.test.consent', '1');
  }, SAVE);
});

test('sidebar exposes extras and the 20 chat record', async ({ page }) => {
  await page.goto('/#/');
  const extrasLink = page.getByRole('link', { name: '番外' });
  await expect(extrasLink).toBeVisible();
  await extrasLink.click();
  await expect(page).toHaveURL(/#\/extras$/);
  await expect(page.getByRole('link', { name: /20 · 至此证明完毕/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /030 · 面对现实/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /归行记/ })).toBeVisible();
  await expect(
    page.getByRole('button', { name: /普瑞巴林它把我逼到了自杀的地步/ }),
  ).toContainText('散页改排');
  await expect(page.getByRole('button', { name: /余晖多样性/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /于是od把我杀死了/ })).toBeVisible();
  await expect(
    page.getByRole('button', { name: /优米对认知的篡改有多可怕/ }),
  ).toHaveCount(0);
  await expect(page.getByText('番外卷 / 聊天记录')).toHaveCount(0);
  await expect(page.getByText('番外卷 / 已改编场景')).toHaveCount(0);
  await expect(page.getByText('报告与档案')).toHaveCount(0);
  await expect(page.getByText('处理者笔记')).toHaveCount(0);
});

test('side scenes are presented as chat records', async ({ page }) => {
  const unlocked = {
    ...SAVE,
    completedScenes: ['ch01.s14', 'ch02.s24', 'ch03.s01'],
  };
  await page.addInitScript((save) => {
    localStorage.setItem('odw.save.v1', JSON.stringify(save));
  }, unlocked);
  await page.goto('/#/extras');

  const card = page.getByRole('link', { name: /普瑞巴林它把我逼到了自杀的地步/ });
  await expect(card).toContainText('聊天记录');
  await expect(card).toHaveAttribute('href', /\/extras\/scene\/side-32$/);
  await card.click();

  await expect(page).toHaveURL(/#\/extras\/scene\/side-32$/);
  await expect(
    page.getByRole('heading', { name: '普瑞巴林它把我逼到了自杀的地步' }),
  ).toHaveCount(1);
  await expect(page.getByRole('log')).toBeVisible();
  await expect(page.getByText('一、断药第一天')).toBeVisible();
  await expect(page.getByText('我中午才醒。')).toBeVisible();

  for (let i = 0; i < 60; i += 1) {
    const next = page.getByRole('button', { name: '继续' });
    if ((await next.count()) === 0) break;
    await next.click();
  }
  await expect(page.getByText('记录结束')).toBeVisible();
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const raw = JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}') as {
          read?: Record<string, string[]>;
        };
        return raw.read?.['side-32'] ?? [];
      }),
    )
    .toContain('chat-side-32');

  await page.getByRole('link', { name: '返回番外', exact: true }).click();
  await expect(
    page.getByRole('link', { name: /普瑞巴林它把我逼到了自杀的地步/ }),
  ).toContainText('已读');
});

test('归行记 opens as a chat record', async ({ page }) => {
  await page.goto('/#/extras');
  const card = page.getByRole('link', { name: /归行记/ });
  await expect(card).toContainText('番外');
  await card.click();

  await expect(page).toHaveURL(/#\/extras\/guixing$/);
  await expect(page.getByRole('heading', { name: '归行记' })).toHaveCount(1);
  await expect(page.getByRole('log')).toBeVisible();
  await expect(page.getByText('记录说明')).toBeVisible();
  await expect(page.getByText('八月二十八日夜', { exact: true })).toBeVisible();
  await expect(
    page.getByText('境母突然一个电话过来，担心境哪去了，怀疑她 o 或喝多了出门。'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: '继续' })).toBeVisible();
});

test('contact story 030 opens from extras and archives separately', async ({ page }) => {
  await page.goto('/#/extras');
  const card = page.getByRole('link', { name: /030 · 面对现实/ });
  await expect(card).toBeVisible();
  await expect(card).toContainText('约 6 分钟');
  await card.click();
  await expect(page).toHaveURL(/#\/extras\/030$/);
  await expect(page.getByRole('heading', { name: '面对现实' })).toHaveCount(1);
  await expect(page.getByText('89 号报告正文未收录')).toBeVisible();
  await expect(page.getByText('与 处理者 · 2026.11.19')).toBeVisible();

  for (let i = 0; i < 50; i += 1) {
    const next = page.getByRole('button', { name: '继续' });
    if ((await next.count()) === 0) break;
    await next.click();
  }

  await expect(page.getByText('记录结束')).toBeVisible();
  await expect(page.getByText('归档', { exact: true })).toBeVisible();
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const raw = JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}') as {
          read?: Record<string, string[]>;
        };
        return raw.read?.['030'] ?? [];
      }),
    )
    .toContain('extra-030');

  await page.getByRole('link', { name: '返回番外', exact: true }).click();
  await expect(page.getByRole('link', { name: /030 · 面对现实/ })).toContainText('已读');
});

test('chat record reveals one frame per click and archives at the end', async ({ page }) => {
  await page.goto('/#/extras/20');
  await expect(page.getByRole('heading', { name: '至此证明完毕' })).toHaveCount(1);
  await expect(page.getByText('记录说明')).toBeVisible();
  await expect(page.getByText('药效好久！现在还有余波。')).toBeVisible();

  await page.getByRole('button', { name: '继续' }).click();
  await expect(page.getByText('4/42')).toBeVisible();

  for (let i = 0; i < 50; i += 1) {
    const next = page.getByRole('button', { name: '继续' });
    if ((await next.count()) === 0) break;
    await next.click();
  }

  await expect(page.getByText('记录结束')).toBeVisible();
  await expect(page.getByText('处理者按')).toBeVisible();
  await expect(page.getByText('2024.04.21 归档')).toBeVisible();
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const raw = JSON.parse(localStorage.getItem('odw.save.v1') ?? '{}') as {
          read?: Record<string, string[]>;
        };
        return raw.read?.['20'] ?? [];
      }),
    )
    .toContain('chat-20');
});
