// Validation des réponses tapées par les joueurs.
// Tolère majuscules, accents, ponctuation, articles en début de réponse
// et petites fautes de frappe.

export type Answerable = {
  accept: string[];
  keywords?: string[][];
  min?: number; // nombre de groupes de mots-clés requis (par défaut : tous)
  range?: [number, number]; // réponse numérique approximative acceptée
};

const LEADING_WORDS = new Set([
  "le", "la", "les", "l", "un", "une", "des", "du", "de", "d",
  "au", "aux", "en", "son", "sa", "ses", "the", "a", "an",
]);

const NUMBER_WORDS: Record<string, string> = {
  zero: "0", un: "1", une: "1", deux: "2", trois: "3", quatre: "4", cinq: "5",
  six: "6", sept: "7", huit: "8", neuf: "9", dix: "10", onze: "11", douze: "12",
  treize: "13", quatorze: "14", quinze: "15", seize: "16", vingt: "20",
};

export function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/\./g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/([a-z])\1{2,}/g, "$1") // "ouiii" -> "oui"
    .trim();
}

function tokens(input: string): string[] {
  const t = normalize(input).split(" ").filter(Boolean);
  while (t.length > 1 && LEADING_WORDS.has(t[0])) t.shift();
  return t;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[b.length];
}

function tolerance(expected: string): number {
  const len = expected.replace(/ /g, "").length;
  if (/^\d+$/.test(expected)) return 0;
  if (len <= 3) return 0;
  if (len <= 6) return 1;
  if (len <= 12) return 2;
  return 3;
}

function close(given: string, expected: string): boolean {
  if (given === expected) return true;
  const g2 = given.replace(/ /g, "");
  const e2 = expected.replace(/ /g, "");
  if (g2 === e2) return true;
  const tol = tolerance(expected);
  return tol > 0 && (levenshtein(given, expected) <= tol || levenshtein(g2, e2) <= tol);
}

function asNumber(t: string[]): string[] {
  return t.map((w) => NUMBER_WORDS[w] ?? w);
}

function matchesWhole(answer: string[], expected: string): boolean {
  const e = tokens(expected);
  if (close(answer.join(" "), e.join(" "))) return true;
  // Réponse numérique : "42 romans" == "42"
  const en = asNumber(e).join(" ");
  if (/^\d+$/.test(en)) return asNumber(answer).find((w) => /^\d+$/.test(w)) === en;
  // "quinze" == "15"
  return asNumber(answer).join(" ") === asNumber(e).join(" ");
}

function containsKeyword(answer: string[], keyword: string): boolean {
  const k = normalize(keyword).split(" ").filter(Boolean);
  const words = asNumber(answer);
  const kk = asNumber(k).join(" ");
  for (let n = Math.max(1, k.length - 1); n <= k.length + 1; n++) {
    for (let i = 0; i + n <= words.length; i++) {
      const w = words.slice(i, i + n).join(" ");
      if (/^\d+$/.test(kk) ? w === kk : close(w, kk)) return true;
    }
  }
  return false;
}

export function isCorrect(raw: string, q: Answerable): boolean {
  const answer = tokens(raw ?? "");
  if (!answer.length) return false;
  if (q.range) {
    const n = asNumber(answer).find((w) => /^\d+$/.test(w));
    if (n !== undefined && +n >= q.range[0] && +n <= q.range[1]) return true;
  }
  if (q.accept.some((a) => matchesWhole(answer, a))) return true;
  if (q.keywords?.length) {
    // On cherche dans la réponse complète (articles compris).
    const all = normalize(raw).split(" ").filter(Boolean);
    const found = q.keywords.filter((group) => group.some((k) => containsKeyword(all, k))).length;
    return found >= (q.min ?? q.keywords.length);
  }
  return false;
}
