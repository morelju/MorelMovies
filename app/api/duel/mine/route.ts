import { NextResponse } from "next/server";
import { getPseudo } from "@/lib/server";
import { myDuels, DuelError } from "@/lib/duel";

export const dynamic = "force-dynamic";

export async function GET() {
  const pseudo = await getPseudo();
  if (!pseudo) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  try {
    return NextResponse.json({ duels: await myDuels(pseudo) });
  } catch (e) {
    if (e instanceof DuelError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "Erreur." }, { status: 500 });
  }
}
