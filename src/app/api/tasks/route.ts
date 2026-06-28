import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import { TASKS_FILE, ensureAppDataFiles } from "@/lib/paths";

export const dynamic = "force-dynamic";

function readTasks(): Array<Record<string, unknown>> {
  ensureAppDataFiles();
  try {
    return JSON.parse(fs.readFileSync(TASKS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeTasks(tasks: Array<Record<string, unknown>>) {
  ensureAppDataFiles();
  fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2));
}

export async function GET() {
  return NextResponse.json(readTasks());
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const tasks = readTasks();
  const task = {
    id: crypto.randomUUID(),
    title: body.title || "Untitled",
    description: body.description || "",
    status: body.status || "backlog",
    assignee: body.assignee || "Operator",
    createdAt: new Date().toISOString(),
  };
  tasks.push(task);
  writeTasks(tasks);
  return NextResponse.json(task, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const tasks = readTasks();
  const idx = tasks.findIndex((t) => t.id === body.id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  tasks[idx] = { ...tasks[idx], ...body };
  writeTasks(tasks);
  return NextResponse.json(tasks[idx]);
}
