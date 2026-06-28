import { NextResponse } from "next/server";
import fs from "fs";
import os from "os";
import { MEMORY_DIR, SKILLS_DIR, TASKS_FILE, CRON_JOBS, WORKSPACE, ensureAppDataFiles } from "@/lib/paths";

export const dynamic = "force-dynamic";

function safeReadDir(dir: string): string[] {
  try { return fs.readdirSync(dir); } catch { return []; }
}

function safeReadJSON(file: string): unknown {
  try { return JSON.parse(fs.readFileSync(file, "utf-8")); } catch { return null; }
}

export async function GET() {
  ensureAppDataFiles();
  const memories = safeReadDir(MEMORY_DIR).filter(f => f.endsWith(".md"));
  const skills = safeReadDir(SKILLS_DIR);
  const tasks = (safeReadJSON(TASKS_FILE) as Array<Record<string, unknown>>) || [];
  const cronData = safeReadJSON(CRON_JOBS) as { jobs?: Array<Record<string, unknown>> } | null;
  const jobs = cronData?.jobs || [];

  const activeTasks = tasks.filter((t) => t.status === "in_progress" || t.status === "backlog").length;

  // Check channel status from cron jobs delivery config
  const hasDiscord = jobs.some((j) => {
    const d = j.delivery as Record<string, unknown> | undefined;
    return d?.channel === "discord";
  });
  const hasTelegram = jobs.some((j) => {
    const d = j.delivery as Record<string, unknown> | undefined;
    return d?.channel === "telegram";
  });

  // Gather docs
  const workspaceFiles = safeReadDir(WORKSPACE);
  const docCount = workspaceFiles.filter(f => /\.(md|txt|docx)$/i.test(f)).length;

  return NextResponse.json({
    system: {
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      uptime: os.uptime(),
      nodeVersion: process.version,
    },
    channels: {
      discord: hasDiscord ? "connected" : "unknown",
      telegram: hasTelegram ? "connected" : "unknown",
    },
    skills,
    stats: {
      memories: memories.length,
      docs: docCount,
      activeTasks,
      cronJobs: jobs.length,
    },
  });
}
