import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import { useGameStore } from '../game/store';
import { useT } from '../i18n';
import { isMainComplete, getCollectItems, collectTotal, type CollectBundle } from '../game/completion';
import { writeMeta } from '../game/escapeMeta';
import g from '../app/gates/gates.module.css';

type Phase = 'warn' | 'collect' | 'review' | 'commit' | 'delete' | 'end';
const ACT_OF: Record<string, 1 | 2 | 3> = { reports: 1, docs: 2 };

export function EscapePage() {
  const tr = useT();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const mode = params.get('mode') === 'reset' ? 'reset' : 'escape';
  const save = useGameStore((s) => s.save);
  const resetSave = useGameStore((s) => s.resetSave);
  const acceptConsent = useGameStore((s) => s.acceptConsent);
  const exportSave = useGameStore((s) => s.exportSave);
  const reduce = save.settings.motion === 'reduce';

  const [eligible] = useState(() => mode === 'reset' || isMainComplete(save));
  const [phase, setPhase] = useState<Phase>('warn');
  const [bundles, setBundles] = useState<CollectBundle[]>([]);
  const [collected, setCollected] = useState<Set<string>>(new Set());
  const [carried, setCarried] = useState<string[]>([]);
  const [di, setDi] = useState(0);
  const [fast, setFast] = useState(false);

  const flat = useMemo(() => bundles.flatMap((b) => b.items.map((it) => ({ ...it, kind: b.kind }))), [bundles]);
  const total = collectTotal(bundles);
  const curAct = di < flat.length ? (ACT_OF[flat[di].kind] ?? 3) : 3;

  if (!eligible) return <Navigate to="/" replace />;

  function begin() {
    const b = getCollectItems(save);
    setBundles(b);
    if (mode === 'reset') setCollected(new Set(b.flatMap((x) => x.items.map((i) => i.id))));
    setPhase(mode === 'reset' ? 'review' : 'collect');
  }
  const takeAll = () => setCollected(new Set(flat.map((i) => i.id)));
  function copyLine(kind: string, title: string) {
    setCarried((prev) => (prev.length >= 3 ? prev : [...prev, tr(('escape.line.' + kind) as never, { title })]));
  }
  function doCommit() {
    if (mode === 'escape') writeMeta(carried);
    resetSave();
    acceptConsent();
    setDi(0);
    setPhase('delete');
  }
  function primary() {
    if (phase === 'warn') begin();
    else if (phase === 'collect') { if (collected.size < total) takeAll(); else setPhase('review'); }
    else if (phase === 'review') setPhase('commit');
    else if (phase === 'commit') doCommit();
    else if (phase === 'delete') setFast((f) => !f);
    else navigate('/');
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT') return;
      e.preventDefault();
      primary();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (phase !== 'delete') return;
    if (di >= flat.length) { setPhase('end'); return; }
    const delay = reduce ? 350 : fast ? 250 : 1400;
    const t = window.setTimeout(() => setDi((n) => n + 1), delay);
    return () => window.clearTimeout(t);
  }, [phase, di, flat.length, reduce, fast]);

  const sea = `${import.meta.env.BASE_URL}assets-private/bg/bg_river_day.png`;
  const primaryLabel =
    phase === 'warn' ? tr('escape.warnGo')
    : phase === 'collect' ? (collected.size < total ? tr('escape.collectAll') : tr('escape.reviewGo'))
    : phase === 'review' ? tr('escape.reviewGo')
    : phase === 'commit' ? tr('escape.commitWord')
    : phase === 'delete' ? (fast ? '1×' : '≫')
    : tr('escape.escaped');
  const stop = (fn: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); fn(); };

  return (
    <div className={g.boot} data-testid="escape" data-phase={phase}>
      <div className={g.bootScan} aria-hidden="true" />
      <div className={g.term} onClick={primary}>
        <div className={g.termBar}>
          <span>ODW BIOS · {tr('escape.title')}</span>
          <span>COM1 · 9600</span>
        </div>
        <div className={g.termBody}>
          <div className={g.termLog}>
            {phase === 'warn' && (<>
              <p className={g.termLine} data-on="true">{tr('escape.warnTitle')}</p>
              <p className={g.termLine} data-on="true">{tr('escape.warnBody')}</p>
            </>)}
            {phase === 'collect' && (<>
              <p className={g.termLine} data-on="true">{tr('escape.collectHint')}</p>
              <p className={g.termLine} data-on="true">{tr('escape.collectCount', { done: String(collected.size), total: String(total) })}</p>
              {bundles.map((b) => (
                <div key={b.kind}>
                  <p className={g.termLine} data-on="true">▸ {tr(('escape.bundle.' + b.kind) as never)}</p>
                  {b.items.map((it) => (
                    <p key={it.id} className={g.termLine} data-on={collected.has(it.id) ? 'false' : 'true'}>
                      {it.title}
                      <button className={g.skip} onClick={stop(() => copyLine(b.kind, it.title))}>{tr('escape.collectCopy')}</button>
                      <button className={g.skip} disabled={collected.has(it.id)} onClick={stop(() => setCollected((p) => new Set(p).add(it.id)))}>{tr('escape.collectTake')}</button>
                    </p>
                  ))}
                </div>
              ))}
            </>)}
            {phase === 'review' && (<>
              <p className={g.termLine} data-on="true">{tr('escape.reviewBody')}</p>
              {bundles.map((b) => (
                <p key={b.kind} className={g.termLine} data-on="true">{tr(('escape.bundle.' + b.kind) as never)} × {b.items.length}</p>
              ))}
              {carried.length > 0 && <p className={g.termLine} data-on="true">{tr('escape.endPocket')}：{carried.join(' / ')}</p>}
            </>)}
            {phase === 'commit' && (<>
              <p className={g.termLine} data-on="true">{tr('escape.commitHint')}</p>
            </>)}
            {phase === 'delete' && (<>
              <p className={g.termLine} data-on="true">{tr('escape.delKicker')} · {tr(('escape.act' + curAct) as never)} {tr('escape.delCount', { done: String(di), total: String(flat.length) })}</p>
              {flat.slice(0, di).map((it, i) => (
                <p key={it.id + i} className={g.termLine} data-on="false">{tr(('escape.line.' + it.kind) as never, { title: it.title })}</p>
              ))}
              {di < flat.length && (
                <p className={g.termLine} data-on="true">{tr(('escape.line.' + flat[di].kind) as never, { title: flat[di].title })}<span className={g.cursor}>█</span></p>
              )}
            </>)}
            {phase === 'end' && (<>
              {mode === 'escape' ? (<>
                <p className={g.termLine} data-on="true">{tr('escape.endThanks')}</p>
                {carried.length > 0 && <p className={g.termLine} data-on="true">{tr('escape.endPocket')}：{carried.join(' / ')}</p>}
                <p className={g.termLine} data-on="true">{tr('escape.endGrain')}</p>
              </>) : (
                <p className={g.termLine} data-on="true">{tr('escape.endCleared')}</p>
              )}
              <img src={sea} alt={tr('escape.endGrain')} style={{ width: '100%', imageRendering: 'pixelated', marginTop: 8 }} />
            </>)}
          </div>
        </div>
        <div className={g.termFoot}>
          <p className={g.enterPrompt}>{tr('escape.pressHint')}</p>
          <span style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap' }}>
            {phase === 'warn' && (<>
              <button className={g.skip} onClick={stop(exportSave)}>{tr('escape.warnExport')}</button>
              <button className={g.skip} onClick={stop(() => navigate('/'))}>{tr('escape.warnStay')}</button>
            </>)}
            {phase === 'collect' && (
              <button className={g.skip} onClick={stop(() => navigate('/'))}>{tr('escape.stay')}</button>
            )}
            {phase === 'review' && mode === 'escape' && (
              <button className={g.skip} onClick={stop(() => setPhase('collect'))}>{tr('escape.reviewBack')}</button>
            )}
            {(phase === 'review' || phase === 'commit') && (
              <button className={g.skip} onClick={stop(() => navigate('/'))}>{tr('escape.stay')}</button>
            )}
            <button className={g.skip} onClick={stop(primary)}>{primaryLabel}</button>
          </span>
        </div>
      </div>
    </div>
  );
}
