'use client';

import React from 'react';
import { 
  Heart, 
  Activity, 
  Thermometer, 
  Wind, 
  Droplet, 
  Languages, 
  User, 
  AlertTriangle,
  DoorOpen,
  CheckCircle2
} from 'lucide-react';
import { PatientProfile, Dialect } from '@/types/clinical';

interface PatientIdentityPanelProps {
  patient: PatientProfile;
  onReturnToDoor: () => void;
  onSelectDialect?: (dialect: Dialect) => void;
}

export const PatientIdentityPanel: React.FC<PatientIdentityPanelProps> = ({
  patient,
  onReturnToDoor,
}) => {
  return (
    <div className="h-full flex flex-col gap-3 overflow-y-auto p-4 select-none">
      {/* 1. Patient Identity Card (Clean Medical 1px border card) */}
      <div className="bg-white dark:bg-[#121826] rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3.5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center font-bold text-sm border border-slate-700/50">
              <User className="w-5 h-5 text-slate-200" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                {patient.patientName}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {patient.patientAge} ans • Patiente Standardisée
              </p>
            </div>
          </div>

          <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1" title="Patiente présente dans le box" />
        </div>

        {/* Minimal Swiss Darija Pill */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Langue Parlée
          </span>
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium border border-slate-200 dark:border-slate-700">
            <Languages className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            <span className="capitalize">{patient.dialect} Marocaine</span>
          </div>
        </div>

        {/* Motif d'Anamnèse Box */}
        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
          <div className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[10px] text-slate-500 dark:text-slate-400 mb-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            <span>Motif d&apos;Admission</span>
          </div>
          <p className="leading-relaxed text-slate-800 dark:text-slate-200 font-normal">
            &ldquo;{patient.chiefComplaint}&rdquo;
          </p>
        </div>
      </div>

      {/* 2. Live Vitals Monitor (Biométrie en Temps Réel) */}
      <div className="bg-white dark:bg-[#121826] rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Moniteur Biométrique
            </h3>
          </div>
          <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800/60 font-medium">
            LIVE MONITOR
          </span>
        </div>

        <div className="space-y-2">
          {/* BP 165/95 mmHg */}
          <div className="p-2.5 rounded-lg bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <Activity className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-rose-800 dark:text-rose-300">
                  Tension Artérielle
                </span>
                <p className="text-[10px] text-rose-600 dark:text-rose-400">Poussée hypertensive</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-sm font-bold text-rose-700 dark:text-rose-300 font-mono tracking-tight">
                {patient.vitals.bloodPressure}
              </span>
            </div>
          </div>

          {/* Heart Rate: 88 bpm */}
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center">
                <Heart className="w-3.5 h-3.5 text-rose-500" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                  Fréquence Cardiaque
                </span>
                <p className="text-[10px] text-slate-400">Rythme sinusal</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-sm font-bold text-slate-900 dark:text-white font-mono tracking-tight">
                {patient.vitals.heartRate}
              </span>
              <span className="text-[10px] text-slate-400 ml-1">bpm</span>
            </div>
          </div>

          {/* Temperature & SpO2 Grid */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                <span>SpO₂</span>
                <Wind className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white font-mono tracking-tight mt-0.5">
                {patient.vitals.oxygenSaturation}%
              </p>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                <span>Température</span>
                <Thermometer className="w-3 h-3 text-amber-600 dark:text-amber-400" />
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white font-mono tracking-tight mt-0.5">
                {patient.vitals.temperature}°C
              </p>
            </div>
          </div>

          {/* Glycémie */}
          <div className="p-2 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5 text-[11px]">
              <Droplet className="w-3 h-3 text-rose-500" />
              Glycémie capillaire
            </span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-xs">
              1.08 g/L
            </span>
          </div>
        </div>

        {/* Clinical Checklist Reminder */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Objectifs ECOS Clés :</span>
          </div>
          <p className="leading-tight pl-5 text-[11px] text-slate-500 dark:text-slate-400">
            Céphalées occipitales, vertiges, bourdonnements, observance HTA.
          </p>
        </div>
      </div>

      {/* 3. Action: Return to Door Briefing */}
      <button
        onClick={onReturnToDoor}
        className="w-full py-2.5 px-3 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-medium text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
      >
        <DoorOpen className="w-3.5 h-3.5 text-amber-500" />
        <span>Revoir l&apos;Affichage au Pas de Porte</span>
      </button>
    </div>
  );
};
