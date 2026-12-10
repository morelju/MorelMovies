import { NextResponse } from "next/server";
import { getPseudo } from "@/lib/server";

export async function GET() {
  return NextResponse.json({ pseudo: await getPseudo() });
}
