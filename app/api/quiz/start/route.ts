import { NextResponse } from "next/server";
import { getPseudo, newGame, sign, QUESTIONS_PER_GAME, TIME_LIMIT_S } from "@/lib/server";

export async function POST() {
  const pseudo = await getPseudo();
  if (!pseudo) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const game = newGame(pseudo);
  return NextResponse.json({ token: sign(game), total: QUESTIONS_PER_GAME, timeLimit: TIME_LIMIT_S });
}
