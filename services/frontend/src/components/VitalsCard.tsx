'use client';

import React from 'react';
import { Activity, Heart, Thermometer, Wind, AlertCircle, User, ShieldCheck } from 'lucide-react';
import { PatientProfile } from '@/types/clinical';

interface VitalsCardProps {
  patient: PatientProfile;
}

export const VitalsCard: React.FC<VitalsCardProps> = ({ patient }) => {
  return (
    <div className="bg-white/95 dark:bg-[#0B132B]/90 backdrop-blur-xl border border-cyan-100/70 dark:border-slate-800 rounded-[28px] p-5 shadow-[0_20px_50px_rgba(8,145,178,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] text-slate-800 dark:text-slate-100 flex flex-col gap-4">
      {/* Patient Header */}
      <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center font-bold ring-1 ring-cyan-500/20">
            <User className="w-6 h-6 text-cyan-300" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              {patient.patientName}
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-cyan-50 dark:bg-slate-800 text-cyan-800 dark:text-cyan-300 border border-cyan-200/50 dark:border-slate-700">
                {patient.patientAge} ans
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
              Session ID: <code className="text-slate-700 dark:text-slate-300 font-mono text-[11px]">{patient.sessionId}</code>
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#0F172A] text-white ring-1 ring-cyan-500/20">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            {patient.dialect.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Chief Complaint */}
      <div className="bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/40 rounded-2xl p-3.5">
        <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
          <AlertCircle className="w-4 h-4 text-amber-600" />
          Motif Principal de Consultation
        </div>
        <p className="text-xs text-slate-800 dark:text-slate-200 font-semibold italic">
          &ldquo;{patient.chiefComplaint}&rdquo;
        </p>
      </div>

      {/* Clinical Vitals Grid */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2.5 flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
          Constantes Vitales Initiales
        </h3>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Blood Pressure */}
          <div className="bg-rose-50/80 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-2xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-rose-700 dark:text-rose-400 font-medium">
              <span>Tension (PA)</span>
              <Activity className="w-4 h-4" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-lg font-black text-rose-700 dark:text-rose-300 font-mono">
                {patient.vitals.bloodPressure}
              </span>
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-rose-200/60 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">
                Élevée
              </span>
            </div>
          </div>

          {/* Heart Rate */}
          <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-semibold">
              <span>Pouls (FC)</span>
              <Heart className="w-4 h-4 text-rose-500 fill-rose-500/20 animate-heart-beat" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-lg font-bold text-slate-900 dark:text-white font-mono">
                {patient.vitals.heartRate} <span className="text-xs text-slate-400 font-normal">bpm</span>
              </span>
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-400">
                Normale
              </span>
            </div>
          </div>

          {/* Temperature */}
          <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Température</span>
              <Thermometer className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-lg font-bold text-slate-900 dark:text-white font-mono">
                {patient.vitals.temperature} <span className="text-xs text-slate-400 font-normal">°C</span>
              </span>
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                Apyrétique
              </span>
            </div>
          </div>

          {/* Oxygen Saturation */}
          <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-semibold">
              <span>SpO₂</span>
              <Wind className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-lg font-bold text-slate-900 dark:text-white font-mono">
                {patient.vitals.oxygenSaturation} <span className="text-xs text-slate-400 font-normal">%</span>
              </span>
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-400">
                OK
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
