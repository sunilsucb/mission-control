import fs from "fs";
import path from "path";

export const WORKSPACE = process.env.MISSION_CONTROL_WORKSPACE || path.resolve(process.cwd(), "..");
const OPENCLAW_HOME = process.env.OPENCLAW_HOME || path.join(path.dirname(WORKSPACE), ".openclaw");
const APP_DATA_DIR = process.env.MISSION_CONTROL_DATA_DIR || path.join(process.cwd(), "data");

export const MEMORY_DIR = path.join(WORKSPACE, "memory");
export const SKILLS_DIR = path.join(WORKSPACE, "skills");
export const CRON_JOBS = process.env.MISSION_CONTROL_CRON_FILE || path.join(OPENCLAW_HOME, "cron", "jobs.json");
export const IDENTITY_FILE = path.join(WORKSPACE, "IDENTITY.md");
export const USER_FILE = path.join(WORKSPACE, "USER.md");
export const TASKS_FILE = path.join(APP_DATA_DIR, "tasks.json");
export const MISSION_FILE = path.join(APP_DATA_DIR, "mission.json");

const TASKS_EXAMPLE_FILE = path.join(APP_DATA_DIR, "tasks.example.json");
const MISSION_EXAMPLE_FILE = path.join(APP_DATA_DIR, "mission.example.json");

function ensureFile(targetFile: string, exampleFile: string, fallbackContent: string) {
  fs.mkdirSync(path.dirname(targetFile), { recursive: true });
  if (fs.existsSync(targetFile)) return;
  if (fs.existsSync(exampleFile)) {
    fs.copyFileSync(exampleFile, targetFile);
    return;
  }
  fs.writeFileSync(targetFile, fallbackContent, "utf-8");
}

export function ensureAppDataFiles() {
  ensureFile(TASKS_FILE, TASKS_EXAMPLE_FILE, "[]\n");
  ensureFile(MISSION_FILE, MISSION_EXAMPLE_FILE, '{\n  "statement": "Describe your mission here."\n}\n');
}
