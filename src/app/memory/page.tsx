"use client";

import { useEffect, useState } from "react";

interface Memory {
  filename: string;
  content: string;
  size: number;
  modified: string;
}

export default function MemoryPage() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [selected, setSelected] = useState<Memory | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/memory").then((r) => r.json()).then(setMemories);
  }, []);

  const filtered = memories.filter(
    (m) =>
      m.filename.toLowerCase().includes(search.toLowerCase()) ||
      m.content.toLowerCase().includes(search.toLowerCase())
  );

  const memoryIndex = filtered.find((m) => m.filename === "MEMORY.md");
  const others = filtered.filter((m) => m.filename !== "MEMORY.md");

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Memory</h2>
        <span className="text-sm text-text-muted">{memories.length} files</span>
      </div>

      <input
        placeholder="Search memories..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full bg-bg-card border border-border rounded-lg px-4 py-2.5 text-sm text-text placeholder:text-text-muted focus:outline-none focus:border-accent mb-6"
      />

      {selected ? (
        <div>
          <button
            onClick={() => setSelected(null)}
            className="flex items-center gap-1 text-sm text-text-muted hover:text-text mb-4 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
            Back
          </button>
          <div className="bg-bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">{selected.filename}</h3>
              <span className="text-xs text-text-muted">{new Date(selected.modified).toLocaleString()}</span>
            </div>
            <div className="prose prose-invert prose-sm max-w-none">
              <pre className="whitespace-pre-wrap text-sm text-text-dim font-sans leading-relaxed">{selected.content}</pre>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {memoryIndex && (
            <div
              onClick={() => setSelected(memoryIndex)}
              className="bg-bg-card border border-accent/30 rounded-xl p-4 cursor-pointer hover:border-accent/50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                  <span className="font-medium text-accent">Long-term Memory</span>
                </div>
                <span className="text-xs text-text-muted">{new Date(memoryIndex.modified).toLocaleDateString()}</span>
              </div>
              <p className="text-xs text-text-muted mt-1">MEMORY.md — master index</p>
            </div>
          )}

          {others.map((m) => (
            <div
              key={m.filename}
              onClick={() => setSelected(m)}
              className="bg-bg-card border border-border rounded-xl p-4 cursor-pointer hover:border-border-light transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{m.filename}</span>
                <span className="text-xs text-text-muted">{new Date(m.modified).toLocaleDateString()}</span>
              </div>
              <p className="text-xs text-text-muted mt-1 line-clamp-2">
                {m.content.split("\n").filter(Boolean).slice(0, 2).join(" ")}
              </p>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="text-center py-12 text-text-muted">
              {search ? "No memories match your search" : "No memory files found"}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
