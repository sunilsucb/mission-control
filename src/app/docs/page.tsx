"use client";

import { useEffect, useState } from "react";

interface Doc {
  filename: string;
  path: string;
  size: number;
  modified: string;
  category: string;
  preview: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  Markdown: "text-blue",
  Document: "text-purple",
  Text: "text-green",
  Data: "text-yellow",
  Other: "text-text-muted",
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocsPage() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [selected, setSelected] = useState<Doc | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/docs").then((r) => r.json()).then(setDocs);
  }, []);

  const filtered = docs.filter(
    (d) =>
      d.filename.toLowerCase().includes(search.toLowerCase()) ||
      d.path.toLowerCase().includes(search.toLowerCase())
  );

  const categories = [...new Set(filtered.map((d) => d.category))];

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Documents</h2>
        <span className="text-sm text-text-muted">{docs.length} files</span>
      </div>

      <input
        placeholder="Search documents..."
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
              <div className="flex items-center gap-3 text-xs text-text-muted">
                <span>{formatSize(selected.size)}</span>
                <span>{new Date(selected.modified).toLocaleString()}</span>
              </div>
            </div>
            {selected.preview ? (
              <pre className="whitespace-pre-wrap text-sm text-text-dim font-sans leading-relaxed">{selected.preview}</pre>
            ) : (
              <p className="text-sm text-text-muted">Preview not available for this file type</p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {categories.map((cat) => (
            <div key={cat}>
              <h3 className={`text-xs font-medium uppercase tracking-wider mb-3 ${CATEGORY_COLORS[cat] || "text-text-muted"}`}>{cat}</h3>
              <div className="space-y-1">
                {filtered
                  .filter((d) => d.category === cat)
                  .map((doc) => (
                    <div
                      key={doc.path}
                      onClick={() => setSelected(doc)}
                      className="flex items-center justify-between bg-bg-card border border-border rounded-lg px-4 py-3 cursor-pointer hover:border-border-light transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <svg className="w-4 h-4 text-text-muted shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{doc.filename}</p>
                          <p className="text-xs text-text-muted truncate">{doc.path}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-text-muted shrink-0 ml-4">
                        <span>{formatSize(doc.size)}</span>
                        <span>{new Date(doc.modified).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="text-center py-12 text-text-muted">
              {search ? "No documents match your search" : "No documents found"}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
