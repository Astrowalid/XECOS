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
        <div className="flex flex-col items-center gap-2.5">
          <div className="w-12 h-12 rounded-xl bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center border border-slate-700/60 shadow-xs">
            <Stethoscope className="w-6 h-6 text-cyan-400 stroke-[2.2]" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Nouvelle Consultation ECOS
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-lg leading-relaxed">
            Sélectionnez une station clinique standardisée ou configurez un cas sur mesure pour démarrer votre simulation ECOS.
          </p>
        </div>

        {/* Action Card: Create Custom Patient Case */}
        <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-left shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center shrink-0 border border-slate-700/50">
              <UserPlus className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">Créer un Patient Sur Mesure</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Configurez âge, symptômes, dialecte et constantes de tri</p>
            </div>
          </div>
          <button
            onClick={onOpenCreateModal}
            className="w-full sm:w-auto px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 font-medium text-xs border border-slate-800 dark:border-slate-200 shadow-xs transition-all active:scale-[0.98] shrink-0 flex items-center justify-center gap-2"
          >
            <UserPlus className="w-3.5 h-3.5 text-cyan-400 dark:text-cyan-600" />
            <span>+ Configurer</span>
          </button>
        </div>

        {/* Existing Presets Header */}
        <div className="text-left pt-2 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <User className="w-3.5 h-3.5 text-slate-500" />
            <span>Banque de Stations ECOS Recommandées</span>
          </div>

          {/* Preset Cards Grid */}
          <div className="grid grid-cols-1 gap-2.5">
            {presetPatients.map((c) => (
              <button
                key={c.id}
                onClick={() => onStartPreset(c)}
                className="bg-white dark:bg-[#121826] hover:bg-slate-50/80 dark:hover:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-4 rounded-xl transition-all shadow-xs flex items-center justify-between group text-left active:scale-[0.99]"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300 font-bold shrink-0 mt-0.5 group-hover:bg-slate-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-slate-900 transition-colors">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-slate-900 dark:text-white group-hover:text-cyan-700 dark:group-hover:text-cyan-400 transition-colors text-sm">
                        {c.name}
                      </h4>
                      <span className="text-xs text-slate-400 font-normal">({c.age} ans)</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium border border-slate-200 dark:border-slate-700">
                        {c.specialty}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-1 font-normal">
                      &ldquo;{c.complaint}&rdquo;
                    </p>
                    <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <Languages className="w-3 h-3 text-slate-400" />
                        Dialecte : <strong className="capitalize text-slate-700 dark:text-slate-300">{c.dialect}</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        <Activity className="w-3 h-3 text-rose-500" />
                        TA : <span className="font-mono font-medium text-slate-800 dark:text-slate-200">{c.vitals.bloodPressure}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 pl-3">
                  <div className="w-7 h-7 rounded-md bg-slate-100 dark:bg-slate-800 group-hover:bg-slate-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-slate-900 text-slate-400 flex items-center justify-center transition-all">
                    <ArrowRight className="w-3.5 h-3.5" />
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
