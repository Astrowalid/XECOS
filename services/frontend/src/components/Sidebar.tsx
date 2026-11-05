'use client';

import React from 'react';
import { 
  Plus, 
  User, 
  Stethoscope, 
  ShieldCheck, 
  X, 
  ChevronRight,
  UserPlus,
  Trash2,
  MessageSquare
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
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
        />
      )}

      {/* Claude-Style Sidebar */}
      <aside
        className={`fixed lg:static top-0 left-0 h-full w-72 md:w-80 bg-slate-900 border-r border-slate-800 z-50 flex flex-col justify-between transition-all duration-300 ease-in-out shrink-0 select-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:-ml-72 md:lg:-ml-80'
        }`}
      >
        {/* Top Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Stethoscope className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-1.5">
                Virtual ECOS
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                  v0.1-m1
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">Simulateur Clinique Maroc</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 lg:hidden transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Buttons: New Consultation + Add Custom Case */}
        <div className="p-3 border-b border-slate-800/80 space-y-2">
          {/* Main New Consultation Button */}
          <button
            onClick={onNewConsultation}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-950/40 transition-all group"
          >
            <Plus className="w-4 h-4 transition-transform group-hover:rotate-90 duration-200 stroke-[2.5]" />
            <span>Nouvelle Consultation ECOS</span>
          </button>

          {/* Quick Button: Create Custom Patient */}
          <button
            onClick={onOpenCreateModal}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700/80 text-emerald-400 hover:text-emerald-300 border border-slate-700/60 font-medium text-xs transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Ajouter un Patient Personnalisé</span>
          </button>
        </div>

        {/* Dynamic Consultations List (The user requested new buttons in the side) */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <MessageSquare className="w-3 h-3 text-emerald-400" />
                Vos Consultations Actives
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
                    className={`group relative rounded-xl text-xs transition-all flex items-center justify-between border ${
                      isSelected
                        ? 'bg-slate-800 border-slate-700 text-white shadow-md'
                        : 'text-slate-300 hover:bg-slate-800/50 hover:text-white border-transparent'
                    }`}
                  >
                    <button
                      onClick={() => onSelectSession(sess.id)}
                      className="flex-1 text-left p-2.5 flex items-start gap-2.5 min-w-0"
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-emerald-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-400 group-hover:text-slate-200'
                        }`}
                      >
                        <User className="w-3.5 h-3.5" />
                      </div>
                      <div className="truncate flex-1">
                        <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                          <span className="truncate">{sess.patientName}</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({sess.patientAge} ans)
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5 font-normal">
                          {sess.chiefComplaint}
                        </p>
                      </div>
                    </button>

                    {/* Delete or Select Indicator */}
                    <div className="pr-2 flex items-center gap-1">
                      {isSelected ? (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse mr-1" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}

                      {sessions.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSession(sess.id);
                          }}
                          title="Supprimer cette consultation"
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 hover:bg-slate-700/60 rounded transition-all"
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
          <div className="pt-2 border-t border-slate-800/80">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2 flex items-center gap-1.5">
              <ShieldCheck className="w-3 h-3 text-indigo-400" />
              Dialecte Actif
            </div>

            <div className="grid grid-cols-2 gap-1.5 px-1">
              {(['darija', 'tashlhit', 'french', 'english'] as Dialect[]).map((d) => (
                <button
                  key={d}
                  onClick={() => onSelectDialect(d)}
                  className={`text-[11px] py-1.5 px-2 rounded-lg font-medium capitalize text-center border transition-all ${
                    currentDialect === d
                      ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200 font-bold'
                      : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer: User Status */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-bold text-[10px]">
              D1
            </div>
            <div>
              <p className="text-slate-200 font-medium text-[11px]">Étudiant Médecin</p>
              <p className="text-[10px] text-slate-500">Poste Sim-ECOS #01</p>
            </div>
          </div>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            ONLINE
          </span>
        </div>
      </aside>
    </>
  );
};
