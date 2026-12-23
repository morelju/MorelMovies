import { NextResponse } from "next/server";
import { verify, getPseudo, saveScore, type Game } from "@/lib/server";
import { finishDuel } from "@/lib/duel";

export async function POST(req: Request) {
  const { token } = await req.json().catch(() => ({}));
  const game = verify<Game>(token);
  if (!game || game.p !== (await getPseudo()) || game.i < game.ids.length) {
    return NextResponse.json({ error: "Partie invalide." }, { status: 400 });
  }
  let saved = false;
  try {
    if (game.d) await finishDuel(game);
    await saveScore(game, game.m ?? "Toutes catégories");
    saved = !!process.env.DATABASE_URL;
  } catch (e) {
    console.error(e);
  }
  return NextResponse.json({
    mode: game.m,
    score: game.s,
    correct: game.c,
    total: game.ids.length,
    saved,
    duel: game.d ?? null,
    token, // permet de créer un duel à partir de cette partie
  });
}
