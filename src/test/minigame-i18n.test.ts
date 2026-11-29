import { afterEach, describe, expect, it } from 'vitest';
import { getMiniGame, miniGameList } from '../content/minigames';
import { applyLocale } from '../i18n/locale';

afterEach(() => applyLocale('zh'));

describe('minigame localization', () => {
  it('serves the Chinese game by default', () => {
    const data = getMiniGame('ch01.afterglow');
    expect(data?.title).toBe('余晖');
    expect(data?.kind).toBe('memory-collage');
  });

  it('serves the English mirror for every translated id', () => {
    applyLocale('en');
    const data = getMiniGame('ch01.afterglow');
    expect(data?.title).toBe('Afterglow');
    expect(data?.kind).toBe('memory-collage');
    expect((data as { fragments: { label: string }[] }).fragments[0].label).toBe('Spring Festival');

    const chat = getMiniGame('ch01.chat-triage');
    expect(chat?.title).toContain('Answering one by one');
    expect((chat as { questions: { text: string }[] }).questions[0].text).toContain('sertraline');

    const trip = getMiniGame('ch01.trip-timeline');
    expect((trip as { cards: { label: string }[] }).cards.some((card) => card.label === 'First od')).toBe(true);
  });

  it('has an English file for every Chinese minigame', () => {
    applyLocale('en');
    for (const game of miniGameList()) {
      expect(game.title, game.id).not.toMatch(/[\u4e00-\u9fff]/);
    }
  });

  it('keeps the list ids and kinds identical', () => {
    applyLocale('en');
    const zhList = miniGameList();
    applyLocale('zh');
    const baseList = miniGameList();
    expect(zhList.map((item) => item.id)).toEqual(baseList.map((item) => item.id));
    expect(zhList.map((item) => item.kind)).toEqual(baseList.map((item) => item.kind));
  });
});
