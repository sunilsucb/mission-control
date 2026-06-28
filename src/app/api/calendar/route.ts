import { NextResponse } from "next/server";
import fs from "fs";
import { CRON_JOBS } from "@/lib/paths";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = JSON.parse(fs.readFileSync(CRON_JOBS, "utf-8"));
    return NextResponse.json(data.jobs || []);
  } catch {
    return NextResponse.json([]);
  }
}
