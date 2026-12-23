import { NextResponse } from "next/server";
import { getPseudo } from "@/lib/server";
import { getDuel, DuelError } from "@/lib/duel";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const pseudo = await getPseudo();
  if (!pseudo) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  try {
    return NextResponse.json(await getDuel((await params).id, pseudo));
  } catch (e) {
    if (e instanceof DuelError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "Erreur." }, { status: 500 });
  }
}
