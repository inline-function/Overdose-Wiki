import { afterEach, describe, expect, it } from 'vitest';
import {
  effectPromise,
  extraStoryPromise,
  getEffectMetas,
  getExtraStoryMetas,
  getReportMetas,
  reportPromise,
} from '../content/registry';
import { localizeHistory } from '../game/historyText';
import { applyLocale } from '../i18n/locale';

afterEach(() => applyLocale('zh'));

function cjkStrings(value: unknown, path = ''): string[] {
  if (typeof value === 'string') return /[\u4e00-\u9fff]/.test(value) ? [path + ' = ' + value.slice(0, 90)] : [];
  if (Array.isArray(value)) return value.flatMap((item, i) => cjkStrings(item, path + '[' + i + ']'));
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .filter(([k]) => k !== 'id')
      .flatMap(([k, v]) => cjkStrings(v, path + '.' + k));
  }
  return [];
}

describe('English content overlays', () => {
  it('report bodies carry no Chinese', async () => {
    applyLocale('en');
    const problems: string[] = [];
    for (const meta of getReportMetas()) {
      const report = await reportPromise(meta.id);
      if (report) problems.push(...cjkStrings(report, meta.id));
    }
    expect(problems.slice(0, 12)).toEqual([]);
  });

  it('effect pages carry no Chinese', async () => {
    applyLocale('en');
    const problems: string[] = [];
    for (const meta of getEffectMetas()) {
      const effect = await effectPromise(meta.id);
      if (effect) problems.push(...cjkStrings(effect, meta.id));
    }
    expect(problems.slice(0, 12)).toEqual([]);
  });

  it('history labels translate stored Chinese entries', () => {
    applyLocale('en');
    const base = { at: '2026-01-01T00:00:00.000Z', href: '#/', kind: 'scene' as const };
    expect(localizeHistory({ ...base, label: '已读 RP-7-12' })).toBe('Read RP-7-12');
    expect(localizeHistory({ ...base, label: '打开报告 51' })).toBe('Opened report 51');
    expect(localizeHistory({ ...base, label: '编辑了报告 7 · 余晖' })).toBe('Edited report 7 · Imaginary Root');
    expect(localizeHistory({ ...base, label: '归档了 ch01.s03 昏迷' })).toMatch(/^Archived ch01\.s03 /);
    expect(localizeHistory({ ...base, label: '解锁了效果 · 解离' })).toBe('Unlocked effect · Dissociation');
  });

  it('extra stories carry no Chinese', async () => {
    applyLocale('en');
    const problems: string[] = [];
    for (const meta of getExtraStoryMetas()) {
      const story = await extraStoryPromise(meta.id);
      if (story) problems.push(...cjkStrings(story, meta.id));
    }
    expect(problems.slice(0, 12)).toEqual([]);
  });
});
