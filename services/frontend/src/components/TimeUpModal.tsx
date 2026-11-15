'use client';

import React from 'react';
import { 
  Bell, 
  Clock, 
  Stethoscope, 
  PlusCircle, 
  X, 
  AlertTriangle 
} from 'lucide-react';
import { PatientProfile } from '@/types/clinical';

interface TimeUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenOrdonnance: () => void;
  onAddExtraTime: (extraSeconds: number) => void;
  patient: PatientProfile;
}

export const TimeUpModal: React.FC<TimeUpModalProps> = ({
  isOpen,
  onClose,
  onOpenOrdonnance,
  onAddExtraTime,
  patient,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150 select-none">
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md shadow-xl overflow-hidden flex flex-col transition-all">
        
        {/* Header with Bell Icon */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between bg-amber-50/40 dark:bg-amber-950/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-400 flex items-center justify-center font-bold shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-semibold uppercase tracking-wider mb-1 border border-amber-200 dark:border-amber-800/60">
                <AlertTriangle className="w-3 h-3" />
                <span>Station ECOS • Fin de l&apos;Épreuve</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Temps Écoulé ! (08:00)
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-3.5">
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            Les <strong className="text-slate-900 dark:text-white font-semibold">8 minutes</strong> allouées pour la consultation de <strong className="text-slate-900 dark:text-white font-semibold">{patient.patientName}</strong> sont désormais terminées.
          </p>

          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-2 text-slate-600 dark:text-slate-300">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Patiente :</span>
              <span className="font-medium text-slate-900 dark:text-white">{patient.patientName} ({patient.patientAge} ans)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Chronomètre :</span>
              <span className="font-mono font-bold text-rose-600 dark:text-rose-400">00:00 (Buzzer activé)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Étape suivante :</span>
              <span className="font-medium text-emerald-600 dark:text-emerald-400">Rédaction de l&apos;Ordonnance</span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
            💡 En condition d&apos;examen ECOS, le candidat finalise son ordonnance et son bilan thérapeutique.
          </p>
        </div>

        {/* Actions */}
        <div className="p-5 pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
          {/* Primary CTA: [ Rédiger l'Ordonnance ➔ ] */}
          <button
            onClick={() => {
              onClose();
              onOpenOrdonnance();
            }}
            className="w-full py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 font-medium text-xs border border-slate-800 dark:border-slate-200 shadow-xs active:scale-[0.98] transition-all flex items-center justify-center gap-2 group"
          >
            <Stethoscope className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
            <span>Rédiger l&apos;Ordonnance Médicale ➔</span>
          </button>

          {/* Secondary Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onAddExtraTime(120)}
              className="py-2.5 px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
            >
              <PlusCircle className="w-3.5 h-3.5 text-amber-500" />
              <span>+2 min de révision</span>
            </button>

            <button
              onClick={onClose}
              className="py-2.5 px-3 rounded-2xl bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold text-xs transition-colors flex items-center justify-center gap-1"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Rester dans la salle</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
