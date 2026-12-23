import { NextResponse } from "next/server";
import { categories, ALL, ACTIVE } from "@/lib/server";

export async function GET() {
  return NextResponse.json({ all: { name: ALL, count: ACTIVE.length }, categories: categories() });
}
