import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { setSession } from "@/lib/server";

export async function POST(req: Request) {
  const { pseudo, code } = await req.json().catch(() => ({}));
  const name = String(pseudo ?? "").trim().replace(/\s+/g, " ").slice(0, 24);
  if (name.length < 2) {
    return NextResponse.json({ error: "Choisis un pseudo (2 caractères minimum)." }, { status: 400 });
  }
  const expected = process.env.ACCESS_CODE ?? "";
  const given = String(code ?? "").trim();
  const a = Buffer.from(given.toLowerCase());
  const b = Buffer.from(expected.toLowerCase());
  if (!expected || a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Code d'accès incorrect." }, { status: 401 });
  }
  await setSession(name);
  return NextResponse.json({ pseudo: name });
}
