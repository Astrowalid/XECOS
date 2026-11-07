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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 select-none">
      <div className="bg-white dark:bg-[#121826] border border-white/80 dark:border-slate-800 rounded-[28px] w-full max-w-md shadow-[0_25px_60px_rgba(0,0,0,0.2)] dark:shadow-[0_25px_60px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col transition-all">
        
        {/* Header with Bell Icon */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800/80 flex items-start justify-between bg-amber-50/50 dark:bg-amber-950/20">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0 animate-bounce">
              <Bell className="w-6 h-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wider mb-1">
                <AlertTriangle className="w-3 h-3" />
                <span>Station ECOS • Fin de l&apos;Épreuve</span>
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white leading-tight">
                Temps Écoulé ! (08:00)
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            Les <strong className="text-slate-900 dark:text-white">8 minutes</strong> allouées pour la consultation de <strong className="text-slate-900 dark:text-white">{patient.patientName}</strong> sont désormais terminées.
          </p>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-xs space-y-2 text-slate-600 dark:text-slate-300">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-500 dark:text-slate-400">Patiente :</span>
              <span className="font-bold text-slate-900 dark:text-white">{patient.patientName} ({patient.patientAge} ans)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-500 dark:text-slate-400">Chronomètre :</span>
              <span className="font-mono font-bold text-rose-600 dark:text-rose-400">00:00 (Buzzer activé)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-500 dark:text-slate-400">Étape suivante :</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">Rédaction de l&apos;Ordonnance</span>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 italic">
            💡 En condition d&apos;examen ECOS, le candidat doit maintenant finaliser son ordonnance et son bilan thérapeutique.
          </p>
        </div>

        {/* Actions */}
        <div className="p-6 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-col gap-2.5">
          {/* Primary CTA: [ Rédiger l'Ordonnance ➔ ] */}
          <button
            onClick={() => {
              onClose();
              onOpenOrdonnance();
            }}
            className="w-full py-3.5 px-5 rounded-2xl bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold text-xs shadow-xl shadow-slate-900/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group"
          >
            <Stethoscope className="w-4 h-4 text-emerald-400 group-hover:rotate-12 transition-transform" />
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
