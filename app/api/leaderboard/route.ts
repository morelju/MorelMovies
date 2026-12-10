import { NextResponse } from "next/server";
import { topScores } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await topScores("questions");
    return NextResponse.json({ enabled: rows !== null, rows: rows ?? [] });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ enabled: false, rows: [] });
  }
}
