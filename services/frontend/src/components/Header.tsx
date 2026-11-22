'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Sun, 
  Moon, 
  Clock, 
  Stethoscope, 
  DoorOpen, 
  Activity, 
  ChevronRight, 
  Bell,
  Languages,
  LayoutGrid,
  ShieldCheck
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { StationView, Dialect } from '@/types/clinical';

interface HeaderProps {
  currentView: StationView;
  onChangeView?: (view: StationView) => void;
  scenarioTitle?: string;
  patientName: string;
  dialect: Dialect;
  onUpdateDialect: (dialect: Dialect) => void;
  timerSeconds: number;
  isTimerRunning: boolean;
  onTimerClick?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  scenarioTitle = "Station 01 — Céphalées et vertiges",
  patientName,
  dialect,
  onUpdateDialect,
  timerSeconds,
  isTimerRunning,
  onTimerClick,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { user, isAdmin } = useAuth();

  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const isTimeUp = timerSeconds === 0;

  return (
    <header className="h-16 px-4 md:px-6 flex items-center justify-between shrink-0 select-none z-30 transition-colors border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
      
      {/* 1. Left Section: Logo + Stations Hub shortcut + Scenario Breadcrumb */}
      <div className="flex items-center gap-3">
        {/* Hub Link */}
        <Link
          href="/scenarios"
          title="Retour au catalogue des stations"
          className="flex items-center gap-2 py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
          <span className="hidden sm:inline">Stations ECOS</span>
        </Link>

        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-bold text-slate-800 dark:text-slate-200 max-w-[200px] lg:max-w-[280px] truncate">
            {scenarioTitle}
          </span>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <span className="text-slate-600 dark:text-slate-400 font-medium">
            {patientName}
          </span>
        </div>
      </div>

      {/* 2. Center: Dialect Switcher Pill */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <Languages className="w-3.5 h-3.5 ml-1.5 text-emerald-600 dark:text-emerald-400" />
        <button
          onClick={() => onUpdateDialect('darija')}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
            dialect === 'darija'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Darija (الدارجة)
        </button>
        <button
          onClick={() => onUpdateDialect('french')}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
            dialect === 'french'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Français
        </button>
        <button
          onClick={() => onUpdateDialect('tashlhit')}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
            dialect === 'tashlhit'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Tashlhit
        </button>
      </div>

      {/* 3. Right Section: Timer + Theme Toggle + Admin Badge (if Admin) */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* ECOS 8-minute countdown timer */}
        <button
          onClick={onTimerClick}
          title={isTimeUp ? "Temps écoulé !" : "Chronomètre Station ECOS (8 min)"}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl shadow-xs text-xs border transition-all ${
            isTimeUp
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 animate-pulse'
              : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-cyan-400'
          }`}
        >
          {isTimeUp ? (
            <Bell className="w-3.5 h-3.5 text-rose-500 animate-bounce" />
          ) : (
            <Clock className={`w-3.5 h-3.5 ${isTimerRunning ? 'text-cyan-600 dark:text-cyan-400 animate-pulse' : 'text-slate-400'}`} />
          )}
          
          <span className={`font-mono font-bold tracking-tight text-xs ${isTimeUp ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-cyan-300'}`}>
            {formatTime(timerSeconds)}
          </span>

          <span className="text-[10px] uppercase font-semibold hidden sm:inline px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800">
            {isTimeUp ? 'Temps Révolu' : isTimerRunning ? 'En cours' : 'Prêt'}
          </span>
        </button>

        {/* Admin Link if privileged */}
        {isAdmin && (
          <Link
            href="/admin"
            title="Console Admin / Télémétrie"
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
            <span>Admin</span>
          </Link>
        )}

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          title={theme === 'light' ? 'Mode Sombre' : 'Mode Clair'}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          {theme === 'light' ? (
            <Sun className="w-4 h-4 text-amber-500" />
          ) : (
            <Moon className="w-4 h-4 text-cyan-400" />
          )}
        </button>
      </div>

    </header>
  );
};
