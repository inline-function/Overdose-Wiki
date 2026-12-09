import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

async function unlockDlc(page: Page) {
  await page.goto('/#/');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const raw = localStorage.getItem('odw.save.v1');
    if (!raw) return;
    const save = JSON.parse(raw);
    save.completedScenes = ['ch01.s14'];
    localStorage.setItem('odw.save.v1', JSON.stringify(save));
  });
  await page.reload();
  await page.waitForTimeout(300);
}

test('dlc2 entry, cover and prototype flow', async ({ page }) => {
  await unlockDlc(page);
  await page.goto('/#/');
  const entry = page.getByRole('link', { name: /行将就木|At Death/ });
  await expect(entry).toBeVisible();

  await entry.click();
  await expect(page).toHaveURL(/#\/dlc2\/cover/);
  await expect(page.getByRole('heading', { name: /行将就木|At Death/ })).toBeVisible();
  await page.getByRole('button', { name: /进入病房|Enter the ward/ }).click();

  await expect(page).toHaveURL(/#\/dlc2$/);
  await expect(page.getByRole('heading', { name: /病房|Ward/ })).toBeVisible();
  await page.getByRole('button', { name: /进入病房|Enter the ward/ }).click();

  await expect(page).toHaveURL(/#\/dlc2\/battle/);
  await expect(page.getByText(/函子|Functor/).first()).toBeVisible();
});

test('dlc2 cover is axe clean', async ({ page }) => {
  await unlockDlc(page);
  await page.goto('/#/dlc2/cover');
  await expect(page.getByRole('heading', { name: /行将就木|At Death/ })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test('dlc2 item dialog uses one charge', async ({ page }) => {
  await unlockDlc(page);
  await page.goto('/#/dlc2/battle');
  await expect(page.getByRole('button', { name: /纳洛酮|Naloxone|氟马西尼|Flumazenil|赛庚啶|Cyproheptadine|氟哌啶醇|Haloperidol|美金刚|Memantine|锤子|Hammer|活性炭|Activated charcoal|氧气面罩|Oxygen mask|约束带|Restraint strap/ }).first()).toBeVisible();
  await page.getByRole('button', { name: /纳洛酮|Naloxone|氟马西尼|Flumazenil|赛庚啶|Cyproheptadine|氟哌啶醇|Haloperidol|美金刚|Memantine|锤子|Hammer|活性炭|Activated charcoal|氧气面罩|Oxygen mask|约束带|Restraint strap/ }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: /使用|Use/ }).click();
  await expect(page.getByText(/本回合 ×[01]|This round ×[01]/)).toBeVisible();
});


test('dlc2 battle plays a round', async ({ page }) => {
  await unlockDlc(page);
  await page.goto('/#/dlc2/battle');
  await expect(page.locator('[data-phase]').first()).toHaveAttribute('data-phase', 'select', { timeout: 6000 });
  await page.locator('img[src*="capsule-1"]').first().click();
  await expect(page.getByText(/第 2 回合|Round 2/)).toBeVisible({ timeout: 6000 });
});
