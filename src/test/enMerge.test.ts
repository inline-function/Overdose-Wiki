import { describe, expect, it } from 'vitest';
import { mergeChapter } from '../content/en/merge';
import type { Chapter } from '../content/types';

const chapter: Chapter = {
  id: 'chX',
  title: '中文标题',
  scenes: [
    {
      id: 'chX.s01',
      chapterId: 'chX',
      order: 1,
      title: '中文场景',
      summary: '中文摘要',
      flags: [],
      sourceRefs: [],
      stage: { bg: 'bg_archive', bust: { speaker: '后藤', expr: 'calm' } },
      cue: 'ch01',
      beats: [
        { type: 'narration', text: '旁白' },
        { type: 'dialogue', speaker: '彩加', text: '对白' },
        { type: 'minigame', id: 'chX.m1', label: '小游戏' },
        {
          type: 'choice',
          id: 'chX.c1',
          prompt: '选择',
          options: [
            { id: 'o1', label: '继续', targetScene: 'chX.s02' },
            { id: 'o2', label: '合上', note: '备注', targetScene: 'chX.s02' },
          ],
        },
      ],
      next: 'chX.s02',
    },
  ],
};

describe('mergeChapter', () => {
  it('replaces text, labels, prompts, options and speaker names', () => {
    const merged = mergeChapter(chapter, {
      title: 'English Title',
      scenes: {
        'chX.s01': {
          title: 'English Scene',
          summary: 'English summary',
          beats: [
            'Narration',
            'Dialogue',
            { label: 'Minigame' },
            {
              prompt: 'Choose',
              options: ['Continue', { label: 'Close', note: 'A note' }],
            },
          ],
        },
      },
    });
    const scene = merged.scenes[0];
    expect(merged.title).toBe('English Title');
    expect(scene.title).toBe('English Scene');
    expect(scene.summary).toBe('English summary');
    expect(scene.beats[0]).toMatchObject({ text: 'Narration' });
    expect(scene.beats[1]).toMatchObject({ text: 'Dialogue', speaker: 'Ayaka' });
    expect(scene.beats[2]).toMatchObject({ label: 'Minigame' });
    expect(scene.beats[3]).toMatchObject({ prompt: 'Choose' });
    expect(scene.stage?.bust?.speaker).toBe('Gotō');
    const options = (scene.beats[3] as { options: Array<{ label: string; note?: string }> }).options;
    expect(options[0].label).toBe('Continue');
    expect(options[1]).toMatchObject({ label: 'Close', note: 'A note' });
    expect(merged.scenes[0].next).toBe('chX.s02');
  });

  it('keeps the Chinese beat when the overlay count does not match', () => {
    const merged = mergeChapter(chapter, {
      scenes: { 'chX.s01': { beats: ['only one'] } },
    });
    expect(merged.scenes[0].beats[1]).toMatchObject({ text: '对白' });
  });

  it('returns the chapter untouched without an overlay', () => {
    expect(mergeChapter(chapter, undefined)).toBe(chapter);
  });
});
