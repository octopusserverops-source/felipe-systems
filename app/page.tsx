"use client";

import { useEffect, useState } from "react";
import { SystemState, Agent, CronJob, SurfSession, MadalenaRecord, MoneyMetrics, YoutubePipeline } from "@/lib/types";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    online: "bg-accent-green",
    done: "bg-accent-green",
    running: "bg-accent-cyan animate-pulse",
    idle: "bg-zinc-500",
    ok: "bg-accent-green",
    failed: "bg-red-500",
    paused: "bg-zinc-500",
    error: "bg-red-500",
  };
  return (
    <span className={`inline-block w-2 h-2 rounded-full ${colors[status] || "bg-zinc-500"} shadow-[0_0_8px_currentColor]`} />
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="section-header mb-3">{children}</div>;
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`glass-card p-4 glow-hover ${className}`}>{children}</div>;
}

function AgentCard({ agent }: { agent: Agent }) {
  const statusColor: Record<string, string> = {
    online: "text-accent-green",
    idle: "text-zinc-400",
    running: "text-accent-cyan",
    done: "text-accent-green",
    error: "text-red-400",
  };
  return (
    <div className="border border-white/5 rounded-lg p-3 hover:border-cyan-500/20 transition-all">
      <div className="flex items-center justify-between mb-1">
        <span className="mono-data text-xs font-semibold text-white">{agent.name}</span>
        <StatusDot status={agent.status} />
      </div>
      <div className="text-[10px] text-zinc-500 mb-2">{agent.description}</div>
      <div className="text-[11px] mono-data text-accent-cyan/80 truncate">
        {agent.status === "running" ? "→ " : ""}{agent.currentTask}
      </div>
      {agent.lastAction && (
        <div className="text-[10px] text-zinc-600 mt-1 truncate">
          last: {agent.lastAction}
        </div>
      )}
    </div>
  );
}

function CronCard({ job }: { job: CronJob }) {
  const time = job.lastRun ? format(parseISO(job.lastRun), "HH:mm", { locale: ptBR }) : "—";
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
      <div className="flex items-center gap-2">
        <StatusDot status={job.status} />
        <div>
          <div className="text-xs mono-data text-white">{job.name}</div>
          <div className="text-[10px] text-zinc-500">{job.schedule}</div>
        </div>
      </div>
      <div className="text-right">
        <div className="text-[10px] mono-data text-zinc-400">{time}</div>
        {job.result && <div className="text-[9px] text-zinc-600 truncate max-w-[120px]">{job.result}</div>}
      </div>
    </div>
  );
}

function SurfSessionRow({ session }: { session: SurfSession }) {
  const intensityColors: Record<string, string> = {
    low: "text-accent-green",
    medium: "text-accent-yellow",
    high: "text-accent-orange",
  };
  return (
    <div className="border-b border-white/5 py-3 last:border-0">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] mono-data text-white">
              {session.date ? format(parseISO(session.date), "dd/MM") : "—"}
            </span>
            <span className="text-[10px] mono-data text-zinc-500">{session.time}</span>
            <span className={`text-[10px] mono-data font-bold ${intensityColors[session.intensity || "medium"]}`}>
              {session.intensity?.toUpperCase() || "—"}
            </span>
          </div>
          <div className="text-[11px] text-zinc-300 mb-1">{session.notes}</div>
          <div className="text-[10px] text-zinc-600">
            {session.location} · {session.duration || "—"}{session.boardUsed ? ` · ${session.boardUsed}` : ""}
          </div>
        </div>
      </div>
    </div>
  );
}

function MadalenaRow({ record }: { record: MadalenaRecord }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
      <div className="flex items-center gap-3">
        <span className="text-[10px] mono-data text-zinc-500">
          {record.date ? format(parseISO(record.date), "dd/MM") : "—"}
        </span>
        <span className={`text-[10px] mono-data font-bold uppercase ${record.type === "ida" ? "text-accent-cyan" : "text-accent-purple"}`}>
          {record.type === "ida" ? "→ IDA" : "← VOLTA"}
        </span>
        <span className="text-[10px] mono-data text-zinc-400">{record.time}</span>
      </div>
      <span className="text-[10px] text-zinc-600 truncate max-w-[100px]">{record.notes || record.transport || ""}</span>
    </div>
  );
}

function MetricBar({ value, max, color = "bg-accent-cyan" }: { value: number; max: number; color?: string }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div className="h-1 bg-white/10 rounded-full overflow-hidden">
      <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function Dashboard() {
  const [state, setState] = useState<SystemState | null>(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    fetch("/state.json")
      .then((r) => r.json())
      .then((data: SystemState) => setState(data))
      .catch(console.error);

    const interval = setInterval(() => {
      fetch("/state.json")
        .then((r) => r.json())
        .then((data: SystemState) => setState(data))
        .catch(console.error);
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!state) {
    return (
      <div className="min-h-screen bg-bg-primary grid-bg flex items-center justify-center">
        <div className="text-center">
          <div className="text-accent-cyan text-4xl font-bold mono-data animate-pulse mb-2">FELIPE.SYSTEMS</div>
          <div className="text-zinc-500 text-sm mono-data">Loading mission control...</div>
        </div>
      </div>
    );
  }

  const costPct = (state.money.openrouterCostMonth / state.money.openrouterLimit) * 100;
  const todayEvents = state.upcomingEvents.filter(e => {
    const d = parseISO(e.date);
    return d >= now && d <= new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  });

  return (
    <div className="min-h-screen bg-bg-primary text-white">
      {/* Background grid */}
      <div className="fixed inset-0 grid-bg pointer-events-none opacity-100" />

      {/* Main content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 py-6 space-y-5">

        {/* ═══ HEADER ═══ */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="text-xl font-bold mono-data tracking-widest">
              <span className="text-accent-cyan">FELIPE</span>
              <span className="text-white/30">.SYSTEMS</span>
            </div>
            <div className="flex items-center gap-2">
              <StatusDot status="online" />
              <span className="text-[10px] mono-data text-accent-green">OPERATIONAL</span>
            </div>
          </div>
          <div className="text-right">
            <div className="mono-data text-[10px] text-zinc-500">última att</div>
            <div className="mono-data text-sm text-accent-cyan">
              {state.updatedAt ? format(parseISO(state.updatedAt), "HH:mm:ss", { locale: ptBR }) : "—"}
            </div>
            <div className="mono-data text-[10px] text-zinc-600">
              {now.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" })}
            </div>
          </div>
        </header>

        {/* ═══ TOP METRICS ROW ═══ */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* OpenRouter Cost */}
          <Card>
            <SectionLabel>OPENROUTER COST</SectionLabel>
            <div className="flex items-end justify-between">
              <div>
                <div className="metric-value text-2xl text-accent-cyan">
                  ${state.money.openrouterCostMonth.toFixed(2)}
                </div>
                <div className="text-[10px] text-zinc-500 mt-1">
                  hoje: <span className="text-white">${state.money.openrouterCostToday.toFixed(2)}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] mono-data text-zinc-600">limit</div>
                <div className="text-[10px] mono-data text-zinc-500">${state.money.openrouterLimit}</div>
              </div>
            </div>
            <div className="mt-3">
              <MetricBar value={state.money.openrouterCostMonth} max={state.money.openrouterLimit} />
            </div>
          </Card>

          {/* YouTube */}
          <Card>
            <SectionLabel>YOUTUBE PIPELINE</SectionLabel>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-500">subs</span>
                <span className="metric-value text-lg text-white">{state.money.youtubeSubs?.toLocaleString("pt-BR") || "0"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-500">views</span>
                <span className="metric-value text-lg text-white">{state.money.youtubeViews?.toLocaleString("pt-BR") || "0"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-500">revenue</span>
                <span className="metric-value text-lg text-accent-green">${state.money.youtubeRevenue || "0"}</span>
              </div>
            </div>
          </Card>

          {/* Surf */}
          <Card>
            <SectionLabel>SURF TRAINING</SectionLabel>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-500">sessões</span>
                <span className="metric-value text-lg text-accent-orange">{state.surf.sessions.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-500">próxima</span>
                <span className="metric-value text-[13px] text-white">
                  {state.surf.nextSession ? format(parseISO(state.surf.nextSession), "dd/MM HH:mm", { locale: ptBR }) : "—"}
                </span>
              </div>
              <div className="flex items-center gap-1 mt-1">
                <span className="text-[10px] text-zinc-500">Samuel</span>
                <StatusDot status="done" />
              </div>
            </div>
          </Card>

          {/* Templates */}
          <Card>
            <SectionLabel>TEMPLATES</SectionLabel>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-500">vendas</span>
                <span className="metric-value text-lg text-white">{state.money.templatesSold || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-zinc-500">revenue</span>
                <span className="metric-value text-lg text-accent-green">${state.money.templatesRevenue || "0"}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* ═══ MAIN CONTENT GRID ═══ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* LEFT COLUMN: Agents + Crons */}
          <div className="space-y-5">

            {/* Subagents */}
            <Card>
              <div className="flex items-center justify-between mb-4">
                <SectionLabel>SUBAGENTS</SectionLabel>
                <span className="text-[10px] mono-data text-zinc-600">{state.agents.length} active</span>
              </div>
              <div className="space-y-2">
                {state.agents.map((agent) => (
                  <AgentCard key={agent.id} agent={agent} />
                ))}
              </div>
            </Card>

            {/* Crons */}
            <Card>
              <SectionLabel>CRON JOBS</SectionLabel>
              <div className="space-y-0">
                {state.cronJobs.map((job) => (
                  <CronCard key={job.id} job={job} />
                ))}
              </div>
            </Card>

            {/* YouTube Next Action */}
            <Card className="border-l-2 border-l-accent-purple">
              <SectionLabel>YOUTUBE NEXT ACTION</SectionLabel>
              <div className="text-[13px] text-white font-medium mb-2">{state.youtube.nextAction}</div>
              <div className="text-[11px] text-zinc-500">nicho: <span className="text-zinc-300">{state.youtube.niche}</span></div>
              <div className="text-[11px] text-zinc-500">canal: <span className="text-accent-purple">{state.youtube.channelName}</span></div>
              <div className="mt-3 space-y-1">
                {state.youtube.pendingTasks.slice(0, 4).map((task, i) => (
                  <div key={i} className="text-[10px] text-zinc-600 flex items-center gap-2">
                    <span className="text-zinc-700">○</span>{task}
                  </div>
                ))}
                {state.youtube.pendingTasks.length > 4 && (
                  <div className="text-[10px] text-zinc-600">+{state.youtube.pendingTasks.length - 4} mais</div>
                )}
              </div>
            </Card>
          </div>

          {/* MIDDLE COLUMN: Surf + Madalena */}
          <div className="space-y-5">

            {/* Surf Sessions */}
            <Card>
              <div className="flex items-center justify-between mb-3">
                <SectionLabel>SURF SESSIONS</SectionLabel>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] mono-data text-zinc-500">Samuel</span>
                  <StatusDot status="done" />
                </div>
              </div>
              <div className="space-y-0">
                {state.surf.sessions.slice(0, 5).map((s, i) => (
                  <SurfSessionRow key={i} session={s} />
                ))}
              </div>
              {state.surf.goals.length > 0 && (
                <div className="mt-4 pt-3 border-t border-white/5">
                  <div className="text-[10px] text-zinc-600 mb-2 section-header">GOALS</div>
                  <div className="flex flex-wrap gap-1">
                    {state.surf.goals.map((g, i) => (
                      <span key={i} className="text-[10px] bg-accent-orange/10 text-accent-orange border border-accent-orange/20 px-2 py-0.5 rounded-full">
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            {/* Madalena */}
            <Card>
              <div className="flex items-center justify-between mb-3">
                <SectionLabel>MADALENA ESCOLA</SectionLabel>
                <span className="text-[10px] mono-data text-accent-cyan">↑ IDA</span>
                <span className="text-[10px] mono-data text-accent-purple">↓ VOLTA</span>
              </div>
              <div className="space-y-0">
                {state.madalena.slice(0, 7).map((r, i) => (
                  <MadalenaRow key={i} record={r} />
                ))}
              </div>
            </Card>
          </div>

          {/* RIGHT COLUMN: Events + MIM Thinking */}
          <div className="space-y-5">

            {/* Upcoming Events */}
            <Card>
              <SectionLabel>PRÓXIMOS 7 DIAS</SectionLabel>
              <div className="space-y-2">
                {todayEvents.length === 0 && (
                  <div className="text-[11px] text-zinc-600 py-4 text-center">Nenhum evento esta semana</div>
                )}
                {todayEvents.map((event, i) => {
                  const typeColors: Record<string, string> = {
                    family: "text-accent-purple",
                    surf: "text-accent-orange",
                    youtube: "text-accent-cyan",
                    personal: "text-accent-green",
                  };
                  return (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                      <div className="flex items-center gap-2">
                        <div className={`text-[10px] mono-data font-bold ${typeColors[event.type]}`}>
                          {event.type.toUpperCase()}
                        </div>
                        <div className="text-[11px] text-white">{event.title}</div>
                      </div>
                      <div className="text-[10px] mono-data text-zinc-500">
                        {format(parseISO(event.date), "dd/MM", { locale: ptBR })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Quick Links */}
            <Card>
              <SectionLabel>LINKS</SectionLabel>
              <div className="space-y-2">
                {[
                  { label: "OpenRouter", url: "https://openrouter.ai/manage", color: "text-accent-purple" },
                  { label: "YouTube Studio", url: "#", color: "text-red-400" },
                  { label: "Obsidian Vault", url: "#", color: "text-accent-cyan" },
                  { label: "Wyndham Surf", url: "#", color: "text-accent-orange" },
                ].map((link) => (
                  <a key={link.label} href={link.url} target="_blank" rel="noopener noreferrer"
                    className={`flex items-center justify-between text-[11px] ${link.color} hover:opacity-80 transition-opacity py-1`}>
                    <span>{link.label}</span>
                    <span className="text-zinc-600">↗</span>
                  </a>
                ))}
              </div>
            </Card>

            {/* Footer */}
            <Card className="text-center">
              <div className="mono-data text-[10px] text-zinc-600 mb-1">MIM v2.0 — MODO SÓCIO AUTÔNOMO</div>
              <div className="mono-data text-[9px] text-zinc-700">Coordenando agentes · 24/7 · Zero custo de LLM em watch mode</div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
