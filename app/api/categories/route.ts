import { NextResponse } from "next/server";
import { categories, ALL, QUESTIONS } from "@/lib/server";

export async function GET() {
  return NextResponse.json({ all: { name: ALL, count: QUESTIONS.length }, categories: categories() });
}
