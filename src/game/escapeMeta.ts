export const META_KEY = 'odw.meta.v1';
export type EscapeMeta = { escapedAt: string; carried: string[] };

export function readMeta(): EscapeMeta | null {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<EscapeMeta>;
    if (typeof v.escapedAt !== 'string') return null;
    return { escapedAt: v.escapedAt, carried: Array.isArray(v.carried) ? v.carried.filter((x): x is string => typeof x === 'string') : [] };
  } catch { return null; }
}

export function writeMeta(carried: string[]): void {
  try {
    localStorage.setItem(META_KEY, JSON.stringify({ escapedAt: new Date().toISOString(), carried } satisfies EscapeMeta));
  } catch { /* storage disabled: do not block the ritual */ }
}

export function hasEscaped(): boolean { return readMeta() !== null; }
