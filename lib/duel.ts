import "server-only";
import { randomBytes } from "node:crypto";
import { sql, byId, type Game } from "@/lib/server";

type Db = NonNullable<ReturnType<typeof sql>>;

let ready = false;
async function db(): Promise<Db> {
  const d = sql();
  if (!d) throw new DuelError("Les duels nécessitent la base de données.", 503);
  if (!ready) {
    await d`CREATE TABLE IF NOT EXISTS duels (
      id TEXT PRIMARY KEY,
      creator TEXT NOT NULL,
      mode TEXT NOT NULL,
      ids JSONB NOT NULL,
      source_game TEXT UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
    await d`CREATE TABLE IF NOT EXISTS duel_results (
      duel_id TEXT NOT NULL REFERENCES duels(id) ON DELETE CASCADE,
      pseudo TEXT NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      correct INTEGER NOT NULL DEFAULT 0,
      details JSONB,
      finished BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      finished_at TIMESTAMPTZ,
      PRIMARY KEY (duel_id, pseudo)
    )`;
    ready = true;
  }
  return d;
}

export class DuelError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

const newId = () => randomBytes(6).toString("base64url");

// Selon le pilote, une colonne JSONB peut revenir déjà décodée ou en texte.
function json<T>(v: unknown): T {
  return (typeof v === "string" ? JSON.parse(v) : v) as T;
}

/** Crée un duel à partir d'une partie terminée : mêmes questions pour les suivants. */
export async function createDuel(game: Game): Promise<string> {
  const d = await db();
  const existing = (await d`SELECT id FROM duels WHERE source_game = ${game.g}`) as { id: string }[];
  if (existing.length) return existing[0].id;
  const id = newId();
  await d`INSERT INTO duels (id, creator, mode, ids, source_game)
          VALUES (${id}, ${game.p}, ${game.m}, ${JSON.stringify(game.ids)}::jsonb, ${game.g})`;
  await d`INSERT INTO duel_results (duel_id, pseudo, score, correct, details, finished, finished_at)
          VALUES (${id}, ${game.p}, ${game.s}, ${game.c}, ${JSON.stringify(game.h ?? [])}::jsonb, true, now())
          ON CONFLICT DO NOTHING`;
  return id;
}

/** Inscrit un joueur à un duel (une seule tentative par pseudo). */
export async function joinDuel(id: string, pseudo: string): Promise<{ ids: number[]; mode: string }> {
  const d = await db();
  const rows = (await d`SELECT ids, mode FROM duels WHERE id = ${id}`) as { ids: number[]; mode: string }[];
  if (!rows.length) throw new DuelError("Ce duel n'existe pas.", 404);
  const inserted = (await d`INSERT INTO duel_results (duel_id, pseudo) VALUES (${id}, ${pseudo})
                            ON CONFLICT DO NOTHING RETURNING pseudo`) as unknown[];
  if (!inserted.length) throw new DuelError("Tu as déjà joué ce duel.", 409);
  return { ids: json<number[]>(rows[0].ids), mode: rows[0].mode };
}

export async function finishDuel(game: Game) {
  if (!game.d) return;
  const d = await db();
  await d`UPDATE duel_results
          SET score = ${game.s}, correct = ${game.c}, details = ${JSON.stringify(game.h ?? [])}::jsonb,
              finished = true, finished_at = now()
          WHERE duel_id = ${game.d} AND pseudo = ${game.p} AND finished = false`;
}

type Row = { pseudo: string; score: number; correct: number; details: [number, number, number, number][] | null; finished: boolean };

/** Vue d'un duel. Le détail n'est montré qu'à ceux qui ont terminé leur partie. */
export async function getDuel(id: string, pseudo: string) {
  const d = await db();
  const duels = (await d`SELECT id, creator, mode, ids FROM duels WHERE id = ${id}`) as {
    id: string; creator: string; mode: string; ids: number[];
  }[];
  if (!duels.length) throw new DuelError("Ce duel n'existe pas.", 404);
  const duel = { ...duels[0], ids: json<number[]>(duels[0].ids) };
  const rows = (await d`SELECT pseudo, score, correct, details, finished FROM duel_results
                        WHERE duel_id = ${id} ORDER BY created_at`) as Row[];
  const me = rows.find((r) => r.pseudo === pseudo);
  const canSee = !!me?.finished;

  return {
    id: duel.id,
    creator: duel.creator,
    mode: duel.mode,
    total: duel.ids.length,
    status: !me ? "new" : me.finished ? "done" : "abandoned",
    players: rows.map((r) => ({
      pseudo: r.pseudo,
      finished: r.finished,
      score: r.finished ? r.score : null,
      correct: r.finished ? r.correct : null,
      details: canSee && r.finished ? json<[number, number, number, number][]>(r.details ?? []) : null,
    })),
    questions: canSee
      ? duel.ids.map((qid) => {
          const q = byId(qid)!;
          return { id: q.id, question: q.question, answer: q.answer };
        })
      : null,
  };
}

/** Les duels auxquels le joueur a participé, du plus récent au plus ancien. */
export async function myDuels(pseudo: string) {
  const d = await db();
  const rows = (await d`
    SELECT du.id, du.creator, du.mode, du.created_at,
           json_agg(json_build_object('pseudo', r.pseudo, 'score', r.score, 'finished', r.finished)
                    ORDER BY r.created_at) AS players
    FROM duels du
    JOIN duel_results r ON r.duel_id = du.id
    WHERE du.id IN (SELECT duel_id FROM duel_results WHERE pseudo = ${pseudo})
    GROUP BY du.id
    ORDER BY du.created_at DESC
    LIMIT 30`) as {
    id: string; creator: string; mode: string; created_at: string;
    players: { pseudo: string; score: number; finished: boolean }[];
  }[];
  return rows.map((r) => ({
    ...r,
    players: json<typeof r.players>(r.players).map((p) => ({ ...p, score: p.finished ? p.score : null })),
  }));
}
