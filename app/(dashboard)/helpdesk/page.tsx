import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import HelpdeskCharts from "@/components/helpdesk/HelpdeskCharts";

// ── Types ────────────────────────────────────────────────────────────
interface DailyRow {
  day: string;
  newTickets: number;
  inProgress: number;
  closed: number;
}

interface WeeklyRow {
  weekLabel: string;
  weekStart: string;
  newTickets: number;
  inProgress: number;
  closed: number;
  onboardings: number;
}

interface HelpdeskData {
  daily: DailyRow[];
  weekly: WeeklyRow[];
  kpi: {
    newThisWeek: number;
    inProgress: number;
    closedThisWeek: number;
    newDelta: number;
    wipDelta: number;
    closedDelta: number;
  };
}

// ── Jira fetch helpers ───────────────────────────────────────────────
const JIRA_DOMAIN  = process.env.JIRA_DOMAIN  ?? "";
const JIRA_PROJECT = process.env.JIRA_PROJECT ?? "";
const JIRA_TOKEN   = process.env.JIRA_API_TOKEN ?? "";

function fmt(dt: Date): string {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

async function jql(query: string): Promise<number> {
  const url = `https://${JIRA_DOMAIN}/rest/api/3/search?jql=${encodeURIComponent(query)}&maxResults=0`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Basic ${JIRA_TOKEN}`,
      Accept: "application/json",
    },
    next: { revalidate: 3600 }, // cache for 1 hour
  });
  if (!res.ok) throw new Error(`Jira API error: ${res.status}`);
  const json = (await res.json()) as { total?: number };
  return json.total ?? 0;
}

async function getData(): Promise<HelpdeskData> {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));

  // ── Daily (current week Mon–Sun) ──
  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dailyResults = await Promise.all(
    dayNames.map(async (day, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const nx = new Date(d);
      nx.setDate(d.getDate() + 1);
      const s = fmt(d), e = fmt(nx);
      const [newT, wip, closed] = await Promise.all([
        jql(`project="${JIRA_PROJECT}" AND created>="${s}" AND created<"${e}"`),
        jql(`project="${JIRA_PROJECT}" AND status="In Progress" AND updated>="${s}" AND updated<"${e}"`),
        jql(`project="${JIRA_PROJECT}" AND status in ("Done","Closed","Resolved") AND resolutiondate>="${s}" AND resolutiondate<"${e}"`),
      ]);
      return { day, newTickets: newT, inProgress: wip, closed };
    })
  );

  // ── Weekly (last 6 weeks) ──
  const weeklyResults = await Promise.all(
    Array.from({ length: 6 }, async (_, w) => {
      const ws = new Date(monday);
      ws.setDate(monday.getDate() - (5 - w) * 7);
      const we = new Date(ws);
      we.setDate(ws.getDate() + 7);
      const s = fmt(ws), e = fmt(we);
      const weekLabel = `${ws.toLocaleString("default", { month: "short" })} ${ws.getDate()}`;
      const [newT, wip, closed] = await Promise.all([
        jql(`project="${JIRA_PROJECT}" AND created>="${s}" AND created<"${e}"`),
        jql(`project="${JIRA_PROJECT}" AND status="In Progress" AND updated>="${s}" AND updated<"${e}"`),
        jql(`project="${JIRA_PROJECT}" AND status in ("Done","Closed","Resolved") AND resolutiondate>="${s}" AND resolutiondate<"${e}"`),
      ]);
      return { weekLabel, weekStart: s, newTickets: newT, inProgress: wip, closed, onboardings: 0 };
    })
  );

  // ── KPI deltas (current vs prior week) ──
  const cur = weeklyResults[weeklyResults.length - 1];
  const prv = weeklyResults[weeklyResults.length - 2];

  return {
    daily: dailyResults,
    weekly: weeklyResults,
    kpi: {
      newThisWeek: cur.newTickets,
      inProgress: cur.inProgress,
      closedThisWeek: cur.closed,
      newDelta: cur.newTickets - prv.newTickets,
      wipDelta: cur.inProgress - prv.inProgress,
      closedDelta: cur.closed - prv.closed,
    },
  };
}

// ── Delta helper ─────────────────────────────────────────────────────
function Delta({ value }: { value: number }) {
  if (value === 0) return <span className="text-[#6b7280]">→ unchanged</span>;
  const color = value > 0 ? "#34d399" : "#f87171";
  const arrow = value > 0 ? "↑" : "↓";
  return <span style={{ color }}>{arrow} {Math.abs(value)} vs prior week</span>;
}

// ── Page ─────────────────────────────────────────────────────────────
export default async function HelpdeskPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  let data: HelpdeskData | null = null;
  let error: string | null = null;

  try {
    data = await getData();
  } catch (err) {
    error = err instanceof Error ? err.message : "Failed to load Jira data";
  }

  const kpi = data?.kpi;

  return (
    <div>
      {/* ── Header ── */}
      <div className="flex items-end justify-between mb-8 pb-5 border-b border-white/7">
        <div>
          <p className="font-mono text-xs tracking-widest text-[#6b7280] uppercase mb-1">
            {JIRA_DOMAIN} · {JIRA_PROJECT}
          </p>
          <h2 className="text-2xl font-semibold text-[#e8eaed]">IT Helpdesk Queue</h2>
          <p className="text-xs text-[#6b7280] mt-1 uppercase tracking-widest">
            Rolling 7-Day + 6-Week Trend
          </p>
        </div>
        <div className="text-right font-mono text-xs text-[#6b7280]">
          <div className="flex items-center gap-2 justify-end">
            <span className={`inline-block w-2 h-2 rounded-full ${error ? "bg-[#f87171]" : "bg-[#34d399] animate-pulse"}`} />
            {error ? "Jira error" : "live — Jira REST API"}
          </div>
          <div>
            refreshed{" "}
            {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </div>
        </div>
      </div>

      {/* ── Error state ── */}
      {error && (
        <div className="bg-[#f87171]/10 border border-[#f87171]/30 rounded-xl p-4 mb-6 text-[#f87171] font-mono text-sm">
          Jira connection error: {error}. Check JIRA_DOMAIN, JIRA_PROJECT, and JIRA_API_TOKEN environment variables in Vercel.
        </div>
      )}

      {/* ── KPI Strip ── */}
      <div className="grid grid-cols-4 gap-3 mb-7">
        {[
          { label: "New This Week",       value: kpi?.newThisWeek,     delta: kpi?.newDelta,    color: "#4f9cf9",  accent: "border-t-2 border-[#4f9cf9]" },
          { label: "Work In Progress",    value: kpi?.inProgress,      delta: kpi?.wipDelta,    color: "#FBED24",  accent: "border-t-2 border-[#FBED24]" },
          { label: "Closed This Week",    value: kpi?.closedThisWeek,  delta: kpi?.closedDelta, color: "#34d399",  accent: "border-t-2 border-[#34d399]" },
          { label: "Onboardings",         value: null,                 delta: null,             color: "#a78bfa",  accent: "border border-[#FBED24]" },
        ].map((m) => (
          <div key={m.label} className={`bg-[#13161a] rounded-xl p-5 ${m.accent}`}>
            <div className="font-mono text-[10px] tracking-widest uppercase text-[#6b7280] mb-2">
              {m.label}
            </div>
            <div className="font-mono text-3xl font-medium leading-none" style={{ color: m.color }}>
              {m.value != null ? m.value.toLocaleString() : "—"}
            </div>
            <div className="font-mono text-[11px] mt-2 text-[#6b7280]">
              {m.delta != null ? <Delta value={m.delta} /> : "Enter via dashboard"}
            </div>
          </div>
        ))}
      </div>

      {/* ── Charts ── */}
      {data && <HelpdeskCharts daily={data.daily} weekly={data.weekly} />}
    </div>
  );
}
