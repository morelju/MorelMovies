import { NextResponse } from "next/server";
import { isCorrect } from "@/lib/matching";
import { byId, sign, verify, getPseudo, points, timeLimitMs, limitS, type Game } from "@/lib/server";

export async function POST(req: Request) {
  const { token, answer } = await req.json().catch(() => ({}));
  const game = verify<Game>(token);
  if (!game || game.p !== (await getPseudo()) || game.t === null || game.i >= game.ids.length) {
    return NextResponse.json({ error: "Partie invalide." }, { status: 400 });
  }
  const q = byId(game.ids[game.i])!;
  const elapsed = Date.now() - game.t;
  const limit = limitS(q);
  const timedOut = elapsed > timeLimitMs(limit);
  const correct = !timedOut && isCorrect(String(answer ?? "").slice(0, 200), q);
  const gained = correct ? points(limit * 1000 - elapsed, limit) : 0;

  game.h = [...(game.h ?? []), [q.id, correct ? 1 : 0, gained, Math.min(elapsed, limit * 1000)]];
  game.s += gained;
  game.c += correct ? 1 : 0;
  game.i += 1;
  game.t = null;

  return NextResponse.json({
    token: sign(game),
    correct,
    timedOut,
    gained,
    expected: q.answer,
    score: game.s,
    done: game.i >= game.ids.length,
  });
}
