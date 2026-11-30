import { test, expect } from '@playwright/test';

const BASE_SAVE = {
  version: 1,
  consent: { version: 2, acceptedAt: '2026-11-17T00:00:00.000Z' },
  progress: { beat: 0, reportId: '7', segmentId: 'ch01.s01', sceneId: 'ch01.s01' },
  read: {},
  completedScenes: [],
  choices: {},
  unlocks: [],
  deck: {},
  ownedCards: {},
  boxes: 30,
  claimedDocs: [],
  claimedQuests: [],
  readEffects: [],
  seenIntros: [],
  analysis: [],
  completedMinigames: [],
  warTable: {
    goto: 50,
    chicken: 50,
    trust: 50,
    archive: 50,
    escalation: 1,
    decisions: {},
    flags: [],
  },
  settings: {
    scale: '2',
    font: 'normal',
    motion: 'reduce',
    contrast: 'normal',
    scanlines: true,
    spoilers: false,
    audio: { bgm: 0, sfx: 0, mute: true },
    lang: 'zh',
  },
  history: [],
};

async function seed(
  page: import('@playwright/test').Page,
  options: { loggedIn?: boolean; consentVersion?: number; lang?: 'zh' | 'en' } = {},
) {
  const save = structuredClone(BASE_SAVE);
  save.consent.version = options.consentVersion ?? 2;
  if (options.lang) save.settings.lang = options.lang;
  await page.addInitScript(
    ({ seedSave, loggedIn }) => {
      localStorage.setItem('odw.save.v1', JSON.stringify(seedSave));
      sessionStorage.setItem(
        'odw.session.v1',
        JSON.stringify({ booted: true, loggedIn, loginAt: '2026-11-17T00:00:00.000Z' }),
      );
      sessionStorage.setItem('odw.test.consent', '1');
    },
    { seedSave: save, loggedIn: options.loggedIn ?? true },
  );
}

test.describe('i18n: default locale and switch', () => {
  test.use({ locale: 'en-US' });

  test('browser language alone never flips the game to English', async ({ page }) => {
    await seed(page, { loggedIn: false });
    await page.goto('/#/login');
    await expect(page.getByTestId('login').getByText('ODW 登录')).toBeVisible();
    await expect(page.getByRole('button', { name: 'PLAY IN ENGLISH' })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.lang)).resolves.toBe('zh-CN');
  });

  test('PLAY IN ENGLISH switches the login screen, 以中文游玩 switches back', async ({ page }) => {
    await seed(page, { loggedIn: false });
    await page.goto('/#/login');

    await page.getByRole('button', { name: 'PLAY IN ENGLISH' }).click();
    await expect(page.getByTestId('login').getByText('ODW Login')).toBeVisible();
    await expect(page.getByRole('button', { name: 'LOG IN' })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.lang)).resolves.toBe('en');

    await page.getByRole('button', { name: '以中文游玩' }).click();
    await expect(page.getByTestId('login').getByText('ODW 登录')).toBeVisible();
    await expect(page.getByRole('button', { name: '登录' })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.lang)).resolves.toBe('zh-CN');
  });

  test('?lang=en opens the login screen in English', async ({ page }) => {
    await seed(page, { loggedIn: false });
    await page.goto('/?lang=en#/login');
    await expect(page.getByTestId('login').getByText('ODW Login')).toBeVisible();
    await expect(page.getByRole('button', { name: '以中文游玩' })).toBeVisible();
  });

  test('consent gate renders English text when the locale is English', async ({ page }) => {
    await seed(page, { loggedIn: true, consentVersion: 0 });
    await page.goto('/?lang=en#/');
    await expect(page.getByTestId('consent-gate')).toBeVisible();
    await expect(page.getByTestId('consent-gate').getByText('Before You Are Recorded')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Psychological warning' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Agree and enter' })).toBeVisible();
  });

  test('clearing the save keeps the chosen language', async ({ page }) => {
    await seed(page, { lang: 'en' });
    await page.goto('/#/settings');
    await expect(page.evaluate(() => document.documentElement.lang)).resolves.toBe('en');

    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    await page.getByRole('button', { name: 'Escape', exact: true }).click();
    await page.getByRole('button', { name: 'Proceed' }).click();
    await page.getByRole('textbox', { name: 'Type "sea" to let go.' }).fill('sea');
    await page.getByRole('button', { name: 'sea', exact: true }).click();
    await expect(page.getByText('The archive is cleared.')).toBeVisible({ timeout: 30000 });
    await expect(page.evaluate(() => document.documentElement.lang)).resolves.toBe('en');
  });
  test('home, effects, kit and documents read in English', async ({ page }) => {
    await seed(page, { lang: 'en' });
    await page.goto('/#/');
    await expect(page.getByText(/Founded by Gotō/)).toBeVisible();
    await expect(page.getByText('This is only a mirage.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue →' })).toBeVisible();

    await page.goto('/#/effects');
    await expect(page.getByRole('heading', { name: 'Effects', level: 1 })).toBeVisible();
    await expect(page.getByText('Effect entry').first()).toBeVisible();

    await page.goto('/#/deck');
    await expect(page.getByRole('heading', { name: 'Kit', level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save deck' })).toBeVisible();

    await page.goto('/#/docs');
    await expect(page.getByRole('heading', { name: 'Documents', level: 1 })).toBeVisible();

    await page.goto('/#/settings');
    await expect(page.getByRole('heading', { name: 'Options', level: 1 })).toBeVisible();
    await expect(page.getByText('Allow spoilers')).toBeVisible();
  });

  test('report pages read in English', async ({ page }) => {
    await seed(page);
    await page.goto('/?lang=en#/report/0');
    await expect(page.getByText('Assorted Reports').first()).toBeVisible();
    await expect(page.getByText(/Who knows what will turn up/).first()).toBeVisible();

    await page.goto('/?lang=en#/report/20');
    await expect(page.getByText("The Afterglow's Memory Recovery").first()).toBeVisible();
    await expect(page.getByText(/Pochi, I o'd heavy last night/).first()).toBeVisible();
  });
  test('extras page and chat records read in English', async ({ page }) => {
    await seed(page);
    await page.goto('/?lang=en#/extras');
    await expect(page.getByRole('heading', { name: 'Extras', level: 1 })).toBeVisible();
    const sidebar = page.getByRole('complementary', { name: 'Wiki sidebar' });
    await expect(sidebar.getByRole('link', { name: 'Story' })).toBeVisible();
    await expect(sidebar.getByRole('link', { name: 'Settings' })).toBeVisible();
    await expect(page.getByText('Record of the Return')).toBeVisible();
    await expect(page.getByText(/Contact correspondence/).first()).toBeVisible();

    await page.goto('/?lang=en#/extras/guixing');
    await expect(page.getByText('Record of the Return').first()).toBeVisible();
    await expect(page.getByText('August 28, night')).toBeVisible();
    const advance = page.getByRole('button', { name: 'Continue' });
    await expect(advance).toBeVisible();
    for (let click = 0; click < 6; click += 1) await advance.click();
    await expect(page.getByText(/Jing arrived/)).toBeVisible();
    await expect(page.getByText('Read only')).toBeVisible();
  });

  test('no Chinese text leaks on the main English pages', async ({ page }) => {
    await seed(page);
    const routes = [
      '/',
      '/effects',
      '/kit',
      '/docs',
      '/archive',
      '/extras',
      '/drugs',
      '/deck',
      '/boxes',
      '/analysis',
      '/settings',
      '/report/7',
      '/report/7/replay/ch01.s05',
      '/chapters',
      '/history',
      '/drugs/ethanol',
      '/effects/%E8%A7%A3%E7%A6%BB',
      '/extras/guixing',
      '/analysis/dxm',
      '/report/7/replay/ch02.s10',
      '/report/7/replay/ch03.s06',
      '/afterstory',
      '/search?q=od',
      '/about',
    ];
    const failures: string[] = [];
    for (const route of routes) {
      await page.goto('/?lang=en#' + route);
      await page
        .waitForFunction(() => !document.body.innerText.includes('Loading the archive'), null, { timeout: 15000 })
        .catch(() => undefined);
      await page.waitForTimeout(200);
      const text = await page.evaluate(() => document.body.innerText);
      const visible = text.match(/[\u4e00-\u9fff]{1,12}/);
      const hits = await page.evaluate(() => {
        const out: string[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const value = node.textContent ?? '';
          if (/[\u4e00-\u9fff]/.test(value)) {
            const parent = node.parentElement;
            out.push((parent?.tagName ?? '?') + '|' + (parent?.className ?? '') + '|' + value.trim().slice(0, 60));
          }
        }
        return out.slice(0, 5);
      });
      if (visible || hits.length) failures.push(route + ' -> ' + (visible ? visible[0] : 'hidden') + ' :: ' + hits.join(' || '));
    }
    expect(failures).toEqual([]);
  });

  test('minigame overlay opens in English', async ({ page }) => {
    await seed(page);
    await page.goto('/?lang=en#/report/7/replay/ch01.s04');
    for (let i = 0; i < 8; i += 1) {
      if (await page.getByTestId('minigame-overlay').isVisible().catch(() => false)) break;
      await page.getByTestId('scene-wrap').click({ timeout: 1500 }).catch(() => undefined);
      await page.waitForTimeout(250);
    }
    const overlay = page.getByTestId('minigame-overlay');
    await expect(overlay).toBeVisible();
    const text = await overlay.innerText();
    expect(text).toMatch(/[A-Za-z]/);
    expect(text).not.toMatch(/[\u4e00-\u9fff]/);
  });

  test('drug index and dossiers read in English', async ({ page }) => {
    await seed(page);
    await page.goto('/?lang=en#/drugs');
    await expect(page.getByRole('heading', { name: 'Drug index', level: 1 })).toBeVisible();
    await expect(page.getByText('Ethanol').first()).toBeVisible();
    await expect(page.getByText('Sedative').first()).toBeVisible();
    await expect(page.getByText('Benzodiazepine').first()).toBeVisible();

    await page.goto('/?lang=en#/drugs/ethanol');
    await expect(page.getByText(/The most common sedative/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Single use' })).toBeVisible();
    await expect(page.getByText('Pharmacokinetics')).toBeVisible();
    await expect(page.getByText('Sedation').first()).toBeVisible();
  });

  test('the afterstory cover and table read in English', async ({ page }) => {
    await seed(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?lang=en#/afterstory');
    await expect(page.getByRole('heading', { name: 'After the Long Years' })).toBeVisible();
    await expect(page.getByText('Rebuilding the circle · eight turns · 2026.01—05')).toBeVisible();
    await expect(page.getByRole('button', { name: /Open the file/ })).toBeVisible();

    await page.getByRole('button', { name: /Open the file/ }).click();
    await expect(page.getByTestId('as-turn-title')).toHaveText('Coming Back');
    await page.getByRole('button', { name: /See the visitor/ }).click();
    await page.getByRole('button', { name: /Sit down first and let him finish/ }).click();
    await expect(page.getByText('Can this table still be used?')).toBeVisible();
    await expect(page.getByText('End this turn')).toBeVisible();
    await expect(page.getByRole('button', { name: /The old OD covenant/ })).toBeVisible();
  });
});