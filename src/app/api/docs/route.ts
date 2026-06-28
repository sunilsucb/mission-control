import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { WORKSPACE } from "@/lib/paths";

export const dynamic = "force-dynamic";

function categorize(filename: string): string {
  if (filename.endsWith(".md")) return "Markdown";
  if (filename.endsWith(".docx")) return "Document";
  if (filename.endsWith(".txt")) return "Text";
  if (filename.endsWith(".json")) return "Data";
  return "Other";
}

function scanDir(dir: string, prefix = ""): Array<Record<string, unknown>> {
  const results: Array<Record<string, unknown>> = [];
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.name === "node_modules" || entry.name === ".next") continue;
      const fullPath = path.join(dir, entry.name);
      const relPath = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isFile() && /\.(md|docx|txt)$/i.test(entry.name)) {
        const stat = fs.statSync(fullPath);
        let preview = "";
        if (entry.name.endsWith(".md") || entry.name.endsWith(".txt")) {
          try { preview = fs.readFileSync(fullPath, "utf-8"); } catch {}
        }
        results.push({
          filename: entry.name,
          path: relPath,
          fullPath,
          size: stat.size,
          modified: stat.mtime.toISOString(),
          category: categorize(entry.name),
          preview,
        });
      }
      if (entry.isDirectory() && entry.name !== "mission-control") {
        results.push(...scanDir(fullPath, relPath));
      }
    }
  } catch {}
  return results;
}

export async function GET() {
  const docs = scanDir(WORKSPACE);
  docs.sort((a, b) => new Date(b.modified as string).getTime() - new Date(a.modified as string).getTime());
  return NextResponse.json(docs);
}
