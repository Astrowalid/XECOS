'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Sun, 
  Moon, 
  Clock, 
  Server, 
  Zap, 
  Stethoscope, 
  DoorOpen, 
  Activity, 
  Menu, 
  ChevronRight, 
  Bell,
  Cpu
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { StationView } from '@/types/clinical';

interface HeaderProps {
  currentView: StationView;
  onChangeView: (view: StationView) => void;
  patientName: string;
  timerSeconds: number;
  isTimerRunning: boolean;
  useLiveBackend: boolean;
  onToggleBackendMode: () => void;
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  onTimerClick?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onChangeView: _onChangeView,
  patientName,
  timerSeconds,
  isTimerRunning,
  useLiveBackend,
  onToggleBackendMode,
  onToggleSidebar,
  onTimerClick,
}) => {
  const { theme, toggleTheme } = useTheme();

  // Format seconds into MM:SS
  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const isTimeUp = timerSeconds === 0;

  return (
    <header className="h-16 px-4 md:px-6 flex items-center justify-between shrink-0 select-none z-30 transition-colors duration-300 border-b border-cyan-100/60 dark:border-slate-800/90 bg-white/80 dark:bg-[#0B132B]/85 backdrop-blur-xl">
      
      {/* 1. Left Section: Obsidian Logo Badge + Dynamic Breadcrumb with View Location */}
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            aria-label="Toggle menu"
            className="p-2 rounded-2xl text-slate-500 hover:text-cyan-700 dark:text-slate-400 dark:hover:text-cyan-300 hover:bg-cyan-50/80 dark:hover:bg-slate-800/80 transition-colors md:hidden cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        {/* Deep Obsidian Charcoal Logo Badge (#0F172A) with Medical Cyan Accent */}
        <div className="flex items-center gap-2.5 bg-[#0F172A] text-white px-3.5 py-1.5 rounded-2xl shadow-sm border border-slate-700/60 ring-1 ring-cyan-500/20">
          <div className="w-6 h-6 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold">
            <Stethoscope className="w-3.5 h-3.5" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold tracking-tight text-white">Virtual ECOS</span>
            <span className="text-[9px] font-mono uppercase bg-cyan-400/20 text-cyan-300 px-1.5 py-0.5 rounded-full border border-cyan-400/30 font-semibold">
              v0.1
            </span>
          </div>
        </div>

        {/* Dynamic Location Breadcrumb */}
        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Station #01 : {patientName}
          </span>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          
          {/* Active view indicator badge */}
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 transition-all ${
              currentView === 'door'
                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                : 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30'
            }`}
          >
            {currentView === 'door' ? (
              <>
                <DoorOpen className="w-3.5 h-3.5 text-amber-500" />
                <span>Briefing</span>
              </>
            ) : (
              <>
                <Activity className="w-3.5 h-3.5 text-cyan-500" />
                <span>Dans la Salle</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* 2. Center: Location badge */}
      <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800">
        {currentView === 'door' ? (
          <>
            <DoorOpen className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Affichage au Pas de Porte</span>
          </>
        ) : (
          <>
            <Activity className="w-4 h-4 text-cyan-500" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Simulation en Direct</span>
          </>
        )}
      </div>

      {/* 3. Right Section: Station Timer + Gateway Switcher + Theme Toggle */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* ECOS Station Timer */}
        <button
          onClick={onTimerClick}
          title={isTimeUp ? "Temps écoulé ! Cliquez pour voir le récapitulatif" : "Chronomètre Station ECOS"}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl shadow-sm text-xs border transition-all cursor-pointer ${
            isTimeUp
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 animate-pulse'
              : 'bg-white dark:bg-slate-900/90 border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 hover:border-cyan-400/50'
          }`}
        >
          {isTimeUp ? (
            <Bell className="w-3.5 h-3.5 text-rose-500 animate-bounce" />
          ) : (
            <Clock className={`w-3.5 h-3.5 ${isTimerRunning ? 'text-cyan-600 dark:text-cyan-400 animate-pulse' : 'text-slate-400'}`} />
          )}
          
          <span className={`font-mono font-bold tracking-tight ${isTimeUp ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-cyan-300'}`}>
            {formatTime(timerSeconds)}
          </span>

          <span className="text-[10px] uppercase font-semibold hidden sm:inline px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
            {isTimeUp ? 'Fin' : isTimerRunning ? 'Épreuve' : 'Pause'}
          </span>
        </button>

        {/* Backend Gateway Switcher */}
        <button
          onClick={onToggleBackendMode}
          title={useLiveBackend ? "Connecté à FastAPI Gateway" : "Mode Mock SSE local (Jour 1)"}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-semibold border transition-all cursor-pointer ${
            useLiveBackend
              ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20'
              : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20'
          }`}
        >
          {useLiveBackend ? (
            <>
              <Server className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Live Gateway</span>
            </>
          ) : (
            <>
              <Zap className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Mock SSE</span>
            </>
          )}
        </button>

        {/* Link to Admin Telemetry Dashboard (M2 Dev 1 Task 1.4) */}
        <Link
          href="/admin"
          title="Ouvrir le tableau de bord télémétrie admin"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-semibold border border-cyan-200/80 dark:border-slate-800 bg-cyan-50/70 dark:bg-slate-900/90 text-cyan-800 dark:text-cyan-300 hover:bg-cyan-100/70 dark:hover:bg-slate-800 transition-all cursor-pointer"
        >
          <Cpu className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
          <span className="hidden md:inline">Admin / Metrics</span>
        </Link>

        {/* Persistent Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          aria-label={theme === 'light' ? 'Activer le mode Midnight Slate' : 'Activer le mode Comfy Light'}
          title={theme === 'light' ? 'Passer en Midnight Slate' : 'Passer en Comfy Light'}
          className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 hover:border-cyan-400/50 shadow-sm transition-all group cursor-pointer"
        >
          <div className="relative w-4 h-4 flex items-center justify-center">
            {theme === 'light' ? (
              <Sun className="w-4 h-4 text-amber-500 transition-transform group-hover:rotate-45" />
            ) : (
              <Moon className="w-4 h-4 text-cyan-400 transition-transform group-hover:-rotate-12" />
            )}
          </div>
          <span className="text-xs font-semibold hidden sm:inline">
            {theme === 'light' ? 'Clair' : 'Nuit'}
          </span>
        </button>
      </div>

    </header>
  );
};
