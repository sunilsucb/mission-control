"use client";

import { useEffect, useState } from "react";

interface StatusData {
  system: { hostname: string; platform: string; arch: string; uptime: number; nodeVersion: string };
  channels: { discord: string; telegram: string };
  skills: string[];
  stats: { memories: number; docs: number; activeTasks: number; cronJobs: number };
}

function StatusBadge({ status }: { status: string }) {
  const color = status === "connected" ? "bg-green/20 text-green" : "bg-text-muted/20 text-text-muted";
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>{status}</span>;
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-bg-card border border-border rounded-xl p-5">
      <h3 className="text-xs font-medium text-text-muted uppercase tracking-wider mb-3">{title}</h3>
      {children}
    </div>
  );
}

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export default function StatusPage() {
  const [data, setData] = useState<StatusData | null>(null);

  useEffect(() => {
    fetch("/api/status").then((r) => r.json()).then(setData);
  }, []);

  if (!data) return <div className="text-text-muted">Loading...</div>;

  return (
    <div className="max-w-5xl">
      <h2 className="text-xl font-semibold mb-6">Status Dashboard</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Memories" value={data.stats.memories} color="text-purple" />
        <StatCard label="Documents" value={data.stats.docs} color="text-blue" />
        <StatCard label="Active Tasks" value={data.stats.activeTasks} color="text-yellow" />
        <StatCard label="Cron Jobs" value={data.stats.cronJobs} color="text-green" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Card title="System">
          <div className="space-y-2 text-sm">
            <Row label="Hostname" value={data.system.hostname} />
            <Row label="Platform" value={`${data.system.platform} (${data.system.arch})`} />
            <Row label="Uptime" value={formatUptime(data.system.uptime)} />
            <Row label="Node" value={data.system.nodeVersion} />
          </div>
        </Card>

        <Card title="Channels">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <span className="w-2 h-2 rounded-full bg-accent-dim" />
                Discord
              </div>
              <StatusBadge status={data.channels.discord} />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <span className="w-2 h-2 rounded-full bg-blue" />
                Telegram
              </div>
              <StatusBadge status={data.channels.telegram} />
            </div>
          </div>
        </Card>
      </div>

      <Card title="Skills Installed">
        {data.skills.length === 0 ? (
          <p className="text-sm text-text-muted">No skills installed</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {data.skills.map((s) => (
              <span key={s} className="px-3 py-1 bg-bg-hover border border-border-light rounded-lg text-sm text-text-dim">
                {s}
              </span>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-bg-card border border-border rounded-xl p-5">
      <p className="text-xs text-text-muted uppercase tracking-wider">{label}</p>
      <p className={`text-2xl font-semibold mt-1 ${color}`}>{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-text-muted">{label}</span>
      <span className="text-text">{value}</span>
    </div>
  );
}
