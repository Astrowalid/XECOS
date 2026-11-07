'use client';

import React from 'react';
import { 
  DoorOpen, 
  Activity, 
  Heart, 
  Thermometer, 
  Wind, 
  Droplet,
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Languages,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { PatientProfile } from '@/types/clinical';

interface DoorBriefingViewProps {
  patient: PatientProfile;
  onEnterRoom: () => void;
}

export const DoorBriefingView: React.FC<DoorBriefingViewProps> = ({
  patient,
  onEnterRoom,
}) => {
  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-10 flex flex-col items-center justify-center transition-colors">
      <div className="max-w-4xl w-full space-y-6">
        
        {/* Top Door Header Notice */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F172A] text-white text-[11px] font-semibold tracking-wide">
              <DoorOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>ÉPREUVE ECOS • AFFICHAGE AU PAS DE PORTE</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Station #01 : Consultation Initiale
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-3 py-1.5 rounded-2xl bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              Temps imparti : 8 minutes
            </span>
          </div>
        </div>

        {/* Floating White Card (Comfy Clinical Spec: rounded-[28px], border border-white/80, shadow-[0_20px_50px_rgba(0,0,0,0.04)]) */}
        <div className="bg-white/95 dark:bg-[#121826]/90 backdrop-blur-xl rounded-[28px] border border-white/80 dark:border-slate-800 shadow-[0_20px_50px_rgba(0,0,0,0.04)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)] p-6 sm:p-8 space-y-7 transition-all">
          
          {/* 1. Header Vignette Identification */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center font-bold text-base shadow-md">
                HF
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {patient.patientName}
                  </h2>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {patient.patientAge} ans
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Femme au foyer • Consultante externe aux urgences / cabinet
                </p>
              </div>
            </div>

            {/* Dark Anchor High-Emphasis Dialect Pill */}
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0F172A] text-white text-xs font-semibold shadow-sm border border-slate-700/60">
                <Languages className="w-3.5 h-3.5 text-emerald-400" />
                <span>Dialecte Principal : Darija</span>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 px-2 py-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                ID: {patient.sessionId}
              </span>
            </div>
          </div>

          {/* 2. Clinical Vignette (Vignette Clinique) */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <AlertCircle className="w-4 h-4 text-indigo-500" />
              <span>Vignette Clinique & Contexte du Patient</span>
            </div>
            <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/50 dark:bg-slate-900/60 border border-indigo-100/80 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-sm leading-relaxed">
              <p className="font-medium text-slate-900 dark:text-slate-100 mb-2">
                &ldquo;Vous êtes médecin interne. Hajja Fatima (58 ans) consulte ce matin accompagnée de son fils pour des céphalées occipitales pulsatiles apparues il y a 48 heures, associées à des vertiges au lever du lit et des bourdonnements d&apos;oreille.&rdquo;
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Elle est connue hypertendue depuis 5 ans mais mentionne spontanément avoir suspendu son traitement quotidien il y a trois semaines suite à la fin de sa boîte. Aucun déficit moteur focal n&apos;est rapporté par la famille lors du tri infirmier.
              </p>
            </div>
          </div>

          {/* 3. Triage Vitals Pill Strip */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                Constantes de Triage à l&apos;Arrivée (Infirmerie)
              </span>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                Mesuré à 08:00
              </span>
            </div>

            {/* Pill Strip with BP 165/95, FC 88, SpO2, Temp */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {/* BP 165/95 (Alert) */}
              <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl bg-rose-50/80 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 flex flex-col justify-between">
                <div className="flex items-center justify-between text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                  <span>Tension (PA)</span>
                  <Activity className="w-3.5 h-3.5" />
                </div>
                <div className="mt-1">
                  <span className="text-lg font-black text-rose-700 dark:text-rose-300 font-mono tracking-tight">
                    165/95
                  </span>
                  <span className="text-[10px] text-rose-600 dark:text-rose-400 ml-1">mmHg</span>
                </div>
                <span className="text-[9px] uppercase font-bold text-rose-600 dark:text-rose-400 mt-1">
                  Élevée (Stade 2)
                </span>
              </div>

              {/* FC 88 bpm */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  <span>Pouls (FC)</span>
                  <Heart className="w-3.5 h-3.5 text-red-500" />
                </div>
                <div className="mt-1">
                  <span className="text-lg font-extrabold text-slate-800 dark:text-slate-100 font-mono">
                    88
                  </span>
                  <span className="text-[10px] text-slate-500 ml-1">bpm</span>
                </div>
                <span className="text-[9px] uppercase font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  Régulier
                </span>
              </div>

              {/* SpO2 98% */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  <span>SpO₂</span>
                  <Wind className="w-3.5 h-3.5 text-cyan-500" />
                </div>
                <div className="mt-1">
                  <span className="text-lg font-extrabold text-slate-800 dark:text-slate-100 font-mono">
                    98%
                  </span>
                </div>
                <span className="text-[9px] uppercase font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  Air ambiant
                </span>
              </div>

              {/* Temp 37.1 */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  <span>T° Corps</span>
                  <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                </div>
                <div className="mt-1">
                  <span className="text-lg font-extrabold text-slate-800 dark:text-slate-100 font-mono">
                    37.1
                  </span>
                  <span className="text-[10px] text-slate-500 ml-1">°C</span>
                </div>
                <span className="text-[9px] uppercase font-bold text-slate-600 dark:text-slate-400 mt-1">
                  Apyrétique
                </span>
              </div>

              {/* Dextro / Glycémie */}
              <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  <span>Glycémie</span>
                  <Droplet className="w-3.5 h-3.5 text-rose-500" />
                </div>
                <div className="mt-1">
                  <span className="text-lg font-extrabold text-slate-800 dark:text-slate-100 font-mono">
                    1.08
                  </span>
                  <span className="text-[10px] text-slate-500 ml-1">g/L</span>
                </div>
                <span className="text-[9px] uppercase font-bold text-slate-500 mt-1">
                  Normale
                </span>
              </div>
            </div>
          </div>

          {/* 4. Consignes ECOS: À faire vs À ne pas faire */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* À FAIRE */}
            <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 space-y-3">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400 font-bold text-xs uppercase tracking-wide">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>À FAIRE (Objectifs d&apos;Évaluation ECOS)</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span><strong>Accueillir la patiente</strong> avec bienveillance en Darija marocaine ou en Français.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span><strong>Caractériser les céphalées</strong> : localisation occipitale, horaire matinal, intensité.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span><strong>Rechercher les signes d&apos;atteinte d&apos;organes cibles</strong> : flou visuel, phosphènes, acouphènes, douleur thoracique.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span><strong>Évaluer l&apos;observance thérapeutique</strong> et les habitudes récentes (repas de fête salé).</span>
                </li>
              </ul>
            </div>

            {/* À NE PAS FAIRE */}
            <div className="p-5 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 space-y-3">
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-400 font-bold text-xs uppercase tracking-wide">
                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <span>À NE PAS FAIRE (Pièges & Risques)</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-rose-600 font-bold">•</span>
                  <span><strong>Ne pas négliger le pic hypertensif</strong> sans vérifier l&apos;absence de signes d&apos;encéphalopathie.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-600 font-bold">•</span>
                  <span><strong>Ne pas utiliser de jargon médical opaque</strong> sans l&apos;expliquer à la patiente.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-600 font-bold">•</span>
                  <span><strong>Ne pas prescrire d&apos;AINS</strong> (Anti-inflammatoires) pour les céphalées sur terrain hypertendu décompensé.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-600 font-bold">•</span>
                  <span><strong>Ne pas oublier de noter vos hypothèses</strong> dans le brouillon d&apos;examen avant l&apos;ordonnance.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* 5. Entry CTA Button: [ 🚪 Entrer dans le Box de Consultation (08:00) ] */}
          <div className="pt-3 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Dès l&apos;entrée dans le box, le chronomètre de 8 minutes se lance automatiquement.</span>
            </div>

            {/* Deep obsidian charcoal CTA (#0F172A) */}
            <button
              onClick={onEnterRoom}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold text-sm shadow-xl shadow-slate-900/20 active:scale-[0.98] transition-all flex items-center justify-center gap-3 group"
            >
              <DoorOpen className="w-5 h-5 text-amber-400 group-hover:scale-110 transition-transform" />
              <span>🚪 Entrer dans le Box de Consultation (08:00)</span>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
