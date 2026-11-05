'use client';

import React from 'react';
import { 
  PanelLeft, 
  Clock, 
  FileText, 
  Zap, 
  Server 
} from 'lucide-react';

interface HeaderProps {
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
  showVitalsPanel: boolean;
  onToggleVitalsPanel: () => void;
  patientName: string;
  useLiveBackend: boolean;
  onToggleBackendMode: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleSidebar,
  isSidebarOpen,
  showVitalsPanel,
  onToggleVitalsPanel,
  patientName,
  useLiveBackend,
  onToggleBackendMode,
}) => {
  return (
    <header className="h-14 bg-slate-950/90 border-b border-slate-800 px-4 flex items-center justify-between shrink-0 select-none z-30 backdrop-blur-md">
      {/* Left: Sidebar Toggle + Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? "Fermer le menu latéral" : "Ouvrir le menu latéral"}
          title={isSidebarOpen ? "Fermer le menu" : "Ouvrir le menu"}
          className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors flex items-center justify-center border border-slate-800/80"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <h1 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <span>Virtual ECOS</span>
            <span className="text-slate-600 hidden sm:inline">/</span>
            <span className="text-slate-300 font-medium hidden sm:inline">{patientName}</span>
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hidden md:inline">
            Station Anamnèse
          </span>
        </div>
      </div>

      {/* Right: Timer + Dossier Button + Mode Toggle */}
      <div className="flex items-center gap-2 sm:gap-3 text-xs">
        {/* ECOS Timer */}
        <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span className="font-mono text-amber-400 font-semibold text-xs">11:42</span>
        </div>

        {/* Toggle Patient Vitals Card / Dossier */}
        <button
          onClick={onToggleVitalsPanel}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
            showVitalsPanel
              ? 'bg-slate-800 border-slate-700 text-white'
              : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Dossier Clinique</span>
        </button>

        {/* Mock vs Live Gateway Switcher */}
        <button
          onClick={onToggleBackendMode}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
            useLiveBackend
              ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
              : 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
          }`}
        >
          {useLiveBackend ? (
            <>
              <Server className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Live Gateway</span>
            </>
          ) : (
            <>
              <Zap className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Mock SSE (Day 1)</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
