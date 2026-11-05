'use client';

import React from 'react';
import { Stethoscope, User, ArrowRight, ShieldCheck, Activity, UserPlus } from 'lucide-react';
import { PatientProfile, Dialect } from '@/types/clinical';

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
    complaint: 'Sda3 f rasi w dwekh (Céphalées occipitales et vertiges)',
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
    <div className="flex-1 overflow-y-auto p-6 md:p-10 flex flex-col items-center justify-center bg-slate-950 text-slate-100">
      <div className="max-w-2xl w-full space-y-6 text-center">
        {/* Welcome Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-2xl shadow-emerald-500/20 text-slate-950">
            <Stethoscope className="w-7 h-7 stroke-[2.5]" />
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
            Nouvelle Consultation ECOS
          </h2>
          <p className="text-xs md:text-sm text-slate-400 max-w-lg">
            Démarrez une nouvelle consultation. Choisissez un patient standardisé de la banque ou créez un nouveau cas personnalisé pour l&apos;ajouter à la barre latérale.
          </p>
        </div>

        {/* Action Button: Create Custom Patient Case */}
        <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-left shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 font-bold">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Créer un Patient Sur Mesure</h3>
              <p className="text-xs text-slate-400">Configurez âge, symptômes, dialecte et constantes vitales</p>
            </div>
          </div>
          <button
            onClick={onOpenCreateModal}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs shadow-md transition-all shrink-0 flex items-center justify-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Ajouter au Menu Latéral</span>
          </button>
        </div>

        {/* Existing Presets Header */}
        <div className="text-left pt-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
            <User className="w-3.5 h-3.5 text-emerald-400" />
            Patients Standardisés Disponibles
          </div>

          {/* Preset Cards Grid */}
          <div className="grid grid-cols-1 gap-3">
            {presetPatients.map((c) => (
              <button
                key={c.id}
                onClick={() => onStartPreset(c)}
                className="bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-emerald-500/50 p-4 rounded-2xl transition-all shadow-md flex items-center justify-between group text-left"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-800 group-hover:bg-emerald-500/10 border border-slate-700/80 group-hover:border-emerald-500/20 flex items-center justify-center text-slate-300 group-hover:text-emerald-400 font-bold shrink-0 mt-0.5 transition-colors">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors text-sm">
                        {c.name}
                      </h4>
                      <span className="text-xs text-slate-400">({c.age} ans)</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-medium">
                        {c.specialty}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 italic line-clamp-1">
                      &ldquo;{c.complaint}&rdquo;
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-indigo-400" />
                        Dialecte: <strong className="capitalize text-slate-300">{c.dialect}</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        <Activity className="w-3 h-3 text-emerald-400" />
                        TA: <span className="font-mono text-slate-300">{c.vitals.bloodPressure}</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 pl-3">
                  <div className="w-8 h-8 rounded-full bg-slate-800 group-hover:bg-emerald-600 text-slate-400 group-hover:text-slate-950 flex items-center justify-center transition-all shadow-sm">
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
