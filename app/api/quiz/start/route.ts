import { NextResponse } from "next/server";
import { getPseudo, newGame, sign, QUESTIONS_PER_GAME } from "@/lib/server";

export async function POST(req: Request) {
  const pseudo = await getPseudo();
  if (!pseudo) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { category } = await req.json().catch(() => ({}));
  const game = newGame(pseudo, String(category ?? ""));
  return NextResponse.json({ token: sign(game), total: QUESTIONS_PER_GAME, mode: game.m });
}
