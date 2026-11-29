import { afterEach, describe, expect, it } from 'vitest';
import { analysisCases, getAnalysisCase } from '../content/analysis';
import { applyLocale } from '../i18n/locale';

afterEach(() => applyLocale('zh'));

describe('analysis case localization', () => {
  it('serves the Chinese case by default', () => {
    const data = getAnalysisCase('dxm');
    expect(data?.title).toContain('右美神经症');
    expect(data?.keywords[0].text).toBe('头痛');
    expect(data?.report.paragraphs[0]).toContain('吃右美的那阵子');
    expect(data?.blocks.find((block) => block.id === 'symptom')?.text).toContain('躯体化');
    expect(data?.slots[0].hint).toContain('身体反应');
  });

  it('switches every display string when English is active', () => {
    applyLocale('en');
    const data = getAnalysisCase('dxm');
    expect(data).toBeDefined();
    expect(data!.title).toBe('Dextromethorphan neurosis · Gotō\'s self-case');
    expect(data!.subtitle).toBe('Gotō\'s self-case');
    expect(data!.intro).toContain('Your turn this time');
    expect(data!.report.title).toContain('Case two');
    expect(data!.report.paragraphs[0]).toContain('headaches');
    expect(data!.keywords.map((keyword) => keyword.text)).toEqual([
      'headaches',
      'cough',
      'vomiting',
      'nausea',
      'superego',
      'censorship',
      'making myself comfortable',
      'Umi',
    ]);
    expect(data!.blocks.find((block) => block.id === 'symptom')?.text).toContain('somatised');
    expect(data!.blocks.find((block) => block.id === 'cause')?.text).toContain('censorship');
    expect(data!.slots[0].hint).toContain('bodily reaction');
    expect(data!.reveal.quote).toContain('wanted to od');
    expect(data!.restore.text).toContain('no longer needing it');
    expect(data!.restore.annotation).toContain('Gotō');
    // every keyword appears verbatim in at least one English paragraph, or a keyword
    // whose translation is a phrase is embedded in the paragraph text.
    const prose = data!.report.paragraphs.join('\n');
    for (const keyword of data!.keywords) {
      expect(prose.toLowerCase()).toContain(keyword.text.toLowerCase());
    }
    // block kinds stay the mechanical ids the engine switches on.
    expect(data!.blocks.some((block) => block.kind === '症状')).toBe(true);
  });

  it('keeps a single case in the list and localizes it', () => {
    applyLocale('en');
    expect(analysisCases().map((item) => item.title)).toEqual([
      'Dextromethorphan neurosis · Gotō\'s self-case',
    ]);
  });
});
