'use client';

import React from 'react';
import { Activity, Heart, Thermometer, Wind, AlertCircle, User, ShieldCheck } from 'lucide-react';
import { PatientProfile } from '@/types/clinical';

interface VitalsCardProps {
  patient: PatientProfile;
}

export const VitalsCard: React.FC<VitalsCardProps> = ({ patient }) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl text-slate-100 flex flex-col gap-5">
      {/* Patient Header */}
      <div className="flex items-start justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              {patient.patientName}
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {patient.patientAge} ans
              </span>
            </h2>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Session ID: <code className="text-slate-300 font-mono">{patient.sessionId}</code>
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            Dialecte: {patient.dialect.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Chief Complaint */}
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3.5">
        <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wider mb-1">
          <AlertCircle className="w-4 h-4" />
          Motif Principal de Consultation (Anamnèse)
        </div>
        <p className="text-sm text-slate-200 font-medium italic">
          &ldquo;{patient.chiefComplaint}&rdquo;
        </p>
      </div>

      {/* Clinical Vitals Grid */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-emerald-400" />
          Constantes Vitales (Initiales)
        </h3>

        <div className="grid grid-cols-2 gap-3">
          {/* Blood Pressure */}
          <div className="bg-slate-800/60 border border-rose-500/30 rounded-xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Tension Artérielle</span>
              <Activity className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-bold text-rose-300 tracking-tight">
                {patient.vitals.bloodPressure}
              </span>
              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                Élevée
              </span>
            </div>
          </div>

          {/* Heart Rate */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Fréquence Cardiaque</span>
              <Heart className="w-4 h-4 text-red-400" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-bold text-slate-100">
                {patient.vitals.heartRate} <span className="text-xs text-slate-400 font-normal">bpm</span>
              </span>
              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                Normale
              </span>
            </div>
          </div>

          {/* Temperature */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Température</span>
              <Thermometer className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-bold text-slate-100">
                {patient.vitals.temperature} <span className="text-xs text-slate-400 font-normal">°C</span>
              </span>
              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">
                Apyrétique
              </span>
            </div>
          </div>

          {/* Oxygen Saturation */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Saturation O₂</span>
              <Wind className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl font-bold text-slate-100">
                {patient.vitals.oxygenSaturation} <span className="text-xs text-slate-400 font-normal">%</span>
              </span>
              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                SpO₂ OK
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Clinical Notice */}
      <div className="text-[11px] text-slate-400 border-t border-slate-800 pt-3 flex items-center justify-between">
        <span>Épreuve ECOS: Anamnèse (15 min)</span>
        <span className="text-emerald-400 font-medium">Session Active</span>
      </div>
    </div>
  );
};
