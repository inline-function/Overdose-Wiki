import { describe, expect, it } from 'vitest';
import engineSource from '../afterstory/engine.ts?raw';
import gameSource from '../afterstory/AfterstoryGame.tsx?raw';
import pageSource from '../pages/AfterstoryPage.tsx?raw';
import {
  CLAUSES,
  DEATH_INTERLUDE,
  ENDINGS,
  EXTERNAL_EVENTS,
  TURN_CONTENT,
} from '../afterstory/content';
import {
  CLAUSES_EN,
  DEATH_INTERLUDE_EN,
  ENDINGS_EN,
  EXTERNAL_EVENTS_EN,
  TURN_CONTENT_EN,
} from '../afterstory/content.en';
import { hasTranslation } from '../afterstory/text';
import type { Effect } from '../afterstory/types';

/** Structural parity: the English tables must be drop-in replacements for the
 *  Chinese ones, or the engine will read fields that are not there. */

function shape(effect: Effect | undefined) {
  return JSON.stringify(effect ?? null);
}

describe('afterstory English tables', () => {
  it('mirrors every turn, option and effect', () => {
    expect(TURN_CONTENT_EN).toHaveLength(TURN_CONTENT.length);
    TURN_CONTENT.forEach((turn, index) => {
      const en = TURN_CONTENT_EN[index];
      expect(en.id).toBe(turn.id);
      expect(en.date).toBe(turn.date);
      expect(en.art).toBe(turn.art);
      expect(en.brief).toHaveLength(turn.brief.length);
      expect(en.night).toHaveLength(turn.night.length);
      expect(en.visitor.from).toBeTruthy();
      expect(en.visitor.options.map((option) => option.id)).toEqual(
        turn.visitor.options.map((option) => option.id),
      );
      en.visitor.options.forEach((option, optionIndex) => {
        expect(shape(option.effect)).toBe(shape(turn.visitor.options[optionIndex].effect));
      });
    });
  });

  it('mirrors the death interlude', () => {
    expect(DEATH_INTERLUDE_EN.body).toHaveLength(DEATH_INTERLUDE.body.length);
    expect(DEATH_INTERLUDE_EN.options.map((option) => option.id)).toEqual(
      DEATH_INTERLUDE.options.map((option) => option.id),
    );
    DEATH_INTERLUDE_EN.options.forEach((option, index) => {
      expect(shape(option.effect)).toBe(shape(DEATH_INTERLUDE.options[index].effect));
    });
  });

  it('mirrors the external events', () => {
    expect(EXTERNAL_EVENTS_EN.map((event) => event.id)).toEqual(
      EXTERNAL_EVENTS.map((event) => event.id),
    );
    EXTERNAL_EVENTS_EN.forEach((event, index) => {
      expect(shape(event.effect)).toBe(shape(EXTERNAL_EVENTS[index].effect));
    });
  });

  it('mirrors the manual clauses and their effects', () => {
    expect(CLAUSES_EN.map((clause) => clause.id)).toEqual(CLAUSES.map((clause) => clause.id));
    CLAUSES_EN.forEach((clause, index) => {
      expect(clause.order).toBe(CLAUSES[index].order);
      expect(clause.turn).toBe(CLAUSES[index].turn);
      expect(clause.variants.map((variant) => variant.id)).toEqual(
        CLAUSES[index].variants.map((variant) => variant.id),
      );
      clause.variants.forEach((variant, vIndex) => {
        expect(shape(variant.effect)).toBe(shape(CLAUSES[index].variants[vIndex].effect));
      });
    });
  });

  it('mirrors the endings', () => {
    expect(Object.keys(ENDINGS_EN).sort()).toEqual(Object.keys(ENDINGS).sort());
    Object.entries(ENDINGS).forEach(([id, ending]) => {
      const en = ENDINGS_EN[id as keyof typeof ENDINGS_EN];
      expect(en.body).toHaveLength(ending.body.length);
      expect(en.tone).toBe(ending.tone);
    });
  });

  it('translates every string the engine asks for', () => {
    const missing: string[] = [];
    for (const source of [engineSource, gameSource, pageSource]) {
      const called = [...source.matchAll(/z\('([^']*)'/g)].map((match) => match[1]);
      for (const value of called) {
        if (!value.includes('{') && !hasTranslation(value)) missing.push(value);
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });
});
