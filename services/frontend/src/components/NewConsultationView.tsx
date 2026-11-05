'use client';

import React from 'react';
import { Stethoscope, User, ArrowRight, ShieldCheck, Activity } from 'lucide-react';
import { patientsList } from './Sidebar';

interface NewConsultationViewProps {
  onSelectCase: (caseId: string) => void;
}

export const NewConsultationView: React.FC<NewConsultationViewProps> = ({ onSelectCase }) => {
  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-12 flex flex-col items-center justify-center bg-slate-950 text-slate-100">
      <div className="max-w-2xl w-full space-y-8 text-center">
        {/* Welcome Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-2xl shadow-emerald-500/20 text-slate-950">
            <Stethoscope className="w-8 h-8 stroke-[2.5]" />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Virtual ECOS — Simulation Clinique Maroc
          </h2>
          <p className="text-sm text-slate-400 max-w-lg">
            Choisissez un patient standardisé pour démarrer l&apos;anamnèse. L&apos;évaluation portera sur votre rigueur d&apos;interrogatoire et la justesse de vos prescriptions.
          </p>
        </div>

        {/* Case Cards Grid */}
        <div className="grid grid-cols-1 gap-3.5 text-left">
          {patientsList.map((c) => (
            <button
              key={c.id}
              onClick={() => onSelectCase(c.id)}
              className="bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-emerald-500/50 p-4 rounded-2xl transition-all shadow-lg flex items-center justify-between group"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold shrink-0 mt-0.5">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors text-sm">
                      {c.name}
                    </h3>
                    <span className="text-xs text-slate-400">({c.age} ans)</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-medium">
                      {c.specialty}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 italic">
                    &ldquo;{c.complaint}&rdquo;
                  </p>
                  <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-indigo-400" />
                      Dialecte: <strong className="capitalize text-slate-300">{c.dialect}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <Activity className="w-3 h-3 text-emerald-400" />
                      Station: 15 minutes
                    </span>
                  </div>
                </div>
              </div>

              <div className="shrink-0 pl-4">
                <div className="w-8 h-8 rounded-full bg-slate-800 group-hover:bg-emerald-600 text-slate-400 group-hover:text-slate-950 flex items-center justify-center transition-all">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
