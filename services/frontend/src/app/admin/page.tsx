'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Server,
  Activity,
  Zap,
  Cpu,
  RefreshCw,
  ArrowLeft,
  Users,
  Database,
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
} from 'lucide-react';
import { DispatcherMetrics } from '@/types/clinical';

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

// ─── Status config ─────────────────────────────────────────────────────────────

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
    label: 'Offline',
    dot: 'bg-rose-500',
    badge: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25',
    icon: <WifiOff className="w-3.5 h-3.5 text-rose-500" />,
  },
  not_promoted: {
    label: 'Not Promoted',
    dot: 'bg-amber-500',
    badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
    icon: <ShieldOff className="w-3.5 h-3.5 text-amber-500" />,
  },
};

// ─── Initial worker data ───────────────────────────────────────────────────────

const INITIAL_WORKERS: WorkerNode[] = [
  {
    id: 'llm_worker_1',
    label: 'LLM Worker 1',
    url: 'http://llm-engine-1:8001',
    provider: 'Google / Gemini',
    model: 'gemini-2.0-flash',
    status: 'healthy',
    activeStreams: 3,
    deadStreams: 1,
    totalRequests: 482,
    latencyMs: 312,
    isBackup: false,
  },
  {
    id: 'llm_worker_2',
    label: 'LLM Worker 2',
    url: 'http://llm-engine-2:8001',
    provider: 'Google / Gemini',
    model: 'gemini-2.0-flash',
    status: 'healthy',
    activeStreams: 2,
    deadStreams: 0,
    totalRequests: 318,
    latencyMs: 287,
    isBackup: false,
  },
  {
    id: 'llm_worker_3',
    label: 'LLM Worker 3',
    url: 'http://llm-engine-3:8001',
    provider: 'Google / Gemini',
    model: 'gemini-2.0-flash',
    status: 'not_promoted',
    activeStreams: 0,
    deadStreams: 2,
    totalRequests: 95,
    latencyMs: 0,
    isBackup: false,
  },
  {
    id: 'llm_worker_backup',
    label: 'Worker Backup',
    url: 'http://llm-engine-backup:8001',
    provider: 'Google / Gemini',
    model: 'gemini-2.0-flash-lite',
    status: 'not_promoted',
    activeStreams: 0,
    deadStreams: 0,
    totalRequests: 12,
    latencyMs: 0,
    isBackup: true,
  },
];

// ─── Status Dropdown Component ─────────────────────────────────────────────────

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
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wide transition-all cursor-pointer hover:opacity-80 ${cfg.badge}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} ${current === 'healthy' ? 'animate-pulse' : ''}`} />
        {cfg.label}
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 z-50 w-44 rounded-2xl bg-white dark:bg-[#0B132B] border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden">
          {(Object.keys(STATUS_CONFIG) as WorkerStatus[]).map((s) => {
            const c = STATUS_CONFIG[s];
            return (
              <button
                key={s}
                type="button"
                onClick={() => { onChange(workerId, s); setOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${
                  s === current ? 'bg-slate-50 dark:bg-slate-800/60' : ''
                }`}
              >
                {c.icon}
                <span className="text-slate-700 dark:text-slate-200">{c.label}</span>
                {s === current && (
                  <span className="ml-auto text-[9px] text-slate-400 uppercase font-mono">current</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Latency bar ───────────────────────────────────────────────────────────────

function LatencyBar({ ms }: { ms: number }) {
  if (ms === 0) return <span className="text-slate-400 font-mono text-xs">— ms</span>;
  const color = ms < 300 ? 'bg-emerald-500' : ms < 600 ? 'bg-amber-500' : 'bg-rose-500';
  const width = Math.min(100, (ms / 1000) * 100);
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono font-bold text-xs text-slate-800 dark:text-slate-100 w-14 shrink-0">{ms} ms</span>
      <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function AdminTelemetryDashboard() {
  const [metrics, setMetrics] = useState<DispatcherMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<string>('');
  const [workers, setWorkers] = useState<WorkerNode[]>(INITIAL_WORKERS);

  const fetchMetrics = async () => {
    try {
      const res = await fetch('/api/dispatcher/metrics');
      if (res.ok) {
        const data: DispatcherMetrics = await res.json();
        setMetrics(data);
      }
    } catch (err) {
      console.error('Failed to fetch telemetry metrics:', err);
    } finally {
      setIsLoading(false);
      setLastRefreshed(new Date().toLocaleTimeString());
    }
  };

  useEffect(() => {
    fetchMetrics();
    let interval: NodeJS.Timeout | null = null;
    if (autoRefresh) {
      interval = setInterval(fetchMetrics, 4000);
    }
    return () => { if (interval) clearInterval(interval); };
  }, [autoRefresh]);

  const handleStatusChange = (id: string, next: WorkerStatus) => {
    setWorkers((prev) =>
      prev.map((w) => (w.id === id ? { ...w, status: next } : w))
    );
  };

  // ── Summary counts ──────────────────────────────────────────────────────────
  const healthyCount = workers.filter((w) => w.status === 'healthy').length;
  const totalActiveStreams = workers.reduce((s, w) => s + w.activeStreams, 0);
  const totalDeadStreams = workers.reduce((s, w) => s + w.deadStreams, 0);
  const totalRequests = workers.reduce((s, w) => s + w.totalRequests, 0);

  // Active students telemetry
  const activeStudents = [
    {
      id: 'student-walid-01',
      name: 'Walid (Médecin Interne)',
      station: 'Station #01 : Hajja Fatima (HTA)',
      workerNode: 'llm_worker_1',
      sessionDuration: '05:32',
      tokensGenerated: 480,
      status: 'Consultation active',
    },
    {
      id: 'student-amira-02',
      name: 'Amira (D1)',
      station: 'Station #02 : Si Brahim (Diabète T2)',
      workerNode: 'llm_worker_2',
      sessionDuration: '02:18',
      tokensGenerated: 195,
      status: 'Anamnèse en cours',
    },
    {
      id: 'student-youssef-03',
      name: 'Youssef (D2)',
      station: 'Station #03 : Lalla Aicha (Asthme)',
      workerNode: 'llm_worker_1',
      sessionDuration: '07:45',
      tokensGenerated: 620,
      status: 'Rédaction ordonnance',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ECFEFF] via-[#F8FAFC] to-[#EFF6FF] dark:from-[#060D17] dark:via-[#0B132B] dark:to-[#0F172A] text-slate-800 dark:text-slate-100 font-sans p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* ── Top Navigation Bar ───────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/80 dark:bg-[#0B132B]/85 backdrop-blur-xl p-4 sm:px-6 rounded-[28px] border border-cyan-100/70 dark:border-slate-800 shadow-[0_10px_30px_rgba(8,145,178,0.06)]">
          <div className="flex items-center gap-3.5">
            <Link
              href="/"
              className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-cyan-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-cyan-700 transition-colors flex items-center gap-1.5 text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Retour Station ECOS</span>
            </Link>

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800" />

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0F172A] flex items-center justify-center ring-1 ring-cyan-500/20">
                <Cpu className="w-4 h-4 text-cyan-400" />
              </div>
              <div>
                <h1 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight flex items-center gap-2">
                  Admin Telemetry Dashboard
                  <span className="text-[10px] font-mono uppercase bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 px-2 py-0.5 rounded-full border border-cyan-500/20">
                    Cluster M2
                  </span>
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Surveillance en temps réel — Dispatcher IA, Workers LLM, Files RabbitMQ
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono hidden md:inline">
              Mis à jour : {lastRefreshed}
            </span>
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`px-3 py-1.5 rounded-2xl text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer ${
                autoRefresh
                  ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-700 dark:text-cyan-300'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-500'
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${autoRefresh ? 'text-cyan-500 animate-pulse' : ''}`} />
              <span>{autoRefresh ? 'Live Poll (4s)' : 'Pause Poll'}</span>
            </button>
            <button
              onClick={fetchMetrics}
              title="Rafraîchir maintenant"
              className="p-2 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-cyan-400 text-slate-600 dark:text-slate-300 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-cyan-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* ── KPI Cards ────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Dispatcher */}
          <div className="p-5 rounded-[28px] bg-white/90 dark:bg-[#0B132B]/90 backdrop-blur-xl border border-cyan-100/70 dark:border-slate-800 shadow-[0_10px_30px_rgba(8,145,178,0.04)] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Dispatcher IA</span>
              <Activity className="w-4 h-4 text-cyan-500" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white capitalize">
                {metrics?.dispatcher_status || 'Online'}
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            </div>
            <p className="text-xs text-slate-500 font-mono">
              Algo: <span className="font-semibold text-cyan-700 dark:text-cyan-300">{metrics?.algorithm || 'least_connections'}</span>
            </p>
          </div>

          {/* Healthy workers */}
          <div className="p-5 rounded-[28px] bg-white/90 dark:bg-[#0B132B]/90 backdrop-blur-xl border border-cyan-100/70 dark:border-slate-800 shadow-[0_10px_30px_rgba(8,145,178,0.04)] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Workers Actifs</span>
              <Server className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">{healthyCount}</span>
              <span className="text-xs text-slate-400">/ {workers.length}</span>
            </div>
            <p className="text-xs text-slate-500">
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{healthyCount} healthy</span>
              {' · '}
              <span className="text-rose-500 font-semibold">{workers.filter(w => w.status === 'offline').length} offline</span>
            </p>
          </div>

          {/* Active streams */}
          <div className="p-5 rounded-[28px] bg-white/90 dark:bg-[#0B132B]/90 backdrop-blur-xl border border-cyan-100/70 dark:border-slate-800 shadow-[0_10px_30px_rgba(8,145,178,0.04)] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Streams SSE</span>
              <Zap className="w-4 h-4 text-amber-500" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">{totalActiveStreams}</span>
              <span className="text-xs text-slate-400">actifs</span>
            </div>
            <p className="text-xs text-slate-500">
              <span className="text-rose-500 font-semibold">{totalDeadStreams} morts</span>
              {' · '}
              {totalRequests} req totales
            </p>
          </div>

          {/* RabbitMQ */}
          <div className="p-5 rounded-[28px] bg-white/90 dark:bg-[#0B132B]/90 backdrop-blur-xl border border-cyan-100/70 dark:border-slate-800 shadow-[0_10px_30px_rgba(8,145,178,0.04)] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Failovers</span>
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                {metrics?.failovers_triggered ?? 0}
              </span>
              <span className="text-xs text-slate-400">bascules</span>
            </div>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Broker AMQP :5672 (Durable)</span>
            </p>
          </div>
        </div>

        {/* ── Worker Node Fleet Table ───────────────────────────────────────── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Flotte des Nœuds Workers LLM — Dispatcher Pool M2</span>
            </h2>
            <span className="text-xs font-mono text-cyan-700 dark:text-cyan-300 font-semibold">
              {healthyCount} / {workers.length} opérationnels
            </span>
          </div>

          <div className="overflow-hidden rounded-[28px] bg-white/95 dark:bg-[#0B132B]/90 border border-cyan-100/70 dark:border-slate-800 shadow-[0_10px_30px_rgba(8,145,178,0.04)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                {/* Table Header */}
                <thead className="bg-cyan-50/60 dark:bg-slate-900/60 border-b border-slate-200/70 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">Nœud Worker</th>
                    <th className="px-5 py-3.5 font-bold">Statut</th>
                    <th className="px-4 py-3.5 font-bold">
                      <div className="flex items-center gap-1">
                        <Waves className="w-3 h-3 text-cyan-500" />
                        Streams Actifs
                      </div>
                    </th>
                    <th className="px-4 py-3.5 font-bold">
                      <div className="flex items-center gap-1">
                        <XCircle className="w-3 h-3 text-rose-500" />
                        Streams Morts
                      </div>
                    </th>
                    <th className="px-4 py-3.5 font-bold">
                      <div className="flex items-center gap-1">
                        <BarChart3 className="w-3 h-3 text-indigo-500" />
                        Total Req.
                      </div>
                    </th>
                    <th className="px-5 py-3.5 font-bold">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-500" />
                        Latence Moy.
                      </div>
                    </th>
                    <th className="px-5 py-3.5 font-bold text-right">Changer Statut</th>
                  </tr>
                </thead>

                {/* Table Body */}
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {workers.map((worker) => {
                    const cfg = STATUS_CONFIG[worker.status];
                    return (
                      <tr
                        key={worker.id}
                        className={`transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/30 ${
                          worker.status === 'offline'
                            ? 'opacity-60'
                            : ''
                        }`}
                      >
                        {/* Worker ID */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                worker.isBackup
                                  ? 'bg-indigo-500/10 ring-1 ring-indigo-500/20'
                                  : 'bg-[#0F172A] ring-1 ring-cyan-500/20'
                              }`}
                            >
                              <Server
                                className={`w-4 h-4 ${
                                  worker.isBackup ? 'text-indigo-400' : 'text-cyan-400'
                                }`}
                              />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold font-mono text-slate-900 dark:text-white text-xs">
                                  {worker.id}
                                </span>
                                {worker.isBackup && (
                                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
                                    Backup
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono">{worker.url}</span>
                            </div>
                          </div>
                        </td>

                        {/* Status badge (read-only display) */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dot} ${worker.status === 'healthy' ? 'animate-pulse' : ''}`} />
                            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${cfg.badge}`}>
                              {cfg.label}
                            </span>
                          </div>
                        </td>

                        {/* Active streams */}
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-sm font-black font-mono ${
                                worker.activeStreams > 0
                                  ? 'text-cyan-700 dark:text-cyan-300'
                                  : 'text-slate-400'
                              }`}
                            >
                              {worker.activeStreams}
                            </span>
                            {worker.activeStreams > 0 && (
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                            )}
                          </div>
                        </td>

                        {/* Dead streams */}
                        <td className="px-4 py-4">
                          <span
                            className={`text-sm font-black font-mono ${
                              worker.deadStreams > 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {worker.deadStreams}
                          </span>
                        </td>

                        {/* Total requests */}
                        <td className="px-4 py-4">
                          <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                            {worker.totalRequests.toLocaleString()}
                          </span>
                        </td>

                        {/* Latency */}
                        <td className="px-5 py-4 min-w-[160px]">
                          <LatencyBar ms={worker.latencyMs} />
                        </td>

                        {/* Status changer dropdown */}
                        <td className="px-5 py-4 text-right">
                          <StatusDropdown
                            workerId={worker.id}
                            current={worker.status}
                            onChange={handleStatusChange}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>

                {/* Table Footer — totals */}
                <tfoot className="bg-slate-50/60 dark:bg-slate-900/40 border-t border-slate-200/70 dark:border-slate-800 text-[10px] font-bold uppercase text-slate-500">
                  <tr>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-400">
                      {workers.length} nœuds · {healthyCount} actifs
                    </td>
                    <td className="px-5 py-3" />
                    <td className="px-4 py-3 font-mono text-cyan-700 dark:text-cyan-300">
                      Σ {totalActiveStreams}
                    </td>
                    <td className="px-4 py-3 font-mono text-rose-600 dark:text-rose-400">
                      Σ {totalDeadStreams}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">
                      Σ {totalRequests.toLocaleString()}
                    </td>
                    <td className="px-5 py-3" />
                    <td className="px-5 py-3" />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>

        {/* ── Active Students Telemetry Table ──────────────────────────────── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Surveillance des Étudiants en Consultation ECOS</span>
            </h2>
            <span className="text-xs text-slate-500">{activeStudents.length} étudiants connectés</span>
          </div>

          <div className="overflow-hidden rounded-[28px] bg-white/95 dark:bg-[#0B132B]/90 border border-cyan-100/70 dark:border-slate-800 shadow-[0_10px_30px_rgba(8,145,178,0.04)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-cyan-50/50 dark:bg-slate-900/60 border-b border-slate-200/70 dark:border-slate-800 text-slate-600 dark:text-slate-400 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">Étudiant</th>
                    <th className="px-5 py-3.5 font-bold">Station Clinique</th>
                    <th className="px-5 py-3.5 font-bold">Nœud Worker</th>
                    <th className="px-5 py-3.5 font-bold">Durée Session</th>
                    <th className="px-5 py-3.5 font-bold">Tokens SSE</th>
                    <th className="px-5 py-3.5 font-bold text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {activeStudents.map((st) => (
                    <tr key={st.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-4 font-semibold text-slate-900 dark:text-white">
                        <div>{st.name}</div>
                        <code className="text-[10px] text-slate-400 font-mono">{st.id}</code>
                      </td>
                      <td className="px-5 py-4 text-slate-700 dark:text-slate-300">{st.station}</td>
                      <td className="px-5 py-4 font-mono font-medium text-cyan-700 dark:text-cyan-300">{st.workerNode}</td>
                      <td className="px-5 py-4 font-mono text-slate-600 dark:text-slate-300">{st.sessionDuration}</td>
                      <td className="px-5 py-4 font-mono text-slate-600 dark:text-slate-300">{st.tokensGenerated}</td>
                      <td className="px-5 py-4 text-right">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20 font-bold text-[10px]">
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
