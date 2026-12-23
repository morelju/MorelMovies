import { NextResponse } from "next/server";
import { getPseudo, newGame, duelGame, sign, QUESTIONS_PER_GAME } from "@/lib/server";
import { joinDuel, DuelError } from "@/lib/duel";

export async function POST(req: Request) {
  const pseudo = await getPseudo();
  if (!pseudo) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { category, duel } = await req.json().catch(() => ({}));
  if (duel) {
    try {
      const d = await joinDuel(String(duel), pseudo);
      const game = duelGame(pseudo, String(duel), d.ids, d.mode);
      return NextResponse.json({ token: sign(game), total: game.ids.length, mode: game.m });
    } catch (e) {
      if (e instanceof DuelError) return NextResponse.json({ error: e.message }, { status: e.status });
      throw e;
    }
  }
  const game = newGame(pseudo, String(category ?? ""));
  return NextResponse.json({ token: sign(game), total: QUESTIONS_PER_GAME, mode: game.m });
}
