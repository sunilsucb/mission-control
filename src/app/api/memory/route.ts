import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { MEMORY_DIR } from "@/lib/paths";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const files = fs.readdirSync(MEMORY_DIR).filter((f) => f.endsWith(".md"));
    const memories = files.map((filename) => {
      const filePath = path.join(MEMORY_DIR, filename);
      const stat = fs.statSync(filePath);
      const content = fs.readFileSync(filePath, "utf-8");
      return {
        filename,
        content,
        size: stat.size,
        modified: stat.mtime.toISOString(),
      };
    });
    memories.sort((a, b) => new Date(b.modified).getTime() - new Date(a.modified).getTime());
    return NextResponse.json(memories);
  } catch {
    return NextResponse.json([]);
  }
}
