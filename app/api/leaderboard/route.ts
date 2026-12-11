import { NextResponse } from "next/server";
import { topScores, ALL } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const mode = new URL(req.url).searchParams.get("mode") || ALL;
  try {
    const rows = await topScores(mode);
    return NextResponse.json({ enabled: rows !== null, mode, rows: rows ?? [] });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ enabled: false, mode, rows: [] });
  }
}
