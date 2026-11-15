'use client';

import React from 'react';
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
  Bell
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
    <header className="h-14 px-4 md:px-6 flex items-center justify-between shrink-0 select-none z-30 transition-colors duration-200 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F19]">
      
      {/* 1. Left Section: Obsidian Logo Badge + Dynamic Breadcrumb with View Location */}
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            aria-label="Toggle menu"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors md:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        {/* Swiss Clean Logo Badge */}
        <div className="flex items-center gap-2 bg-slate-900 dark:bg-slate-800 text-white px-2.5 py-1 rounded-lg border border-slate-700/60 shadow-xs">
          <div className="w-4 h-4 rounded bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
            <Stethoscope className="w-3 h-3 text-emerald-400" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold tracking-tight text-white">Virtual ECOS</span>
            <span className="text-[9px] font-mono uppercase bg-slate-700/80 text-emerald-300 px-1 py-0.2 rounded border border-slate-600">
              v0.2
            </span>
          </div>
        </div>

        {/* Dynamic Location Breadcrumb: Clearly displays current location (Briefing vs Dans la Salle) */}
        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Station #01 : {patientName}
          </span>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          
          {/* Active view indicator badge */}
          <span
            className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 transition-all ${
              currentView === 'door'
                ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
            }`}
          >
            {currentView === 'door' ? (
              <>
                <DoorOpen className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                <span>Briefing</span>
              </>
            ) : (
              <>
                <Activity className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Dans la Salle</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* 2. Center: Plain text label showing current location (not clickable) */}
      <div className="hidden md:flex items-center gap-1.5 text-xs font-semibold tracking-tight uppercase text-slate-500 dark:text-slate-400">
        {currentView === 'door' ? (
          <>
            <DoorOpen className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-slate-700 dark:text-slate-300">Pas de Porte</span>
          </>
        ) : (
          <>
            <Activity className="w-3.5 h-3.5 text-emerald-500" />
            <span className="text-slate-700 dark:text-slate-300">Dans la Salle</span>
          </>
        )}
      </div>

      {/* 3. Right Section: Station Timer + Gateway Switcher + Theme Toggle */}
      <div className="flex items-center gap-2">
        {/* ECOS Station Timer (Clickable to view details or if time is up) */}
        <button
          onClick={onTimerClick}
          title={isTimeUp ? "Temps écoulé ! Cliquez pour voir le récapitulatif" : "Chronomètre Station ECOS"}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border transition-all active:scale-[0.98] ${
            isTimeUp
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 animate-pulse'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          {isTimeUp ? (
            <Bell className="w-3.5 h-3.5 text-rose-500 animate-bounce" />
          ) : (
            <Clock className={`w-3.5 h-3.5 ${isTimerRunning ? 'text-amber-500' : 'text-slate-400'}`} />
          )}
          
          <span className={`font-mono font-bold tracking-tight ${isTimeUp ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
            {formatTime(timerSeconds)}
          </span>

          <span className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">
            {isTimeUp ? 'Fin' : isTimerRunning ? 'Épreuve' : 'Pause'}
          </span>
        </button>

        {/* Backend Gateway Switcher (Mock SSE vs Live) */}
        <button
          onClick={onToggleBackendMode}
          title={useLiveBackend ? "Connecté à FastAPI Gateway" : "Mode Mock SSE local"}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all active:scale-[0.98] ${
            useLiveBackend
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/60 dark:hover:bg-emerald-950/50'
              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200/60'
          }`}
        >
          {useLiveBackend ? (
            <>
              <Server className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden lg:inline text-xs">Live Gateway</span>
            </>
          ) : (
            <>
              <Zap className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden lg:inline text-xs">Mock SSE</span>
            </>
          )}
        </button>

        {/* Persistent Theme Toggle Button (Swiss Minimalist Pill) */}
        <button
          onClick={toggleTheme}
          aria-label={theme === 'light' ? 'Activer le mode sombre' : 'Activer le mode clair'}
          title={theme === 'light' ? 'Mode Nuit' : 'Mode Clair'}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 transition-all active:scale-[0.98]"
        >
          <div className="relative w-3.5 h-3.5 flex items-center justify-center">
            {theme === 'light' ? (
              <Sun className="w-3.5 h-3.5 text-amber-500" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-slate-300" />
            )}
          </div>
          <span className="text-xs font-medium hidden sm:inline">
            {theme === 'light' ? 'Clair' : 'Nuit'}
          </span>
        </button>
      </div>

    </header>
  );
};
