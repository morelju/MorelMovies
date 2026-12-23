import { NextResponse } from "next/server";
import { verify, getPseudo, type Game } from "@/lib/server";
import { createDuel, DuelError } from "@/lib/duel";

export async function POST(req: Request) {
  const { token } = await req.json().catch(() => ({}));
  const game = verify<Game>(token);
  if (!game || game.p !== (await getPseudo()) || game.i < game.ids.length || game.d) {
    return NextResponse.json({ error: "Partie invalide." }, { status: 400 });
  }
  try {
    return NextResponse.json({ id: await createDuel(game) });
  } catch (e) {
    if (e instanceof DuelError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "Impossible de créer le duel." }, { status: 500 });
  }
}
