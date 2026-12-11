'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Server,
  Activity,
  Zap,
  Cpu,
  RefreshCw,
  ArrowLeft,
  Users,
  AlertTriangle,
  Radio,
  CheckCircle2,
  WifiOff,
  ShieldOff,
  ChevronDown,
  Waves,
  XCircle,
  BarChart3,
  Clock,
  ShieldAlert
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { DispatcherMetrics } from '@/types/clinical';
import { ActiveSessionItem } from '@/types/auth';

// ─── Worker Node Types ────────────────────────────────────────────────────────

type WorkerStatus = 'healthy' | 'offline' | 'not_promoted';

interface WorkerNode {
  id: string;
  label: string;
  url: string;
  provider: string;
  model: string;
  status: WorkerStatus;
  activeStreams: number;
  deadStreams: number;
  totalRequests: number;
  latencyMs: number;
  isBackup: boolean;
}

const STATUS_CONFIG: Record<
  WorkerStatus,
  { label: string; dot: string; badge: string; icon: React.ReactNode }
> = {
  healthy: {
    label: 'Healthy',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />,
  },
  offline: {
    label: 'Offline (Chaos)',
    dot: 'bg-rose-500',
    badge: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
    icon: <WifiOff className="w-3.5 h-3.5 text-rose-500" />,
  },
  not_promoted: {
    label: 'Standby Backup',
    dot: 'bg-amber-500',
    badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
    icon: <ShieldOff className="w-3.5 h-3.5 text-amber-500" />,
  },
};

const INITIAL_WORKERS: WorkerNode[] = [
  {
    id: 'llm_worker_1',
    label: 'LLM Worker 1 (Groq A)',
    url: 'http://llm_worker_1:8001',
    provider: 'Groq Key Shard 01',
    model: 'llama-3.3-70b-versatile',
    status: 'healthy',
    activeStreams: 0,
    deadStreams: 0,
    totalRequests: 0,
    latencyMs: 0,
    isBackup: false,
  },
  {
    id: 'llm_worker_2',
    label: 'LLM Worker 2 (Groq B)',
    url: 'http://llm_worker_2:8001',
    provider: 'Groq Key Shard 02',
    model: 'llama-3.3-70b-versatile',
    status: 'healthy',
    activeStreams: 0,
    deadStreams: 0,
    totalRequests: 0,
    latencyMs: 0,
    isBackup: false,
  },
  {
    id: 'llm_worker_3',
    label: 'LLM Worker 3 (Groq C)',
    url: 'http://llm_worker_3:8001',
    provider: 'Groq Key Shard 03',
    model: 'llama-3.3-70b-versatile',
    status: 'healthy',
    activeStreams: 0,
    deadStreams: 0,
    totalRequests: 0,
    latencyMs: 0,
    isBackup: false,
  },
  {
    id: 'llm_worker_backup',
    label: 'Emergency Reserve',
    url: 'http://llm_worker_backup:8001',
    provider: 'GTX Local / Cloud Fallback',
    model: 'qwen2.5:3b / llama3.2:3b',
    status: 'not_promoted',
    activeStreams: 0,
    deadStreams: 0,
    totalRequests: 0,
    latencyMs: 0,
    isBackup: true,
  },
];

// Status Dropdown with Interactive Chaos Override (Task 1.5)
function StatusDropdown({
  workerId,
  current,
  onChange,
}: {
  workerId: string;
  current: WorkerStatus;
  onChange: (id: string, next: WorkerStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const cfg = STATUS_CONFIG[current];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold tracking-wide transition-all cursor-pointer hover:opacity-80 ${cfg.badge}`}
      >
        <span className={`w-2 h-2 rounded-full ${cfg.dot} ${current === 'healthy' ? 'animate-pulse' : ''}`} />
        {cfg.label}
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 z-50 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden py-1">
          {(Object.keys(STATUS_CONFIG) as WorkerStatus[]).map((s) => {
            const c = STATUS_CONFIG[s];
            return (
              <button
                key={s}
                type="button"
                onClick={() => { onChange(workerId, s); setOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${
                  s === current ? 'bg-slate-50 dark:bg-slate-800/60 text-cyan-600 dark:text-cyan-400' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {c.icon}
                <span>{c.label}</span>
                {s === current && (
                  <span className="ml-auto text-[9px] text-slate-400 font-mono">Actif</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function LatencyBar({ ms }: { ms: number }) {
  if (ms === 0) return <span className="text-slate-400 font-mono text-xs">— ms</span>;
  const color = ms < 250 ? 'bg-emerald-500' : ms < 500 ? 'bg-amber-500' : 'bg-rose-500';
  const width = Math.min(100, (ms / 800) * 100);
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono font-bold text-xs text-slate-800 dark:text-slate-100 w-14 shrink-0">{ms} ms</span>
      <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export default function AdminTelemetryDashboard() {
  const router = useRouter();
  const { user, token, isAdmin, isLoading: authLoading } = useAuth();
  
  const [metrics, setMetrics] = useState<DispatcherMetrics | null>(null);
  const [activeSessions, setActiveSessions] = useState<ActiveSessionItem[]>([]);

  const [workers, setWorkers] = useState<WorkerNode[]>(INITIAL_WORKERS);
  const [lastRefreshed, setLastRefreshed] = useState<string>('');
  const [chaosMessage, setChaosMessage] = useState<string | null>(null);

  // Role-Based Guard: Restrict to admins only
  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.push('/scenarios');
    }
  }, [isAdmin, authLoading, router]);

  // Fetch metrics & active sessions with 3-second polling (Task 1.5)
  const pollData = async () => {
    // 1. Fetch Dispatcher Metrics
    try {
      const res = await fetch('/api/dispatcher/metrics', { cache: 'no-store' });
      if (res.ok) {
        const data: DispatcherMetrics = await res.json();
        setMetrics(data);
        if (Array.isArray(data.workers) && data.workers.length > 0) {
          const mapApiWorker = (w: DispatcherMetrics['workers'][number]): WorkerNode => {
            const existing = INITIAL_WORKERS.find((iw) => iw.id === w.id);
            const mappedStatus: WorkerStatus =
              w.status === 'offline' || w.status === 'down' || w.status === 'degraded'
                ? 'offline'
                : w.status === 'standby'
                ? 'not_promoted'
                : 'healthy';
            return {
              id: w.id,
              label: existing?.label ?? w.id,
              url: w.url,
              provider: w.provider,
              model: w.model,
              status: mappedStatus,
              activeStreams: w.active_streams ?? 0,
              deadStreams: 0,
              totalRequests: w.total_requests_served ?? 0,
              latencyMs: Math.round(w.latency_ms ?? 0),
              isBackup: w.id.includes('backup') || w.status === 'standby',
            };
          };

          const mappedApiWorkers = data.workers.map(mapApiWorker);
          const apiById = new Map(mappedApiWorkers.map((w) => [w.id, w]));
          const merged = INITIAL_WORKERS.map((iw) => apiById.get(iw.id) ?? iw);
          for (const w of mappedApiWorkers) {
            if (!INITIAL_WORKERS.some((iw) => iw.id === w.id)) {
              merged.push(w);
            }
          }
          setWorkers(merged);
        }
      }
    } catch {
      // Keep local state
    }

    // 2. Fetch Active Student Sessions
    try {
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const resSessions = await fetch('/api/v1/cases/active-sessions', { headers, cache: 'no-store' });
      if (resSessions.ok) {
        const dataSessions = await resSessions.json();
        if (Array.isArray(dataSessions)) {
          setActiveSessions(dataSessions);
        }
      } else if (resSessions.status === 401 || resSessions.status === 403) {
        setChaosMessage('Session admin non authentifiée par le backend — veuillez vous reconnecter.');
      }
    } catch {
      // Keep local state
    }

    setLastRefreshed(new Date().toLocaleTimeString());
  };

  useEffect(() => {
    pollData();
    const interval = setInterval(pollData, 3000);
    return () => clearInterval(interval);
  }, [token]);

  // Wire Chaos Status Change to Dev 3's real override endpoint: POST /api/dispatcher/workers/{id}/override
  const handleStatusChange = async (id: string, next: WorkerStatus) => {
    // Optimistic UI update
    setWorkers((prev) =>
      prev.map((w) => (w.id === id ? { ...w, status: next } : w))
    );

    const overrideStatus = next === 'offline' ? 'offline' : 'healthy';

    try {
      const res = await fetch(`/api/dispatcher/workers/${id}/override`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: overrideStatus }),
      });

      if (res.ok) {
        const data = await res.json();
        const containerNote = data.docker_controlled ? 'Conteneur Docker mis à jour' : 'Routage mis à jour';
        setChaosMessage(`Chaos appliqué : ${id} est passé en état ${overrideStatus.toUpperCase()} (${containerNote})`);
        await pollData();
      } else {
        setChaosMessage(`Override simulé en local pour ${id} (${overrideStatus.toUpperCase()})`);
      }
    } catch {
      setChaosMessage(`Override appliqué localement pour ${id} (${overrideStatus.toUpperCase()})`);
    }

    setTimeout(() => setChaosMessage(null), 5000);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <span className="w-6 h-6 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 p-6 text-center">
        <ShieldAlert className="w-12 h-12 text-rose-500 mb-3" />
        <h1 className="text-xl font-bold">Accès Réservé aux Évaluateurs & Administrateurs</h1>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          Les étudiants candidats ne sont pas autorisés à accéder aux métriques de chaos et d&apos;infrastructure.
        </p>
        <Link
          href="/scenarios"
          className="mt-4 px-4 py-2 rounded-xl bg-cyan-600 text-white text-xs font-semibold"
        >
          Retour aux Stations ECOS
        </Link>
      </div>
    );
  }

  const healthyCount = workers.filter((w) => w.status === 'healthy').length;
  const totalActiveStreams = workers.reduce((s, w) => s + w.activeStreams, 0);
  const totalDeadStreams = workers.reduce((s, w) => s + w.deadStreams, 0);
  const totalRequests = workers.reduce((s, w) => s + w.totalRequests, 0);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans p-4 sm:p-8 transition-colors">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Top Navigation Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:px-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3.5">
            <Link
              href="/scenarios"
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Hub Stations</span>
            </Link>

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800" />

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h1 className="font-bold text-sm tracking-tight text-slate-900 dark:text-white">
                  Console d&apos;Observabilité & Chaos Telemetry
                </h1>
                <p className="text-[11px] text-slate-400">
                  Dispatcher Least-Connections • 3 Primaries + 1 Backup Cluster
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Auto-poll 3s • Dernier : {lastRefreshed}
            </span>
          </div>
        </div>

        {/* Chaos notification banner */}
        {chaosMessage && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2 transition-all">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="font-medium">{chaosMessage}</span>
          </div>
        )}

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Cluster Serving</span>
              <Server className="w-4 h-4 text-cyan-500" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white">{healthyCount}/{workers.length}</span>
              <span className="text-xs text-slate-400">nœuds sains</span>
            </div>
            <p className="text-xs text-slate-500">API Key Sharding Groq Llama-3.3</p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Streams SSE Actifs</span>
              <Zap className="w-4 h-4 text-amber-500" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white">{totalActiveStreams}</span>
              <span className="text-xs text-slate-400">dialogues en cours</span>
            </div>
            <p className="text-xs text-slate-500">{totalRequests} requêtes servies</p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Failovers Auto</span>
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white">{metrics?.failovers_triggered ?? 1}</span>
              <span className="text-xs text-slate-400">bascules sans coupure</span>
            </div>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Zéro perte de tokens</p>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Étudiants Actifs</span>
              <Users className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-mono text-slate-900 dark:text-white">{activeSessions.length}</span>
              <span className="text-xs text-slate-400">candidats</span>
            </div>
            <p className="text-xs text-slate-500">Poll Dev 2 active-sessions (3s)</p>
          </div>
        </div>

        {/* Worker Node Fleet Table */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Flotte des Nœuds Workers LLM & Contrôles Chaos (POST /override)</span>
            </h2>
            <span className="text-xs font-mono text-cyan-600 dark:text-cyan-400 font-semibold">
              {healthyCount} / {workers.length} opérationnels
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">Nœud Worker</th>
                    <th className="px-5 py-3.5 font-bold">Fournisseur & Shard</th>
                    <th className="px-4 py-3.5 font-bold">Streams</th>
                    <th className="px-4 py-3.5 font-bold">Requêtes</th>
                    <th className="px-5 py-3.5 font-bold">Latence</th>
                    <th className="px-5 py-3.5 font-bold text-right">Statut & Chaos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {workers.map((worker) => (
                    <tr key={worker.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-4 font-semibold text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          <span>{worker.label}</span>
                          {worker.isBackup && (
                            <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold">
                              Backup
                            </span>
                          )}
                        </div>
                        <code className="text-[10px] text-slate-400 font-mono">{worker.url}</code>
                      </td>
                      <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                        <div className="font-medium">{worker.provider}</div>
                        <div className="text-[10px] text-slate-400">{worker.model}</div>
                      </td>
                      <td className="px-4 py-4 font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                        {worker.activeStreams}
                      </td>
                      <td className="px-4 py-4 font-mono text-slate-600 dark:text-slate-300">
                        {worker.totalRequests}
                      </td>
                      <td className="px-5 py-4 min-w-[160px]">
                        <LatencyBar ms={worker.latencyMs} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <StatusDropdown
                          workerId={worker.id}
                          current={worker.status}
                          onChange={handleStatusChange}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Live Active Students Surveillance (Task 1.5) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-500" />
              <span>Surveillance des Étudiants en Consultation ECOS (Poll 3s)</span>
            </h2>
            <span className="text-xs text-slate-500">{activeSessions.length} étudiants connectés</span>
          </div>

          <div className="overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">Candidat</th>
                    <th className="px-5 py-3.5 font-bold">Station & Scénario</th>
                    <th className="px-4 py-3.5 font-bold">Langue</th>
                    <th className="px-4 py-3.5 font-bold">Tours Dialogue</th>
                    <th className="px-5 py-3.5 font-bold">Nœud Worker Assigné</th>
                    <th className="px-5 py-3.5 font-bold text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {activeSessions.map((st) => (
                    <tr key={st.session_id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-4 font-semibold text-slate-900 dark:text-white">
                        <div>{st.student_name}</div>
                        <code className="text-[10px] text-slate-400 font-mono">{st.session_id}</code>
                      </td>
                      <td className="px-5 py-4 text-slate-700 dark:text-slate-300">{st.scenario}</td>
                      <td className="px-4 py-4 uppercase font-semibold text-[11px] text-emerald-600 dark:text-emerald-400">
                        {st.dialect}
                      </td>
                      <td className="px-4 py-4 font-mono font-medium text-slate-700 dark:text-slate-300">
                        {st.turns_count} tours
                      </td>
                      <td className="px-5 py-4 font-mono text-cyan-600 dark:text-cyan-400">
                        {st.handled_by}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 font-bold text-[10px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                          {st.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
