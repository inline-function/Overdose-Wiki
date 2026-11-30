import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import { useGameStore } from '../game/store';
import { useT } from '../i18n';
import { isMainComplete, getCollectItems, collectTotal, type CollectBundle } from '../game/completion';
import { writeMeta } from '../game/escapeMeta';
import p from './escape.module.css';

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
  const [word, setWord] = useState('');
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
  function take(id: string) { setCollected((prev) => new Set(prev).add(id)); }
  function copyLine(kind: string, title: string) {
    setCarried((prev) => (prev.length >= 3 ? prev : [...prev, tr(('escape.line.' + kind) as never, { title })]));
  }
  function commit() {
    if (word.trim() !== tr('escape.commitWord')) return;
    if (mode === 'escape') writeMeta(carried);
    resetSave();
    acceptConsent(); // 保持门禁通过，让删除之节播完
    setDi(0);
    setPhase('delete');
  }

  useEffect(() => {
    if (phase !== 'delete') return;
    if (di >= flat.length) { setPhase('end'); return; }
    const delay = reduce ? 350 : fast ? 250 : 1400;
    const t = window.setTimeout(() => setDi((n) => n + 1), delay);
    return () => window.clearTimeout(t);
  }, [phase, di, flat.length, reduce, fast]);

  const sea = `${import.meta.env.BASE_URL}assets-private/bg/bg_river_day.png`;

  return (
    <article className={p.term} data-phase={phase}>
      <p className={p.kicker}>{tr('escape.kicker')}</p>
      <h1 className={p.title}>{tr('escape.title')}</h1>

      {phase === 'warn' && (
        <section className={p.panel} role="alertdialog" aria-label={tr('escape.warnTitle')}>
          <h2 className={p.act}>{tr('escape.warnTitle')}</h2>
          <p className={p.line}>{tr('escape.warnBody')}</p>
          <div className={p.row}>
            <button className={p.btn} onClick={exportSave}>{tr('escape.warnExport')}</button>
            <button className={p.btn} onClick={() => navigate('/')}>{tr('escape.warnStay')}</button>
            <button className={p.btnPrimary} onClick={begin}>{tr('escape.warnGo')}</button>
          </div>
        </section>
      )}

      {phase === 'collect' && (
        <section className={p.panel}>
          <h2 className={p.act}>{tr('escape.collectKicker')}</h2>
          <p className={p.line}>{tr('escape.collectHint')}</p>
          <p className={p.count}>{tr('escape.collectCount', { done: String(collected.size), total: String(total) })}</p>
          {bundles.map((b) => (
            <div key={b.kind} className={p.bundle}>
              <p className={p.bundleTitle}>{tr(('escape.bundle.' + b.kind) as never)}</p>
              {b.items.map((it) => (
                <div key={it.id} className={collected.has(it.id) ? p.itemGone : p.item}>
                  <span className={p.itemTitle}>{it.title}</span>
                  <span className={p.row}>
                    <button className={p.btn} onClick={() => copyLine(b.kind, it.title)}>{tr('escape.collectCopy')}</button>
                    <button className={p.btn} disabled={collected.has(it.id)} onClick={() => take(it.id)}>{tr('escape.collectTake')}</button>
                  </span>
                </div>
              ))}
            </div>
          ))}
          <div className={p.row}>
            <button className={p.btn} onClick={() => setCollected(new Set(flat.map((i) => i.id)))}>{tr('escape.collectAll')}</button>
            <button className={p.btn} onClick={() => navigate('/')}>{tr('escape.stay')}</button>
            <button className={p.btnPrimary} disabled={collected.size < total} onClick={() => setPhase('review')}>{tr('escape.reviewGo')}</button>
          </div>
        </section>
      )}

      {phase === 'review' && (
        <section className={p.panel}>
          <h2 className={p.act}>{tr('escape.reviewKicker')}</h2>
          <p className={p.line}>{tr('escape.reviewBody')}</p>
          {bundles.map((b) => (
            <p key={b.kind} className={p.line}>{tr(('escape.bundle.' + b.kind) as never)} × {b.items.length}</p>
          ))}
          {carried.length > 0 && <p className={p.line}>{tr('escape.endPocket')}：{carried.join(' / ')}</p>}
          <div className={p.row}>
            {mode === 'escape' && <button className={p.btn} onClick={() => setPhase('collect')}>{tr('escape.reviewBack')}</button>}
            <button className={p.btn} onClick={() => navigate('/')}>{tr('escape.stay')}</button>
            <button className={p.btnPrimary} onClick={() => setPhase('commit')}>{tr('escape.reviewGo')}</button>
          </div>
        </section>
      )}

      {phase === 'commit' && (
        <section className={p.panel}>
          <h2 className={p.act}>{tr('escape.commitKicker')}</h2>
          <p className={p.line}>{tr('escape.commitHint')}</p>
          <input className={p.input} value={word} onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} aria-label={tr('escape.commitHint')} />
          <div className={p.row}>
            <button className={p.btn} onClick={() => navigate('/')}>{tr('escape.stay')}</button>
            <button className={p.btnPrimary} onClick={commit}>{tr('escape.commitWord')}</button>
          </div>
        </section>
      )}

      {phase === 'delete' && (
        <section className={p.panel}>
          <h2 className={p.act}>{tr('escape.delKicker')} · {tr(('escape.act' + curAct) as never)}</h2>
          <p className={p.count}>{tr('escape.delCount', { done: String(di), total: String(flat.length) })}</p>
          <div className={p.log}>
            {flat.slice(0, di).map((it, i) => (
              <p key={it.id + i} className={p.gone}>{tr(('escape.line.' + it.kind) as never, { title: it.title })}</p>
            ))}
            {di < flat.length && (
              <p className={p.active}>{tr(('escape.line.' + flat[di].kind) as never, { title: flat[di].title })}<span className={p.cursor}>█</span></p>
            )}
          </div>
          <div className={p.row}>
            <button className={p.btn} onClick={() => setFast((f) => !f)}>{fast ? '1×' : '≫'}</button>
          </div>
        </section>
      )}

      {phase === 'end' && (
        <section className={p.panel}>
          {mode === 'escape' ? (
            <>
              <p className={p.line}>{tr('escape.endThanks')}</p>
              {carried.length > 0 && <p className={p.line}>{tr('escape.endPocket')}：{carried.join(' / ')}</p>}
              <p className={p.line}>{tr('escape.endGrain')}</p>
            </>
          ) : (
            <p className={p.line}>{tr('escape.endCleared')}</p>
          )}
          <img className={p.sea} src={sea} alt={tr('escape.endGrain')} />
          <div className={p.row}>
            <button className={p.btnPrimary} onClick={() => navigate('/')}>{tr('escape.escaped')}</button>
          </div>
        </section>
      )}
    </article>
  );
}
