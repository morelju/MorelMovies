import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { neon } from "@neondatabase/serverless";
import questionsData from "@/data/questions.json";
import { secondsFor } from "@/lib/timing";

// ---------- Paramètres du jeu ----------
export const QUESTIONS_PER_GAME = 10;
export const TIME_LIMIT_S = 20; // minimum ; voir lib/timing.ts
const GRACE_MS = 1500; // marge réseau
const BASE_POINTS = 100;
const SPEED_BONUS = 100;

export type Question = {
  id: number;
  category: string;
  question: string;
  answer: string;
  accept: string[];
  keywords?: string[][];
  min?: number;
  range?: [number, number];
  time?: number;
  active?: boolean; // false = question retirée du quiz (conservée dans le fichier)
};
export const QUESTIONS = questionsData as unknown as Question[];
export const byId = (id: number) => QUESTIONS.find((q) => q.id === id);
/** Questions jouables (celles marquées "active": false sont mises de côté). */
export const ACTIVE = QUESTIONS.filter((q) => q.active !== false);

export const limitS = (q: Question) => secondsFor(q);

export function points(remainingMs: number, limitSeconds: number): number {
  const r = Math.max(0, Math.min(1, remainingMs / (limitSeconds * 1000)));
  return Math.round(BASE_POINTS + SPEED_BONUS * r);
}
export const timeLimitMs = (limitSeconds: number) => limitSeconds * 1000 + GRACE_MS;

export const ALL = "Toutes catégories";
export function categories(): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const q of ACTIVE) counts.set(q.category, (counts.get(q.category) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count }));
}

// ---------- Jetons signés ----------
function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET manquant");
  return s;
}

export function sign(payload: object): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

export function verify<T>(token: unknown): T | null {
  if (typeof token !== "string") return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", secret()).update(body).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString()) as T;
  } catch {
    return null;
  }
}

// ---------- Session joueur ----------
const COOKIE = "mm_session";

export async function getPseudo(): Promise<string | null> {
  const jar = await cookies();
  const s = verify<{ pseudo: string }>(jar.get(COOKIE)?.value);
  return s?.pseudo ?? null;
}

export async function setSession(pseudo: string) {
  const jar = await cookies();
  jar.set(COOKIE, sign({ pseudo }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

// ---------- Partie ----------
export type Game = {
  g: string; // identifiant de partie
  p: string; // pseudo
  ids: number[]; // questions tirées
  i: number; // question en cours
  t: number | null; // début de la question en cours (ms)
  s: number; // score
  c: number; // bonnes réponses
  m: string; // catégorie jouée (ou "Toutes catégories")
  h?: [number, number, number, number][]; // détail : [id question, juste (0/1), points, temps en ms]
  d?: string; // identifiant du duel, le cas échéant
};

export function duelGame(pseudo: string, duelId: string, ids: number[], mode: string): Game {
  return { g: randomUUID(), p: pseudo, ids, i: 0, t: null, s: 0, c: 0, m: mode, h: [], d: duelId };
}

export function newGame(pseudo: string, category: string): Game {
  const known = ACTIVE.some((q) => q.category === category);
  const mode = known ? category : ALL;
  const pool = ACTIVE.filter((q) => mode === ALL || q.category === mode);
  for (let k = pool.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [pool[k], pool[j]] = [pool[j], pool[k]];
  }
  return {
    g: randomUUID(),
    p: pseudo,
    ids: pool.slice(0, QUESTIONS_PER_GAME).map((q) => q.id),
    i: 0,
    t: null,
    s: 0,
    c: 0,
    m: mode,
    h: [],
  };
}

// ---------- Classement (optionnel) ----------
export function sql() {
  const url = process.env.DATABASE_URL;
  return url ? neon(url) : null;
}

let ready = false;
export async function ensureTable() {
  const db = sql();
  if (!db || ready) return db;
  await db`CREATE TABLE IF NOT EXISTS scores (
    game_id TEXT PRIMARY KEY,
    pseudo TEXT NOT NULL,
    mode TEXT NOT NULL,
    score INTEGER NOT NULL,
    correct INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  ready = true;
  return db;
}

export async function saveScore(game: Game, mode: string) {
  const db = await ensureTable();
  if (!db) return;
  await db`INSERT INTO scores (game_id, pseudo, mode, score, correct)
           VALUES (${game.g}, ${game.p}, ${mode}, ${game.s}, ${game.c})
           ON CONFLICT (game_id) DO NOTHING`;
}

export type ScoreRow = { pseudo: string; score: number; correct: number; created_at: string };

export async function topScores(mode: string): Promise<ScoreRow[] | null> {
  const db = await ensureTable();
  if (!db) return null;
  const rows = await db`
    SELECT DISTINCT ON (pseudo) pseudo, score, correct, created_at
    FROM scores WHERE mode = ${mode}
    ORDER BY pseudo, score DESC, created_at ASC`;
  return (rows as ScoreRow[]).sort((a, b) => b.score - a.score).slice(0, 20);
}
