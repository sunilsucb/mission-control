import { NextResponse } from "next/server";
import fs from "fs";
import { IDENTITY_FILE, USER_FILE, MISSION_FILE, ensureAppDataFiles } from "@/lib/paths";

export const dynamic = "force-dynamic";

function safeRead(file: string): string {
  try { return fs.readFileSync(file, "utf-8"); } catch { return ""; }
}

export async function GET() {
  ensureAppDataFiles();
  const identity = safeRead(IDENTITY_FILE);
  const user = safeRead(USER_FILE);
  let mission = { statement: "" };
  try { mission = JSON.parse(fs.readFileSync(MISSION_FILE, "utf-8")); } catch {}

  return NextResponse.json({ identity, user, mission });
}

export async function PUT(req: Request) {
  ensureAppDataFiles();
  const body = await req.json();
  if (body.statement !== undefined) {
    fs.writeFileSync(MISSION_FILE, JSON.stringify({ statement: body.statement }, null, 2));
  }
  return NextResponse.json({ ok: true });
}
