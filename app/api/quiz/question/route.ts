import { NextResponse } from "next/server";
import { byId, sign, verify, getPseudo, limitS, type Game } from "@/lib/server";

// Affiche la question en cours et démarre son chrono (une seule fois).
export async function POST(req: Request) {
  const { token } = await req.json().catch(() => ({}));
  const game = verify<Game>(token);
  if (!game || game.p !== (await getPseudo())) {
    return NextResponse.json({ error: "Partie invalide." }, { status: 400 });
  }
  if (game.i >= game.ids.length) return NextResponse.json({ error: "Partie terminée." }, { status: 400 });

  const now = Date.now();
  if (game.t === null) game.t = now;
  const q = byId(game.ids[game.i])!;
  const limit = limitS(q);
  const remainingMs = Math.max(0, limit * 1000 - (now - game.t));

  return NextResponse.json({
    token: sign(game),
    index: game.i,
    category: q.category,
    question: q.question,
    remainingMs,
    timeLimit: limit,
  });
}
