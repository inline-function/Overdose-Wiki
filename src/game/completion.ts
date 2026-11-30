import { manifest } from '../content/generated';
import { getReportMetas, getEffectMeta, getCard } from '../content/registry';
import { miniGameList } from '../content/minigames';
import { analysisMetas } from '../content/analysis';
import type { Save } from './types';

export type CollectItem = { id: string; title: string };
export type CollectBundle = { kind: string; items: CollectItem[] };

/** 主线完成＝真结局 ch04.s40 已复演。 */
export function isMainComplete(save: Save): boolean {
  return save.completedScenes.includes('ch04.s40');
}

const ENDING_LABEL: Record<string, string> = {
  'new-circle': '新圈子', clinic: '诊所', 'old-circle': '旧圈子', ebb: '退潮',
  chaos: '混沌', market: '集市', 'long-night': '长夜',
};

/** 收集清单：把存档拆成可告别的 bundle，真实标题。删除＝resetSave 整体归零。 */
export function getCollectItems(save: Save): CollectBundle[] {
  const bundles: CollectBundle[] = [];
  const push = (kind: string, items: CollectItem[]) => { if (items.length) bundles.push({ kind, items }); };

  push('reports', getReportMetas().filter((r) => (save.read[r.id] ?? []).length > 0).map((r) => ({ id: r.id, title: r.title })));
  push('docs', save.claimedDocs.map((id) => ({ id, title: getReportMetas().find((r) => r.id === id)?.title ?? id })));
  push('scenes', manifest.chapters.flatMap((c) => c.scenes).filter((s) => save.completedScenes.includes(s.id)).map((s) => ({ id: s.id, title: s.title })));
  push('effects', save.readEffects.map((n) => ({ id: n, title: getEffectMeta(n)?.title ?? n })));
  push('minigames', save.completedMinigames.map((id) => ({ id, title: miniGameList().find((m) => m.id === id)?.title ?? id })));
  push('analysis', save.analysis.map((id) => ({ id, title: analysisMetas().find((m) => m.id === id)?.title ?? id })));
  push('cards', Object.keys(save.ownedCards).map((id) => ({ id, title: getCard(id)?.name ?? id })));
  push('afterstory', (save.afterstory?.seenEndings ?? []).map((id) => ({ id, title: ENDING_LABEL[id] ?? id })));
  const traces = save.claimedQuests.length + Object.keys(save.choices).length + save.history.length + save.seenIntros.length + save.unlocks.length;
  if (traces > 0) push('traces', [{ id: 'traces', title: String(traces) }]);
  return bundles;
}

export function collectTotal(items: CollectBundle[]): number {
  return items.reduce((n, b) => n + b.items.length, 0);
}
