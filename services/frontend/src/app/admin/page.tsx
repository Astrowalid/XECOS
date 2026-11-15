'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Server, 
  Activity, 
  ShieldCheck, 
  Zap, 
  Cpu, 
  RefreshCw, 
  ArrowLeft, 
  Users, 
  Database, 
  AlertTriangle,
  Radio,
  CheckCircle2,
  Clock,
  Layers,
  BarChart3
} from 'lucide-react';
import { DispatcherMetrics, WorkerNodeMetrics } from '@/types/clinical';

export default function AdminTelemetryDashboard() {
  const [metrics, setMetrics] = useState<DispatcherMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<string>('');

  const fetchMetrics = async () => {
    try {
      // Query Dispatcher metrics endpoint (either live dispatcher or mock API)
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
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  // Mock Active Students Telemetry Table for ECOS Stations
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
        
        {/* Top Navigation Bar */}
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
              <div className="w-9 h-9 rounded-xl bg-[#0F172A] text-white flex items-center justify-center font-bold ring-1 ring-cyan-500/20">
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
                  Surveillance en temps réel du Dispatcher IA, des workers LLM et des files RabbitMQ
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

        {/* Overview KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Dispatcher Status */}
          <div className="p-5 rounded-[28px] bg-white/90 dark:bg-[#0B132B]/90 backdrop-blur-xl border border-cyan-100/70 dark:border-slate-800 shadow-[0_10px_30px_rgba(8,145,178,0.04)] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Dispatcher IA</span>
              <Activity className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white capitalize">
                {metrics?.dispatcher_status || 'Online'}
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            </div>
            <p className="text-xs text-slate-500 font-mono">
              Algorithme : <span className="font-semibold text-cyan-700 dark:text-cyan-300">{metrics?.algorithm || 'least_connections'}</span>
            </p>
          </div>

          {/* Active Connections Total */}
          <div className="p-5 rounded-[28px] bg-white/90 dark:bg-[#0B132B]/90 backdrop-blur-xl border border-cyan-100/70 dark:border-slate-800 shadow-[0_10px_30px_rgba(8,145,178,0.04)] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Streams SSE Actifs</span>
              <Zap className="w-4 h-4 text-amber-500" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                {metrics?.active_connections_total ?? 4}
              </span>
              <span className="text-xs text-slate-400">connexions</span>
            </div>
            <p className="text-xs text-slate-500">Flux SSE Darija & Français en temps réel</p>
          </div>

          {/* RabbitMQ Queue Metric */}
          <div className="p-5 rounded-[28px] bg-white/90 dark:bg-[#0B132B]/90 backdrop-blur-xl border border-cyan-100/70 dark:border-slate-800 shadow-[0_10px_30px_rgba(8,145,178,0.04)] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>File RabbitMQ</span>
              <Database className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                ordonnance_jobs
              </span>
            </div>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Broker AMQP : 5672 (Durable)</span>
            </p>
          </div>

          {/* Failovers Count */}
          <div className="p-5 rounded-[28px] bg-white/90 dark:bg-[#0B132B]/90 backdrop-blur-xl border border-cyan-100/70 dark:border-slate-800 shadow-[0_10px_30px_rgba(8,145,178,0.04)] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Bascules d&apos;Urgence</span>
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                {metrics?.failovers_triggered ?? 0}
              </span>
              <span className="text-xs text-slate-400">failovers</span>
            </div>
            <p className="text-xs text-slate-500">Worker de secours en réserve opérationnelle</p>
          </div>

        </div>

        {/* Worker Fleet Nodes Cards */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Flotte des Nœuds Workers LLM (M2 Dispatcher Pool)</span>
            </h2>
            <span className="text-xs text-cyan-700 dark:text-cyan-300 font-semibold font-mono">
              3 Workers Détectés
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(metrics?.workers || []).map((worker: WorkerNodeMetrics) => {
              const isHealthy = worker.status === 'healthy';
              const isStandby = worker.status === 'standby';

              return (
                <div
                  key={worker.id}
                  className="p-5 rounded-[28px] bg-white/95 dark:bg-[#0B132B]/90 backdrop-blur-xl border border-cyan-100/70 dark:border-slate-800 shadow-[0_10px_30px_rgba(8,145,178,0.04)] flex flex-col justify-between space-y-4 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        <h3 className="font-bold text-slate-900 dark:text-white text-sm font-mono">
                          {worker.id}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">{worker.url}</p>
                    </div>

                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                        isHealthy
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                          : isStandby
                          ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20'
                          : 'bg-rose-500/10 text-rose-700 border-rose-500/20'
                      }`}
                    >
                      {worker.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Fournisseur / Modèle</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                        {worker.provider}
                      </span>
                      <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-mono truncate block">
                        {worker.model}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Latence Moyenne</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white text-base">
                        {worker.latency_ms > 0 ? `${worker.latency_ms} ms` : 'Standby'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                    <span>Flux SSE actifs : <strong className="text-slate-800 dark:text-slate-200">{worker.active_streams}</strong></span>
                    <span>Requêtes : <strong className="text-slate-800 dark:text-slate-200 font-mono">{worker.total_requests_served}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Students Telemetry Table */}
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
                    <th className="px-5 py-3.5 font-bold">Nœud Worker Alloué</th>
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
                      <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                        {st.station}
                      </td>
                      <td className="px-5 py-4 font-mono font-medium text-cyan-700 dark:text-cyan-300">
                        {st.workerNode}
                      </td>
                      <td className="px-5 py-4 font-mono text-slate-600 dark:text-slate-300">
                        {st.sessionDuration}
                      </td>
                      <td className="px-5 py-4 font-mono text-slate-600 dark:text-slate-300">
                        {st.tokensGenerated}
                      </td>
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
