import { getEffectMeta, getReportMeta, getSceneMeta } from '../content/registry';
import { t } from '../i18n';
import type { HistoryEntry } from './types';

/** History labels are stored when the action happens, so a save can contain
 *  labels in whichever language was active at that moment. Rebuild the known
 *  shapes at render time so switching languages also retranslates history. */
export function localizeHistory(entry: HistoryEntry): string {
  const label = entry.label;
  const scene = entry.ref ? getSceneMeta(entry.ref) : undefined;

  if (entry.kind === 'settings' && /(同意|同意并进入|accepted|consent)/i.test(label)) {
    return t('status.consent');
  }

  const reportId = entry.href.match(/^\/report\/([^/]+)/)?.[1];

  if (entry.kind === 'scene') {
    if (/^(读完|Finished)/.test(label)) {
      if (scene) return t('history.readScene', { title: scene.title });
      if (reportId) return t('history.readReport', { id: reportId });
    }
    if (/^(打开|Opened)/.test(label)) {
      if (scene) return t('history.openScene', { title: scene.title });
      if (reportId) return t('history.openReport', { id: reportId });
    }
  }

  const readId = label.match(/^(?:已读|Read)\s+(.+)$/);
  if (readId && !/^(Read\b)/.test(readId[1])) {
    return t('history.readReport', { id: readId[1] });
  }
  const openedId = label.match(/^(?:打开报告|Opened report)\s+(.+)$/);
  if (openedId) {
    return t('history.openReport', { id: openedId[1] });
  }
  if (reportId) {
    const meta = getReportMeta(reportId);
    if (meta && label.includes(' · ')) {
      return t('history.readReport', { id: reportId });
    }
  }

  const edited = label.match(/^(?:编辑了报告|Edited report)\s*(\S+)\s*·\s*(.+)$/);
  if (edited) {
    const meta = getReportMeta(edited[1]);
    return t('history.editReport', { id: edited[1], title: meta?.title ?? edited[2] });
  }
  const archived = label.match(/^(?:归档了|Archived)\s*(\S+)\s*(.*)$/);
  if (archived) {
    const meta = getSceneMeta(archived[1]);
    return t('history.archiveScene', { id: archived[1], title: meta?.title ?? archived[2] });
  }
  const unlocked = label.match(/^(?:解锁了效果|Unlocked effect)\s*·?\s*(.+)$/);
  if (unlocked) {
    const meta = getEffectMeta(unlocked[1]);
    return t('history.unlockEffect', { title: meta?.title ?? unlocked[1] });
  }
  return label;
}
