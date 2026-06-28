"use client";

import { useEffect, useState } from "react";

interface TeamData {
  identity: string;
  user: string;
  mission: { statement: string };
}

function parseMarkdownFields(md: string): Record<string, string> {
  const fields: Record<string, string> = {};
  const lines = md.split("\n");
  for (const line of lines) {
    const match = line.match(/^\s*-\s*\*\*(.+?):\*\*\s*(.+)/);
    if (match) {
      fields[match[1].trim()] = match[2].trim();
    }
  }
  return fields;
}

export default function TeamPage() {
  const [data, setData] = useState<TeamData | null>(null);
  const [editing, setEditing] = useState(false);
  const [mission, setMission] = useState("");

  useEffect(() => {
    fetch("/api/team")
      .then((r) => r.json())
      .then((d: TeamData) => {
        setData(d);
        setMission(d.mission.statement);
      });
  }, []);

  async function saveMission() {
    await fetch("/api/team", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statement: mission }),
    });
    setEditing(false);
    if (data) setData({ ...data, mission: { statement: mission } });
  }

  if (!data) return <div className="text-text-muted">Loading...</div>;

  const agent = parseMarkdownFields(data.identity);
  const user = parseMarkdownFields(data.user);

  return (
    <div className="max-w-3xl">
      <h2 className="text-xl font-semibold mb-6">Team</h2>

      {/* Mission */}
      <div className="bg-bg-card border border-border rounded-xl p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-medium text-text-muted uppercase tracking-wider">Mission Statement</h3>
          {!editing && (
            <button onClick={() => setEditing(true)} className="text-xs text-accent hover:text-accent-dim transition-colors">
              Edit
            </button>
          )}
        </div>
        {editing ? (
          <div>
            <textarea
              value={mission}
              onChange={(e) => setMission(e.target.value)}
              rows={3}
              className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-accent resize-none"
            />
            <div className="flex justify-end gap-2 mt-2">
              <button onClick={() => { setEditing(false); setMission(data.mission.statement); }} className="px-3 py-1.5 text-xs text-text-muted hover:text-text">
                Cancel
              </button>
              <button onClick={saveMission} className="px-3 py-1.5 bg-accent text-white text-xs font-medium rounded-lg hover:bg-accent-dim">
                Save
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-text leading-relaxed">{data.mission.statement || "No mission statement set"}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Agent Card */}
        <div className="bg-bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-purple/20 flex items-center justify-center text-lg">
              {agent["Emoji"] || "?"}
            </div>
            <div>
              <h3 className="font-semibold">{agent["Name"] || "Agent"}</h3>
              <p className="text-xs text-text-muted">AI Agent</p>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            {agent["Creature"] && <Field label="Creature" value={agent["Creature"]} />}
            {agent["Vibe"] && <Field label="Vibe" value={agent["Vibe"]} />}
          </div>
        </div>

        {/* Human Card */}
        <div className="bg-bg-card border border-border rounded-xl p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-blue/20 flex items-center justify-center text-sm font-medium text-blue">
              {(user["Name"] || "?")[0]}
            </div>
            <div>
              <h3 className="font-semibold">{user["Name"] || "Human"}</h3>
              <p className="text-xs text-text-muted">Human</p>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            {user["Timezone"] && <Field label="Timezone" value={user["Timezone"]} />}
            {user["Discord"] && <Field label="Discord" value={user["Discord"]} />}
            {user["GitHub"] && <Field label="GitHub" value={user["GitHub"]} />}
          </div>
        </div>
      </div>

      {/* Raw Files */}
      <div className="mt-6 space-y-4">
        {data.identity && (
          <details className="bg-bg-card border border-border rounded-xl">
            <summary className="px-5 py-3 text-xs font-medium text-text-muted uppercase tracking-wider cursor-pointer hover:text-text transition-colors">
              IDENTITY.md (raw)
            </summary>
            <pre className="px-5 pb-4 text-xs text-text-dim whitespace-pre-wrap font-sans">{data.identity}</pre>
          </details>
        )}
        {data.user && (
          <details className="bg-bg-card border border-border rounded-xl">
            <summary className="px-5 py-3 text-xs font-medium text-text-muted uppercase tracking-wider cursor-pointer hover:text-text transition-colors">
              USER.md (raw)
            </summary>
            <pre className="px-5 pb-4 text-xs text-text-dim whitespace-pre-wrap font-sans">{data.user}</pre>
          </details>
        )}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-text-muted shrink-0">{label}</span>
      <span className="text-text text-right">{value}</span>
    </div>
  );
}
