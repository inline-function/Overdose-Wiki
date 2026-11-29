import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { AfterstoryGame } from '../afterstory/AfterstoryGame';
import { createRun } from '../afterstory/engine';
import { applyLocale } from '../i18n/locale';

/** Renders the afterstory table in English: every visible label must come from
 *  the English tables, not from the Chinese defaults. */

afterEach(() => {
  cleanup();
  applyLocale('zh');
});

describe('afterstory in English', () => {
  it('renders the table, meters and actions in English', () => {
    applyLocale('en');
    const run = { ...createRun(7), phase: 'table' as const };
    render(
      <AfterstoryGame
        run={run}
        onChange={() => undefined}
        onExit={() => undefined}
        onRestart={() => undefined}
        onEnding={() => undefined}
      />,
    );

    expect(screen.getByText('Can this table still be used?')).toBeInTheDocument();
    expect(screen.getByText('Trust')).toBeInTheDocument();
    expect(screen.getByText('Exposure')).toBeInTheDocument();
    expect(screen.getByText('Chaos')).toBeInTheDocument();
    expect(screen.getAllByText(/Harm reduction/).length).toBeGreaterThan(0);
    expect(screen.getByText('End this turn')).toBeInTheDocument();
    expect(screen.getAllByText(/Crowd/).length).toBeGreaterThan(0);

    const body = document.body.textContent ?? '';
    const cjk = body.match(/[\u4e00-\u9fff]/g) ?? [];
    expect(cjk).toEqual([]);
  });

  it('records the death interlude in English', () => {
    applyLocale('en');
    const run = { ...createRun(7), phase: 'interlude' as const, turn: 3 };
    render(
      <AfterstoryGame
        run={run}
        onChange={() => undefined}
        onExit={() => undefined}
        onRestart={() => undefined}
        onEnding={() => undefined}
      />,
    );
    expect(screen.getAllByText('One Empty Chair').length).toBeGreaterThan(0);
    expect(screen.getByText(/How did Edward die/)).toBeInTheDocument();
  });
});
