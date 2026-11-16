'use client';

import React from 'react';
import { Stethoscope, User, ArrowRight, Activity, UserPlus, Languages } from 'lucide-react';
import { Dialect } from '@/types/clinical';

export interface PresetPatient {
  id: string;
  name: string;
  age: number;
  specialty: string;
  complaint: string;
  pathology: string;
  dialect: Dialect;
  vitals: {
    bloodPressure: string;
    heartRate: number;
    temperature: number;
    oxygenSaturation: number;
  };
}

export const presetPatients: PresetPatient[] = [
  {
    id: 'hajja-fatima',
    name: 'Hajja Fatima',
    age: 58,
    specialty: 'Cardiologie & HTA',
    complaint: 'Sda3 f rasi w dwekh (Céphalées occipitales et vertiges rotatoires)',
    pathology: 'Hypertension artérielle mal équilibrée (Rupture thérapeutique)',
    dialect: 'darija',
    vitals: {
      bloodPressure: '165/95 mmHg',
      heartRate: 88,
      temperature: 37.1,
      oxygenSaturation: 98,
    },
  },
  {
    id: 'si-brahim',
    name: 'Si Brahim',
    age: 63,
    specialty: 'Endocrinologie (Diabète)',
    complaint: '3techan bzaf w kanboul bezaf w d3afit (Polyuro-polydipsie et amaigrissement)',
    pathology: 'Diabète de Type 2 décompensé',
    dialect: 'darija',
    vitals: {
      bloodPressure: '135/85 mmHg',
      heartRate: 82,
      temperature: 36.8,
      oxygenSaturation: 97,
    },
  },
  {
    id: 'lalla-aicha',
    name: 'Lalla Aicha',
    age: 42,
    specialty: 'Pneumologie (Asthme)',
    complaint: 'Diqa f sedri w zeft melli kanmchi (Dyspnée et râles sibilants)',
    pathology: 'Crise d\'asthme modérée à sévère',
    dialect: 'tashlhit',
    vitals: {
      bloodPressure: '125/80 mmHg',
      heartRate: 104,
      temperature: 37.2,
      oxygenSaturation: 94,
    },
  },
];

interface NewConsultationViewProps {
  onStartPreset: (preset: PresetPatient) => void;
  onOpenCreateModal: () => void;
}

export const NewConsultationView: React.FC<NewConsultationViewProps> = ({
  onStartPreset,
  onOpenCreateModal,
}) => {
  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex flex-col items-center justify-center transition-colors">
      <div className="max-w-2xl w-full space-y-6 text-center">
        {/* Welcome Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center shadow-xl shadow-cyan-950/20 ring-1 ring-cyan-500/30">
            <Stethoscope className="w-7 h-7 text-cyan-400 stroke-[2.5]" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Nouvelle Consultation ECOS
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-lg">
            Sélectionnez une station clinique standardisée ou configurez un cas sur mesure pour démarrer votre simulation ECOS.
          </p>
        </div>

        {/* Action Card: Create Custom Patient Case */}
        <div className="bg-white/95 dark:bg-[#0B132B]/90 backdrop-blur-xl border border-cyan-100/70 dark:border-slate-800 rounded-[28px] p-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-left shadow-[0_20px_50px_rgba(8,145,178,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center shrink-0 font-bold ring-1 ring-cyan-500/20">
              <UserPlus className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Créer un Patient Sur Mesure</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Configurez âge, symptômes, dialecte et constantes de tri</p>
            </div>
          </div>
          <button
            onClick={onOpenCreateModal}
            className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold text-xs shadow-md shadow-cyan-950/20 transition-all shrink-0 flex items-center justify-center gap-2 ring-1 ring-cyan-500/30 cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-cyan-400" />
            <span>+ Configurer</span>
          </button>
        </div>

        {/* Existing Presets Header */}
        <div className="text-left pt-2 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-2">
            <User className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>Banque de Stations ECOS Recommandées</span>
          </div>

          {/* Preset Cards Grid */}
          <div className="grid grid-cols-1 gap-3">
            {presetPatients.map((c) => (
              <button
                key={c.id}
                onClick={() => onStartPreset(c)}
                className="bg-white/90 dark:bg-[#0B132B]/90 hover:bg-white dark:hover:bg-[#101A38] border border-cyan-100/70 dark:border-slate-800 p-4 rounded-[28px] transition-all shadow-[0_10px_30px_rgba(8,145,178,0.03)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.3)] hover:shadow-md flex items-center justify-between group text-left cursor-pointer"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-2xl bg-cyan-50 dark:bg-slate-800 border border-cyan-200/60 dark:border-slate-700 flex items-center justify-center text-cyan-800 dark:text-cyan-300 font-bold shrink-0 mt-0.5 group-hover:bg-[#0F172A] group-hover:text-white transition-colors">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 dark:text-white group-hover:text-cyan-700 dark:group-hover:text-cyan-300 transition-colors text-sm">
                        {c.name}
                      </h4>
                      <span className="text-xs text-slate-500">({c.age} ans)</span>
                      <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-cyan-50 dark:bg-slate-800 text-cyan-800 dark:text-cyan-300 font-semibold border border-cyan-200/50 dark:border-slate-700">
                        {c.specialty}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 italic line-clamp-1">
                      &ldquo;{c.complaint}&rdquo;
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <Languages className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                        Dialecte : <strong className="capitalize text-slate-800 dark:text-slate-200">{c.dialect}</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        <Activity className="w-3 h-3 text-rose-500" />
                        TA : <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{c.vitals.bloodPressure}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 pl-3">
                  <div className="w-8 h-8 rounded-2xl bg-cyan-50 dark:bg-slate-800 group-hover:bg-[#0F172A] text-cyan-700 dark:text-cyan-400 group-hover:text-white flex items-center justify-center transition-all shadow-xs border border-cyan-100 dark:border-slate-700">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
