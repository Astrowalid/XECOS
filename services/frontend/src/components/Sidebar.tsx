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

      {/* Swiss Clean Sidebar */}
      <aside
        className={`fixed lg:static top-0 left-0 h-full w-72 md:w-80 bg-white dark:bg-[#0B0F19] border-r border-slate-200 dark:border-slate-800 z-50 flex flex-col justify-between transition-all duration-200 ease-in-out shrink-0 select-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:-ml-72 md:lg:-ml-80'
        }`}
      >
        {/* Top Header */}
        <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Swiss Clean Logo Badge */}
            <div className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center font-bold text-xs border border-slate-700/60 shadow-xs">
              <Stethoscope className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
                Virtual ECOS
                <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 border border-slate-200 dark:border-slate-700">
                  v0.2
                </span>
              </h2>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">Simulateur Clinique ECOS</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Buttons: New Consultation + Add Custom Case */}
        <div className="p-3 border-b border-slate-100 dark:border-slate-800 space-y-1.5">
          {/* Main New Consultation Button (Swiss Minimalist tactile button) */}
          <button
            onClick={onNewConsultation}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 font-medium text-xs border border-slate-800 dark:border-slate-200 active:scale-[0.98] transition-all group"
          >
            <Plus className="w-3.5 h-3.5 transition-transform group-hover:rotate-90 duration-200 stroke-[2.5] text-emerald-400 dark:text-emerald-600" />
            <span>Nouvelle Station ECOS</span>
          </button>

          {/* Quick Button: Create Custom Patient */}
          <button
            onClick={onOpenCreateModal}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 font-medium text-xs transition-colors active:scale-[0.98]"
          >
            <UserPlus className="w-3.5 h-3.5 text-slate-500" />
            <span>+ Ajouter un Patient</span>
          </button>
        </div>

        {/* Dynamic Consultations List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-2 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <MessageSquare className="w-3 h-3 text-slate-400" />
                Stations Actives
              </span>
              <span className="font-mono text-slate-500 text-[10px]">
                {sessions.length}
              </span>
            </div>

            {/* List of Consultations as Sidebar Buttons */}
            <div className="space-y-1">
              {sessions.map((sess) => {
                const isSelected = currentSessionId === sess.id;
                return (
                  <div
                    key={sess.id}
                    className={`group relative rounded-lg text-xs transition-all flex items-center justify-between border ${
                      isSelected
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 border-transparent'
                    }`}
                  >
                    <button
                      onClick={() => onSelectSession(sess.id)}
                      className="flex-1 text-left p-2 flex items-start gap-2 min-w-0"
                    >
                      <div
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold ${
                          isSelected
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <User className="w-3 h-3" />
                      </div>
                      <div className="truncate flex-1">
                        <div className="font-medium text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <span className="truncate">{sess.patientName}</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({sess.patientAge} ans)
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate font-normal">
                          {sess.chiefComplaint}
                        </p>
                      </div>
                    </button>

                    {/* Delete or Select Indicator */}
                    <div className="pr-2 flex items-center gap-1">
                      {isSelected ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1" />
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
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-all"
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
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1.5 flex items-center gap-1.5">
              <Languages className="w-3 h-3 text-slate-400" />
              Dialecte Actif
            </div>

            <div className="grid grid-cols-2 gap-1 px-1">
              {(['darija', 'tashlhit', 'french', 'english'] as Dialect[]).map((d) => (
                <button
                  key={d}
                  onClick={() => onSelectDialect(d)}
                  className={`text-[11px] py-1 px-2 rounded-md font-medium capitalize text-center border transition-all active:scale-[0.98] ${
                    currentDialect === d
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-800 dark:border-slate-200 font-semibold'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer: User Status */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center font-bold text-[10px]">
              D1
            </div>
            <div>
              <p className="text-slate-800 dark:text-slate-200 font-medium text-[11px]">Étudiant Médecin</p>
              <p className="text-[10px] text-slate-400">Station ECOS #01</p>
            </div>
          </div>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 font-semibold">
            PRÊT
          </span>
        </div>
      </aside>
    </>
  );
};
