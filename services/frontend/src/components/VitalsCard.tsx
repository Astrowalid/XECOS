'use client';

import React from 'react';
import { Activity, Heart, Thermometer, Wind, AlertCircle, User, ShieldCheck } from 'lucide-react';
import { PatientProfile } from '@/types/clinical';

interface VitalsCardProps {
  patient: PatientProfile;
}

export const VitalsCard: React.FC<VitalsCardProps> = ({ patient }) => {
  return (
    <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs text-slate-800 dark:text-slate-100 flex flex-col gap-3.5">
      {/* Patient Header */}
      <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center font-bold border border-slate-700/50">
            <User className="w-5 h-5 text-slate-200" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 tracking-tight">
              {patient.patientName}
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {patient.patientAge} ans
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Session ID: <code className="text-slate-700 dark:text-slate-300 font-mono text-[11px]">{patient.sessionId}</code>
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            {patient.dialect.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Chief Complaint */}
      <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 text-[10px] font-semibold uppercase tracking-wider mb-1">
          <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
          Motif Principal de Consultation
        </div>
        <p className="text-xs text-slate-800 dark:text-slate-200 font-normal leading-relaxed">
          &ldquo;{patient.chiefComplaint}&rdquo;
        </p>
      </div>

      {/* Clinical Vitals Grid */}
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          Constantes Vitales Initiales
        </h3>

        <div className="grid grid-cols-2 gap-2">
          {/* Blood Pressure */}
          <div className="bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/40 rounded-lg p-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-rose-800 dark:text-rose-300 font-medium">
              <span>Tension (PA)</span>
              <Activity className="w-3.5 h-3.5" />
            </div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="text-base font-bold text-rose-700 dark:text-rose-300 font-mono tracking-tight">
                {patient.vitals.bloodPressure}
              </span>
              <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-rose-200/60 dark:bg-rose-900/40 text-rose-800 dark:text-rose-200">
                Élevée
              </span>
            </div>
          </div>

          {/* Heart Rate */}
          <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Pouls (FC)</span>
              <Heart className="w-3.5 h-3.5 text-rose-500" />
            </div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="text-base font-bold text-slate-900 dark:text-white font-mono tracking-tight">
                {patient.vitals.heartRate} <span className="text-xs text-slate-400 font-normal">bpm</span>
              </span>
              <span className="text-[9px] font-semibold uppercase px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                Normale
              </span>
            </div>
          </div>

          {/* Temperature */}
          <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Température</span>
              <Thermometer className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="text-base font-bold text-slate-900 dark:text-white font-mono tracking-tight">
                {patient.vitals.temperature} <span className="text-xs text-slate-400 font-normal">°C</span>
              </span>
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                Apyrétique
              </span>
            </div>
          </div>

          {/* Oxygen Saturation */}
          <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>SpO₂</span>
              <Wind className="w-4 h-4 text-cyan-500" />
            </div>
            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="text-base font-bold text-slate-900 dark:text-white font-mono tracking-tight">
                {patient.vitals.oxygenSaturation} <span className="text-xs text-slate-400 font-normal">%</span>
              </span>
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                OK
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
