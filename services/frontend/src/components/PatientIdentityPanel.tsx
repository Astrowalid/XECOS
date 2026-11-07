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
    <div className="h-full flex flex-col gap-4 overflow-y-auto p-4 select-none">
      {/* 1. Patient Identity Card (Floating Pure White Card) */}
      <div className="bg-white/95 dark:bg-[#121826]/90 backdrop-blur-xl rounded-[28px] border border-white/80 dark:border-slate-800 shadow-[0_20px_50px_rgba(0,0,0,0.04)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)] p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center font-bold text-base shadow-md">
              <User className="w-6 h-6 text-slate-100" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                {patient.patientName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {patient.patientAge} ans • Patiente Standardisée
              </p>
            </div>
          </div>

          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse mt-1" title="Patiente présente dans le box" />
        </div>

        {/* Deep Obsidian Charcoal High-Emphasis Darija Pill */}
        <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/80">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Langue Parlée
          </span>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0F172A] text-white text-xs font-bold shadow-sm border border-slate-700/60">
            <Languages className="w-3.5 h-3.5 text-emerald-400" />
            <span className="capitalize">{patient.dialect} Marocaine</span>
          </div>
        </div>

        {/* Motif d'Anamnèse Alert Box */}
        <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-300">
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-amber-800 dark:text-amber-400 mb-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Motif d&apos;Admission</span>
          </div>
          <p className="italic leading-relaxed font-medium">
            &ldquo;{patient.chiefComplaint}&rdquo;
          </p>
        </div>
      </div>

      {/* 2. Live Vitals Monitor (Biométrie en Temps Réel) */}
      <div className="bg-white/95 dark:bg-[#121826]/90 backdrop-blur-xl rounded-[28px] border border-white/80 dark:border-slate-800 shadow-[0_20px_50px_rgba(0,0,0,0.04)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Moniteur Biométrique
            </h3>
          </div>
          <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full font-semibold">
            LIVE MONITOR
          </span>
        </div>

        <div className="space-y-2.5">
          {/* BP 165/95 mmHg */}
          <div className="p-3 rounded-2xl bg-rose-50/80 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/40 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                  Tension Artérielle
                </span>
                <p className="text-[10px] text-rose-500">Poussée hypertensive</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-base font-extrabold text-rose-700 dark:text-rose-300 font-mono">
                {patient.vitals.bloodPressure}
              </span>
            </div>
          </div>

          {/* Heart Rate: 88 bpm with pulse animation */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center animate-pulse">
                <Heart className="w-4 h-4 fill-red-500/20" />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Fréquence Cardiaque
                </span>
                <p className="text-[10px] text-slate-400">Rythme sinusal</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-base font-extrabold text-slate-900 dark:text-white font-mono">
                {patient.vitals.heartRate}
              </span>
              <span className="text-[10px] text-slate-400 ml-1">bpm</span>
            </div>
          </div>

          {/* Temperature & SpO2 Grid */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                <span>SpO₂</span>
                <Wind className="w-3 h-3 text-cyan-500" />
              </div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white font-mono mt-1">
                {patient.vitals.oxygenSaturation}%
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                <span>Température</span>
                <Thermometer className="w-3 h-3 text-amber-500" />
              </div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white font-mono mt-1">
                {patient.vitals.temperature}°C
              </p>
            </div>
          </div>

          {/* Glycémie */}
          <div className="p-2.5 px-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Droplet className="w-3.5 h-3.5 text-rose-500" />
              Glycémie capillaire
            </span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
              1.08 g/L
            </span>
          </div>
        </div>

        {/* Clinical Checklist Reminder */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Objectifs ECOS Clés :</span>
          </div>
          <p className="leading-tight pl-5">
            Céphalées occipitales, vertiges, bourdonnements, observance HTA.
          </p>
        </div>
      </div>

      {/* 3. Action: Return to Door Briefing */}
      <button
        onClick={onReturnToDoor}
        className="w-full py-3 px-4 rounded-2xl bg-white/80 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-sm group"
      >
        <DoorOpen className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
        <span>Revoir l&apos;Affichage au Pas de Porte</span>
      </button>
    </div>
  );
};
