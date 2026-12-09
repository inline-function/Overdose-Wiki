import { useEffect, useState } from 'react';
import { useLocale, useT } from '../i18n';
import { useCue } from '../audio/useCue';
import s from './Dlc2.module.css';

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;

const PLATE_X = [32, 96, 160];
const PLATE_W = 56;
const CAP_W = 32;
const CAP_TOP = 42;
const CLUSTER_LEFT = 96;
const CLUSTER_TOP = 34;

type Line = { zh: string; en: string };
type TrackId = 'serotonin' | 'dopamine' | 'noradrenaline' | 'opioid' | 'dissociation' | 'gaba';
type Tracks = Record<TrackId, number>;

const TRACKS: { id: TrackId; label: Line; mental: boolean }[] = [
  { id: 'serotonin', label: { zh: '血清素', en: '5-HT' }, mental: true },
  { id: 'dopamine', label: { zh: '多巴胺', en: 'DA' }, mental: true },
  { id: 'noradrenaline', label: { zh: '去甲', en: 'NE' }, mental: false },
  { id: 'opioid', label: { zh: '阿片', en: 'OPI' }, mental: false },
  { id: 'dissociation', label: { zh: '解离', en: 'NMDA' }, mental: true },
  { id: 'gaba', label: { zh: 'GABA', en: 'GABA' }, mental: false },
];

type Drug = { name: Line; main: TrackId; delta: number; off?: TrackId; offDelta?: number };

const DRUGS: Drug[] = [
  { name: { zh: '舍曲林', en: 'Sertraline' }, main: 'serotonin', delta: 3 },
  { name: { zh: '曲马多', en: 'Tramadol' }, main: 'opioid', delta: 4, off: 'serotonin', offDelta: 1 },
  { name: { zh: '阿普唑仑', en: 'Alprazolam' }, main: 'gaba', delta: 3 },
  { name: { zh: '奥氮平', en: 'Olanzapine' }, main: 'dopamine', delta: -3 },
  { name: { zh: '普瑞巴林', en: 'Pregabalin' }, main: 'gaba', delta: 3 },
  { name: { zh: '美金刚', en: 'Memantine' }, main: 'dissociation', delta: 4 },
  { name: { zh: '右美沙芬', en: 'Dextromethorphan' }, main: 'dissociation', delta: 4, off: 'dopamine', offDelta: 2 },
  { name: { zh: '咖啡因', en: 'Caffeine' }, main: 'dopamine', delta: 3, off: 'noradrenaline', offDelta: 2 },
];

const ITEMS: { id: string; name: Line; effect: Line }[] = [
  {
    id: 'tool-1',
    name: { zh: '纳洛酮', en: 'Naloxone' },
    effect: { zh: '阿片轨道 −6。', en: 'Opioid track −6.' },
  },
  {
    id: 'tool-2',
    name: { zh: '氟马西尼', en: 'Flumazenil' },
    effect: { zh: 'GABA 轨道 −4；压到 0 会惊厥，心理 −6。', en: 'GABA −4; hitting 0 causes a seizure, mental −6.' },
  },
  {
    id: 'tool-3',
    name: { zh: '赛庚啶', en: 'Cyproheptadine' },
    effect: { zh: '血清素 −4，自身 GABA +2。', en: 'Serotonin −4, own GABA +2.' },
  },
  {
    id: 'tool-4',
    name: { zh: '氟哌啶醇', en: 'Haloperidol' },
    effect: { zh: '多巴胺 −3，自身生理 −5。', en: 'Dopamine −3, own physical −5.' },
  },
  {
    id: 'tool-5',
    name: { zh: '美金刚', en: 'Memantine' },
    effect: { zh: '解离轨道 −6。', en: 'Dissociation −6.' },
  },
  {
    id: 'tool-6',
    name: { zh: '锤子', en: 'Hammer' },
    effect: { zh: '砸碎托盘上随机一片药。', en: 'Smashes one random pill on the tray.' },
  },
  {
    id: 'tool-7',
    name: { zh: '活性炭', en: 'Activated charcoal' },
    effect: { zh: '所有轨道 −1。', en: 'Every track −1.' },
  },
  {
    id: 'tool-8',
    name: { zh: '氧气面罩', en: 'Oxygen mask' },
    effect: { zh: '免疫下一次生理伤害。', en: 'Negates the next physical damage.' },
  },
  {
    id: 'tool-9',
    name: { zh: '约束带', en: 'Restraint strap' },
    effect: { zh: '函子这一回合不能吃药。', en: 'Functor skips this round.' },
  },
];

function zoneOf(value: number): 'low' | 'steady' | 'high' {
  if (value <= 2) return 'low';
  if (value >= 7) return 'high';
  return 'steady';
}

function decay(tracks: Tracks): Tracks {
  const next = { ...tracks };
  (Object.keys(next) as TrackId[]).forEach((key) => {
    next[key] = Math.max(0, next[key] - 1);
  });
  return next;
}

function emptyTracks(): Tracks {
  return { serotonin: 0, dopamine: 0, noradrenaline: 0, opioid: 0, dissociation: 0, gaba: 0 };
}

function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

function dealerPick(caps: (number | null)[]): number {
  const options = caps.map((c, i) => ({ c, i })).filter((x) => x.c !== null) as { c: number; i: number }[];
  if (Math.random() < 0.25) return options[Math.floor(Math.random() * options.length)].i;
  const scored = options
    .map((o) => ({ ...o, sum: DRUGS[o.c].delta + (DRUGS[o.c].offDelta ?? 0) }))
    .sort((a, b) => a.sum - b.sum);
  return scored[0].i;
}

export function Dlc2BattlePage() {
  const tr = useT();
  const locale = useLocale();
  useCue('battle-dj');
  const text = (value: Line) => (locale === 'zh' ? value.zh : value.en);

  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<'names' | 'gather' | 'scatter' | 'select' | 'resolving' | 'over'>('names');
  const [caps, setCaps] = useState<(number | null)[]>([0, 1, 2]);
  const [slots, setSlots] = useState([0, 1, 2]);
  const [taken, setTaken] = useState<{ player: number | null; dealer: number | null }>({ player: null, dealer: null });
  const [playerTracks, setPlayerTracks] = useState<Tracks>(emptyTracks);
  const [dealerTracks, setDealerTracks] = useState<Tracks>(emptyTracks);
  const [hp, setHp] = useState({ pM: 30, pP: 90, dM: 30, dP: 90 });
  const [result, setResult] = useState<'win' | 'lose' | null>(null);
  const [uses, setUses] = useState(2);
  const [items, setItems] = useState<string[]>(() => [pick(ITEMS.slice(0, 5)).id, pick(ITEMS).id, pick(ITEMS).id]);
  const [shield, setShield] = useState(false);
  const [skipDealer, setSkipDealer] = useState(false);
  const [dialog, setDialog] = useState<number | null>(null);
  const [dialogClosing, setDialogClosing] = useState(false);
  const [toast, setToast] = useState('');
  const [fx, setFx] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [line, setLine] = useState<Line>({ zh: '你先选。我不急。', en: 'You pick first. I am not in a hurry.' });

  const say = (value: string) => {
    setToast(value);
    window.setTimeout(() => setToast(''), 2000);
  };

  useEffect(() => {
    const seedPlayer = { ...emptyTracks(), serotonin: 5, opioid: 4, dopamine: 4, noradrenaline: 4, gaba: 5, dissociation: 3 };
    const seedDealer = { ...emptyTracks(), gaba: 6, dopamine: 5, serotonin: 4, noradrenaline: 4, opioid: 4, dissociation: 3 };
    startRound(1, seedPlayer, seedDealer, { pM: 30, pP: 90, dM: 30, dP: 90 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startRound(
    nextRound: number,
    pt: Tracks,
    dt: Tracks,
    nextHp: { pM: number; pP: number; dM: number; dP: number },
  ) {
    setRound(nextRound);
    setPlayerTracks(pt);
    setDealerTracks(dt);
    setHp(nextHp);
    setCaps([Math.floor(Math.random() * DRUGS.length), Math.floor(Math.random() * DRUGS.length), Math.floor(Math.random() * DRUGS.length)]);
    setSlots([0, 1, 2]);
    setTaken({ player: null, dealer: null });
    setResult(null);
    const dopamine = pt.dopamine;
    const usesThisRound = Math.max(1, Math.min(3, 2 + (dopamine >= 7 ? 1 : 0) - (dopamine <= 2 ? 1 : 0)));
    setUses(usesThisRound);
    setItems((list) => (list.length >= 6 ? list : [...list, pick(ITEMS).id]));
    setLine(pick([
      { zh: '你先选。我不急。', en: 'You pick first. I am not in a hurry.' },
      { zh: '今天的药，颜色好看。', en: 'The pills look nice tonight.' },
      { zh: '你手抖了。', en: 'Your hand is shaking.' },
      { zh: '别怕，我数着呢。', en: 'Do not be afraid. I am counting.' },
    ]));
    setPhase('names');
    window.setTimeout(() => setPhase('gather'), 2950);
    window.setTimeout(() => setSlots([2, 1, 0]), 3500);
    window.setTimeout(() => setPhase('scatter'), 3600);
    window.setTimeout(() => setPhase('select'), 4300);
  }

  function applyToTracks(tracks: Tracks, drugIndex: number) {
    const drug = DRUGS[drugIndex];
    const next = { ...tracks };
    next[drug.main] = Math.max(0, Math.min(12, next[drug.main] + drug.delta));
    if (drug.off && drug.offDelta) {
      next[drug.off] = Math.max(0, Math.min(12, next[drug.off] + drug.offDelta));
    }
    let mental = 0;
    let phys = 0;
    let fx: string | null = null;
    for (const track of TRACKS) {
      if (next[track.id] >= 10) {
        if (track.mental) mental += 10;
        else phys += 25;
        next[track.id] = 6;
        fx = track.id;
      }
    }
    return { tracks: next, mental, phys, fx, name: drug.name };
  }

  function chooseCapsule(index: number) {
    if (phase !== 'select' || caps[index] === null) return;
    const playerDrug = caps[index] as number;
    const remaining = [...caps];
    remaining[index] = null;
    setCaps(remaining);
    setTaken({ player: index, dealer: null });
    setPhase('resolving');

    const p = applyToTracks(playerTracks, playerDrug);
    const shielded = shield && p.phys > 0;
    const half = playerTracks.opioid >= 7 ? 0.5 : 1;
    const mentalDamage = Math.round(p.mental * half);
    const physDamage = Math.round((shielded ? 0 : p.phys) * half);
    const nextHp = { ...hp, pM: Math.max(0, hp.pM - mentalDamage), pP: Math.max(0, hp.pP - physDamage) };
    if (shielded) setShield(false);
    setPlayerTracks(p.tracks);
    setHp(nextHp);
    if (p.fx) {
      setFx(p.fx);
      setShake(true);
      window.setTimeout(() => setShake(false), 240);
      window.setTimeout(() => setFx(null), 2400);
    }
    say(p.fx ? `你：${text(TRACKS.find((t) => t.id === p.fx)!.label)}过载` : '你吞下了一片。');

    window.setTimeout(() => {
      if (nextHp.pM <= 0 || nextHp.pP <= 0) {
        setPhase('over');
        setResult('lose');
        return;
      }
      if (skipDealer) {
        setSkipDealer(false);
        window.setTimeout(() => startRound(round + 1, p.tracks, dealerTracks, nextHp), 900);
        return;
      }
      const dealerSlot = dealerPick(remaining);
      if (remaining[dealerSlot] === null) return;
      const dealerDrug = remaining[dealerSlot] as number;
      setTaken({ player: index, dealer: dealerSlot });
      const d = applyToTracks(dealerTracks, dealerDrug);
      const hp2 = { ...nextHp, dM: Math.max(0, nextHp.dM - d.mental), dP: Math.max(0, nextHp.dP - d.phys) };
      setDealerTracks(d.tracks);
      setHp(hp2);
      if (d.fx) {
        setFx(d.fx);
        setShake(true);
        window.setTimeout(() => setShake(false), 240);
        window.setTimeout(() => setFx(null), 2400);
      }
      say(d.fx ? `函子：${text(TRACKS.find((t) => t.id === d.fx)!.label)}过载` : '函子也吞下了一片。');

      window.setTimeout(() => {
        if (hp2.dM <= 0 || hp2.dP <= 0) {
          setPhase('over');
          setResult('win');
          return;
        }
        const pt2 = decay(p.tracks);
        const dt2 = decay(d.tracks);
        const grown = { ...hp2 };
        const regen = pt2.gaba >= 7 ? 6 : pt2.gaba <= 2 ? 0 : 3;
        grown.pM = Math.min(30, grown.pM + regen);
        if (pt2.serotonin <= 2) grown.pM = Math.max(0, grown.pM - 1);
        if (pt2.dissociation <= 2) grown.pM = Math.max(0, grown.pM - 1);
        if (pt2.opioid <= 2) {
          grown.pM = Math.max(0, grown.pM - 2);
          grown.pP = Math.max(0, grown.pP - 1);
        }
        if (pt2.noradrenaline <= 2) grown.pP = Math.max(0, grown.pP - 2);
        if (grown.pM <= 0 || grown.pP <= 0) {
          setPhase('over');
          setResult('lose');
          return;
        }
        startRound(round + 1, pt2, dt2, grown);
      }, 1300);
    }, 800);
  }

  function useItem(index: number) {
    if (uses <= 0) return;
    const id = items[index];
    if (!id) return;
    const item = ITEMS.find((it) => it.id === id);
    if (!item) return;

    if (id === 'tool-1') {
      setPlayerTracks((t) => ({ ...t, opioid: Math.max(0, t.opioid - 6) }));
    } else if (id === 'tool-2') {
      setPlayerTracks((t) => {
        const next = { ...t, gaba: Math.max(0, t.gaba - 4) };
        if (next.gaba <= 0) setHp((h) => ({ ...h, pM: Math.max(0, h.pM - 6) }));
        return next;
      });
    } else if (id === 'tool-3') {
      setPlayerTracks((t) => ({ ...t, serotonin: Math.max(0, t.serotonin - 4), gaba: Math.min(12, t.gaba + 2) }));
    } else if (id === 'tool-4') {
      setPlayerTracks((t) => ({ ...t, dopamine: Math.max(0, t.dopamine - 3) }));
      setHp((h) => ({ ...h, pP: Math.max(0, h.pP - 5) }));
    } else if (id === 'tool-5') {
      setPlayerTracks((t) => ({ ...t, dissociation: Math.max(0, t.dissociation - 6) }));
    } else if (id === 'tool-6') {
      const remaining = caps.map((c, i) => ({ c, i })).filter((x) => x.c !== null);
      if (remaining.length === 0) return;
      const target = pick(remaining).i;
      setCaps((list) => list.map((c, i) => (i === target ? null : c)));
    } else if (id === 'tool-7') {
      setPlayerTracks((t) => {
        const next = { ...t };
        (Object.keys(next) as TrackId[]).forEach((k) => { next[k] = Math.max(0, next[k] - 1); });
        return next;
      });
    } else if (id === 'tool-8') {
      setShield(true);
    } else if (id === 'tool-9') {
      setSkipDealer(true);
    }

    setItems((list) => list.filter((_, i) => i !== index));
    setUses((n) => n - 1);
    closeDialog();
    setShake(true);
    window.setTimeout(() => setShake(false), 240);
    say(text(item.name));
  }

  function closeDialog() {
    setDialogClosing(true);
    window.setTimeout(() => {
      setDialog(null);
      setDialogClosing(false);
    }, 190);
  }

  const lowTracks = TRACKS.filter((track) => playerTracks[track.id] <= 2);
  const highTracks = TRACKS.filter((track) => playerTracks[track.id] >= 7);

  const gathered = phase === 'gather';
  const capsuleLeft = (index: number) =>
    gathered ? CLUSTER_LEFT + index * 2 : PLATE_X[slots[index]] + (PLATE_W - CAP_W) / 2;
  const capsuleTop = () => (gathered ? CLUSTER_TOP : CAP_TOP);
  return (
    <div className={s.root}>
      <div className={s.battle} data-fx={fx ?? 'none'} data-shake={shake}>
        <img className={s.battleBg} src={asset('assets-private/dlc2/ward.png')} alt="" />
        <div className={s.battleScan} aria-hidden="true" />
        <div className={s.fxLayer} data-fx={fx ?? 'none'} aria-hidden="true" />

        <div className={s.dialogue} data-who="her">
          <span className={s.dialogueWho}>{tr('dlc2.dealerName')}</span>
          <p className={s.dialogueText}>{text(line)}</p>
        </div>

        <div className={s.herHud}>
          <span className={s.herName}>{tr('dlc2.dealerName')}</span>
          <div className={s.barRow}>
            <span className={s.barLabel}>{tr('dlc2.phys')}</span>
            <div className={`${s.bar} ${s.barPhys}`}>
              <span style={{ width: `${(hp.dP / 90) * 100}%` }} />
            </div>
          </div>
          <div className={s.barRow}>
            <span className={s.barLabel}>{tr('dlc2.mental')}</span>
            <div className={`${s.bar} ${s.barMental}`}>
              <span style={{ width: `${(hp.dM / 30) * 100}%` }} />
            </div>
          </div>
        </div>

        <div className={s.herAvatar}>
          <img src={asset('assets-private/dlc2/dealer-face.png')} alt="" />
        </div>

        <div className={s.tableZone} data-phase={phase}>
          <img className={s.tableImg} src={asset('assets-private/dlc2/table.png')} alt="" />
          {PLATE_X.map((x) => (
            <img
              key={x}
              className={s.plate}
              src={asset('assets-private/dlc2/plate.png')}
              style={{ left: `calc(${x} * var(--u))` }}
              alt=""
            />
          ))}

          {caps.map((drug, index) =>
            drug === null ? null : (
              <img
                key={`${drug}-${index}`}
                className={s.capsule}
                data-phase={phase}
                data-taken={taken.player === index ? 'player' : taken.dealer === index ? 'her' : 'none'}
                src={asset('assets-private/dlc2/capsule-1.png')}
                style={{
                  left: `calc(${capsuleLeft(index)} * var(--u))`,
                  top: `calc(${capsuleTop()} * var(--u))`,
                  transitionDelay: phase === 'scatter' ? `${index * 110}ms` : '0ms',
                }}
                onClick={() => chooseCapsule(index)}
                alt=""
              />
            ),
          )}

          {phase === 'names' &&
            caps.map((drug, index) =>
              drug === null ? null : (
                <span key={`name-${index}`} className={s.nameCard} data-visible="true" style={{ left: `calc(${PLATE_X[slots[index]]} * var(--u))`, top: `calc(16 * var(--u))` }}>
                  {text(DRUGS[drug].name)}
                </span>
              ),
            )}
        </div>

        <div className={`${s.sidePanel} ${s.leftPanel}`}>
          <span className={s.panelTitle}>我的感受</span>
          <p className={s.panelText}>{text(pickFeeling(playerTracks))}</p>
          <div className={s.trackList}>
            {TRACKS.map((track) => (
              <span key={track.id} className={s.trackRow} data-zone={zoneOf(playerTracks[track.id])}>
                <span className={s.trackLabel}>{text(track.label)}</span>
                <span className={s.pips}>
                  {Array.from({ length: 10 }).map((_, i) => (
                    <span key={i} className={s.pip} data-on={i < Math.min(10, playerTracks[track.id])} />
                  ))}
                </span>
              </span>
            ))}
          </div>
          {lowTracks.length > 0 && (
            <span className={s.zoneWarn} data-kind="low">戒断：{lowTracks.map((t) => text(t.label)).join(' / ')}</span>
          )}
          {highTracks.length > 0 && (
            <span className={s.zoneWarn} data-kind="high">高位：{highTracks.map((t) => `${text(t.label)} ${playerTracks[t.id]}`).join(' / ')}</span>
          )}
        </div>

        <div className={`${s.sidePanel} ${s.rightPanel}`}>
          <span className={s.panelTitle}>她的表现</span>
          <p className={s.panelText}>{text(pickObservation(dealerTracks))}</p>
          <div className={s.trackList} data-side="dealer">
            {TRACKS.map((track) => (
              <span key={track.id} className={s.trackRow} data-zone={zoneOf(dealerTracks[track.id])}>
                <span className={s.trackLabel}>{text(track.label)}</span>
                <span className={s.pips}>
                  {Array.from({ length: 10 }).map((_, i) => (
                    <span key={i} className={s.pip} data-on={i < Math.min(10, dealerTracks[track.id])} />
                  ))}
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className={s.myHud}>
          <div className={s.barRow}>
            <span className={s.barLabel}>{tr('dlc2.phys')}</span>
            <div className={`${s.bar} ${s.barPhys}`}>
              <span style={{ width: `${(hp.pP / 90) * 100}%` }} />
            </div>
            <span className={s.barNum}>{hp.pP}</span>
          </div>
          <div className={s.barRow}>
            <span className={s.barLabel}>{tr('dlc2.mental')}</span>
            <div className={`${s.bar} ${s.barMental}`}>
              <span style={{ width: `${(hp.pM / 30) * 100}%` }} />
            </div>
            <span className={s.barNum}>{hp.pM}</span>
          </div>
        </div>

        <div className={s.items}>
          <span className={s.panelTitle}>
            {tr('dlc2.itemsLabel')} {items.length}/6
          </span>
          <span className={s.itemUses}>{tr('dlc2.itemUses', { n: uses })}</span>
          <span className={s.itemSlots}>
            {items.map((id, index) => {
              const item = ITEMS.find((it) => it.id === id);
              if (!item) return null;
              return (
                <button
                  key={`${id}-${index}`}
                  type="button"
                  className={s.itemSlot}
                  aria-label={text(item.name)}
                  title={text(item.name)}
                  onClick={() => setDialog(index)}
                >
                  <img src={asset(`assets-private/dlc2/${item.id}.png`)} alt="" />
                </button>
              );
            })}
          </span>
        </div>

        <span className={s.roundTag}>{tr('dlc2.roundLabel', { n: round })}</span>
        {(phase === 'gather' || phase === 'scatter') && <span className={s.shuffleTag}>洗药中…</span>}
        {fx && <span className={s.fxTag} data-fx={fx}>{text(TRACKS.find((t) => t.id === fx)!.label)}</span>}

        {dialog !== null && items[dialog] && (
          <div className={s.itemDialog} role="dialog" aria-modal="true" aria-label={text(ITEMS[dialog].name)} data-closing={dialogClosing}>
            <div className={s.dialogBox} data-closing={dialogClosing}>
              <span className={s.dialogTitle}>{text(ITEMS.find((it) => it.id === items[dialog])!.name)}</span>
              <p className={s.dialogText}>{text(ITEMS.find((it) => it.id === items[dialog])!.effect)}</p>
              <div className={s.dialogActions}>
                <button type="button" className={s.dialogPrimary} disabled={uses <= 0} onClick={() => useItem(dialog)}>
                  {uses > 0 ? tr('dlc2.use') : tr('dlc2.noUses')}
                </button>
                <button type="button" className={s.dialogGhost} onClick={closeDialog}>
                  {tr('dlc2.cancel')}
                </button>
              </div>
            </div>
            <button type="button" className={s.dialogBackdrop} aria-label={tr('dlc2.cancel')} onClick={closeDialog} />
          </div>
        )}

        {result && (
          <div className={s.itemDialog} role="dialog" aria-modal="true">
            <div className={s.dialogBackdrop} aria-hidden="true" />
            <div className={s.dialogBox}>
              <span className={s.dialogTitle}>{result === 'win' ? '她木僵了' : '你木僵了'}</span>
              <p className={s.dialogText}>
                {result === 'win'
                  ? `你撑到了第 ${round} 回合。桌上的药还剩一片。`
                  : `你在第 ${round} 回合失去反应。她替你数完了。`}
              </p>
              <div className={s.dialogActions}>
                <button type="button" className={s.dialogPrimary} onClick={() => startRound(1, { ...emptyTracks(), serotonin: 5, opioid: 4, dopamine: 4, noradrenaline: 4, gaba: 5, dissociation: 3 }, { ...emptyTracks(), gaba: 6, dopamine: 5, serotonin: 4, noradrenaline: 4, opioid: 4, dissociation: 3 }, { pM: 30, pP: 90, dM: 30, dP: 90 })}>
                  再来一局
                </button>
              </div>
            </div>
          </div>
        )}

        {toast && <span className={s.toast}>{toast}</span>}
      </div>
    </div>
  );
}

function pickFeeling(tracks: Tracks): Line {
  const list: Line[] = [
    { zh: '有点热。大概是灯。', en: 'A little hot. Probably the lamp.' },
    { zh: '手指发麻，可能压到了。', en: 'Fingers are numb. Maybe I slept on them.' },
    { zh: '声音好像隔着一层水。', en: 'Voices sound like they are underwater.' },
    { zh: '心跳快了一点，也可能数错了。', en: 'Heartbeat is faster. Or I miscounted.' },
    { zh: '灯在晃。或者是我。', en: 'The lamp is swaying. Or I am.' },
    { zh: '嘴里发苦，想不起晚饭吃了什么。', en: 'Bitter taste. Cannot recall dinner.' },
  ];
  if (tracks.opioid >= 6) return { zh: '呼吸变浅了，胸口有点闷。', en: 'Breathing is shallow. Chest feels tight.' };
  if (tracks.serotonin >= 6) return { zh: '很热，手心全是汗。', en: 'Very hot. Palms are soaked.' };
  if (tracks.dissociation >= 6) return { zh: '桌子好像离我很远。', en: 'The table looks very far away.' };
  if (tracks.gaba >= 6) return { zh: '眼皮很沉。', en: 'Eyelids are heavy.' };
  return list[Math.floor(Math.random() * list.length)];
}

function pickObservation(tracks: Tracks): Line {
  const list: Line[] = [
    { zh: '她把手放到了桌子下面。', en: 'She puts her hand under the table.' },
    { zh: '她一直在看我的杯子。', en: 'She keeps looking at my glass.' },
    { zh: '她笑了一下，很快收住。', en: 'She smiles, then stops herself.' },
    { zh: '她在数什么，嘴唇在动。', en: 'She is counting something. Her lips move.' },
    { zh: '她的呼吸变慢了。', en: 'Her breathing slows down.' },
    { zh: '她的手指在敲桌面，三下。', en: 'Her fingers tap the table. Three times.' },
  ];
  if (tracks.opioid >= 6) return { zh: '她靠在椅背上，眼睛半闭。', en: 'She leans back, eyes half closed.' };
  if (tracks.serotonin >= 6) return { zh: '她在发抖，笑得很用力。', en: 'She is shaking, smiling too hard.' };
  if (tracks.dissociation >= 6) return { zh: '她的脸有点对不上。', en: 'Her face does not quite line up.' };
  return list[Math.floor(Math.random() * list.length)];
}