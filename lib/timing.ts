// Chrono adapté à la longueur de la réponse attendue :
// 20 s jusqu'à 20 caractères, puis +1 s tous les 2 caractères, plafonné à 45 s.

export const BASE_SECONDS = 20;
export const BASE_CHARS = 20;
export const CHARS_PER_SECOND = 2;
export const MAX_SECONDS = 45;

type Timed = { answer: string; min?: number; keywords?: string[][]; time?: number };

export function expectedLength(q: Timed): number {
  let a = q.answer;
  if (/^(Vrai|Faux)\b/.test(a)) return 4;
  a = a
    .replace(/\([^)]*\)/g, "")
    .replace(/[«»"“”…!?]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const isList = /,/.test(a) || / \/ /.test(a);
  if (isList && (q.min || q.keywords?.length === 1)) {
    // « Citez-en au moins N » : seuls les N éléments les plus courts comptent.
    // « Un titre suffit » : seul l'élément le plus court compte.
    const items = a
      .split(/,| et | \/ /)
      .map((s) => s.trim())
      .filter(Boolean)
      .sort((x, y) => x.length - y.length);
    a = items.slice(0, q.min ?? 1).join(", ");
  }
  return a.length;
}

export function secondsFor(q: Timed): number {
  if (q.time) return q.time; // réglage manuel possible dans questions.json
  const extra = Math.max(0, expectedLength(q) - BASE_CHARS);
  return Math.min(MAX_SECONDS, BASE_SECONDS + Math.ceil(extra / CHARS_PER_SECOND));
}
