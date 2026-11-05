'use client';

import React from 'react';
import { 
  Plus, 
  User, 
  Stethoscope, 
  ShieldCheck, 
  X, 
  ChevronRight 
} from 'lucide-react';
import { Dialect } from '@/types/clinical';

export interface CaseItem {
  id: string;
  name: string;
  age: number;
  specialty: string;
  complaint: string;
  dialect: Dialect;
  active?: boolean;
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCaseId: string;
  onSelectCase: (caseId: string) => void;
  onNewConsultation: () => void;
  currentDialect: Dialect;
  onSelectDialect: (dialect: Dialect) => void;
}

export const patientsList: CaseItem[] = [
  {
    id: 'hajja-fatima',
    name: 'Hajja Fatima',
    age: 58,
    specialty: 'Cardiologie & HTA',
    complaint: 'Sda3 f rasi w dwekh (Céphalées & Vertiges)',
    dialect: 'darija',
  },
  {
    id: 'si-brahim',
    name: 'Si Brahim',
    age: 63,
    specialty: 'Endocrinologie (Diabète)',
    complaint: '3techan bzaf w kanboul bezaf (Polyuro-polydipsie)',
    dialect: 'darija',
  },
  {
    id: 'lalla-aicha',
    name: 'Lalla Aicha',
    age: 42,
    specialty: 'Pneumologie (Asthme)',
    complaint: 'Diqa f sedri w zeft (Dyspnée sifflante)',
    dialect: 'tashlhit',
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  selectedCaseId,
  onSelectCase,
  onNewConsultation,
  currentDialect,
  onSelectDialect,
}) => {
  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container (Claude Style) */}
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

        {/* Action: New Consultation Button (Like Claude New Chat) */}
        <div className="p-3 border-b border-slate-800/80">
          <button
            onClick={onNewConsultation}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs shadow-lg shadow-emerald-950/40 transition-all group"
          >
            <Plus className="w-4 h-4 transition-transform group-hover:rotate-90 duration-200" />
            <span>Nouvelle Consultation ECOS</span>
          </button>
        </div>

        {/* Scrollable Cases List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2 flex items-center gap-1.5">
              <User className="w-3 h-3 text-emerald-400" />
              Patients &amp; Cas Actifs
            </div>

            <div className="space-y-1.5">
              {patientsList.map((patientCase) => {
                const isSelected = selectedCaseId === patientCase.id;
                return (
                  <button
                    key={patientCase.id}
                    onClick={() => {
                      onSelectCase(patientCase.id);
                    }}
                    className={`w-full text-left p-2.5 rounded-xl text-xs transition-all flex items-start justify-between group ${
                      isSelected
                        ? 'bg-slate-800 border border-slate-700 text-white shadow-md'
                        : 'text-slate-300 hover:bg-slate-800/50 hover:text-white border border-transparent'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-emerald-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-400 group-hover:text-slate-200'
                        }`}
                      >
                        <User className="w-3.5 h-3.5" />
                      </div>
                      <div className="truncate">
                        <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                          <span className="truncate">{patientCase.name}</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            ({patientCase.age} ans)
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {patientCase.specialty}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-1">
                      {isSelected ? (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dialect Selector */}
          <div className="pt-2 border-t border-slate-800/80">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2 flex items-center gap-1.5">
              <ShieldCheck className="w-3 h-3 text-indigo-400" />
              Dialecte de Consultation
            </div>

            <div className="grid grid-cols-2 gap-1.5 px-1">
              {(['darija', 'tashlhit', 'french', 'english'] as Dialect[]).map((d) => (
                <button
                  key={d}
                  onClick={() => onSelectDialect(d)}
                  className={`text-[11px] py-1.5 px-2 rounded-lg font-medium capitalize text-center border transition-all ${
                    currentDialect === d
                      ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200'
                      : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer: User / ECOS Session */}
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
