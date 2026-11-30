import { describe, expect, it } from 'vitest';
import { isMainComplete, getCollectItems, collectTotal } from '../game/completion';
import { readMeta, writeMeta, META_KEY } from '../game/escapeMeta';
import { clearStoredSave } from '../game/persistence';
import { defaultSave, type Save } from '../game/types';

function saveWith(p: Partial<Save>): Save { return { ...defaultSave(), ...p }; }

describe('escape completion', () => {
  it('main complete only when ch04.s40 done', () => {
    expect(isMainComplete(saveWith({ completedScenes: ['ch04.s40'] }))).toBe(true);
    expect(isMainComplete(saveWith({ completedScenes: ['ch01.s01'] }))).toBe(false);
  });
  it('collect bundles map save fields with real titles', () => {
    const s = saveWith({
      completedScenes: ['ch03.s18b'],
      read: { '50': ['rp-50-1'] },
      claimedDocs: ['108'],
      readEffects: ['解离'],
      completedMinigames: ['ch03.afterglow'],
    });
    const b = getCollectItems(s);
    const kinds = b.map((x) => x.kind);
    expect(kinds).toContain('scenes');
    expect(kinds).toContain('reports');
    expect(kinds).toContain('docs');
    expect(kinds).toContain('effects');
    expect(kinds).toContain('minigames');
    expect(collectTotal(b)).toBeGreaterThanOrEqual(5);
    const scenes = b.find((x) => x.kind === 'scenes')!;
    expect(scenes.items[0].title).toBe('汉堡');
  });
});

describe('escape meta survives wipe', () => {
  it('writeMeta then clearStoredSave keeps meta', () => {
    localStorage.removeItem(META_KEY);
    writeMeta(['至少你还有粮食。']);
    expect(readMeta()?.carried).toEqual(['至少你还有粮食。']);
    clearStoredSave();
    expect(readMeta()?.carried).toEqual(['至少你还有粮食。']);
    localStorage.removeItem(META_KEY);
  });
});
