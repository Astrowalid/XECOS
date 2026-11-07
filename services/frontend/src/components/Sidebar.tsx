'use client';

import React from 'react';
import { 
  Plus, 
  User, 
  Stethoscope, 
  X, 
  ChevronRight,
  UserPlus,
  Trash2,
  MessageSquare,
  Languages
} from 'lucide-react';
import { Dialect } from '@/types/clinical';

export interface SidebarSessionItem {
  id: string;
  title: string;
  patientName: string;
  patientAge: number;
  dialect: Dialect;
  chiefComplaint: string;
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: SidebarSessionItem[];
  currentSessionId: string;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onNewConsultation: () => void;
  onOpenCreateModal: () => void;
  currentDialect: Dialect;
  onSelectDialect: (dialect: Dialect) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  sessions,
  currentSessionId,
  onSelectSession,
  onDeleteSession,
  onNewConsultation,
  onOpenCreateModal,
  currentDialect,
  onSelectDialect,
}) => {
  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 lg:hidden transition-opacity"
        />
      )}

      {/* Comfy Clinical Sidebar */}
      <aside
        className={`fixed lg:static top-0 left-0 h-full w-72 md:w-80 bg-white/90 dark:bg-[#0B0F19]/95 backdrop-blur-xl border-r border-white/80 dark:border-slate-800/80 z-50 flex flex-col justify-between transition-all duration-300 ease-in-out shrink-0 select-none shadow-[10px_0_30px_rgba(0,0,0,0.02)] ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:-ml-72 md:lg:-ml-80'
        }`}
      >
        {/* Top Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {/* Deep Obsidian Logo Badge */}
            <div className="w-8 h-8 rounded-xl bg-[#0F172A] text-white flex items-center justify-center font-bold text-xs shadow-sm">
              <Stethoscope className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
                Virtual ECOS
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  v0.1-m1
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Simulateur Clinique Maroc</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Buttons: New Consultation + Add Custom Case */}
        <div className="p-3 border-b border-slate-100 dark:border-slate-800/80 space-y-2">
          {/* Main New Consultation Button (Deep Obsidian #0F172A) */}
          <button
            onClick={onNewConsultation}
            className="w-full flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold text-xs shadow-md shadow-slate-900/10 active:scale-[0.98] transition-all group"
          >
            <Plus className="w-4 h-4 transition-transform group-hover:rotate-90 duration-200 stroke-[2.5] text-emerald-400" />
            <span>Nouvelle Station ECOS</span>
          </button>

          {/* Quick Button: Create Custom Patient */}
          <button
            onClick={onOpenCreateModal}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-slate-50 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 font-semibold text-xs transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 text-indigo-500" />
            <span>+ Ajouter un Patient Personnalisé</span>
          </button>
        </div>

        {/* Dynamic Consultations List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-2 mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <MessageSquare className="w-3 h-3 text-indigo-500" />
                Stations Actives
              </span>
              <span className="font-mono text-slate-500 text-[10px]">
                {sessions.length}
              </span>
            </div>

            {/* List of Consultations as Sidebar Buttons */}
            <div className="space-y-1.5">
              {sessions.map((sess) => {
                const isSelected = currentSessionId === sess.id;
                return (
                  <div
                    key={sess.id}
                    className={`group relative rounded-2xl text-xs transition-all flex items-center justify-between border ${
                      isSelected
                        ? 'bg-slate-100 dark:bg-slate-800/90 border-slate-300/80 dark:border-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 border-transparent'
                    }`}
                  >
                    <button
                      onClick={() => onSelectSession(sess.id)}
                      className="flex-1 text-left p-2.5 flex items-start gap-2.5 min-w-0"
                    >
                      <div
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold ${
                          isSelected
                            ? 'bg-[#0F172A] text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <User className="w-3.5 h-3.5" />
                      </div>
                      <div className="truncate flex-1">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <span className="truncate">{sess.patientName}</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({sess.patientAge} ans)
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 font-normal">
                          {sess.chiefComplaint}
                        </p>
                      </div>
                    </button>

                    {/* Delete or Select Indicator */}
                    <div className="pr-2 flex items-center gap-1">
                      {isSelected ? (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse mr-1" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}

                      {sessions.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSession(sess.id);
                          }}
                          title="Supprimer cette consultation"
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-all"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dialect Selector */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2 flex items-center gap-1.5">
              <Languages className="w-3 h-3 text-indigo-500" />
              Dialecte Actif
            </div>

            <div className="grid grid-cols-2 gap-1.5 px-1">
              {(['darija', 'tashlhit', 'french', 'english'] as Dialect[]).map((d) => (
                <button
                  key={d}
                  onClick={() => onSelectDialect(d)}
                  className={`text-[11px] py-1.5 px-2 rounded-xl font-medium capitalize text-center border transition-all ${
                    currentDialect === d
                      ? 'bg-[#0F172A] text-white border-slate-700 font-bold shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer: User Status */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-[#0F172A] text-white flex items-center justify-center font-bold text-[10px]">
              D1
            </div>
            <div>
              <p className="text-slate-800 dark:text-slate-200 font-semibold text-[11px]">Étudiant Médecin</p>
              <p className="text-[10px] text-slate-400">Station ECOS #01</p>
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-bold">
            PRÊT
          </span>
        </div>
      </aside>
    </>
  );
};
