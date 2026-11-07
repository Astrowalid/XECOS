'use client';

import React, { useState } from 'react';
import { 
  X, 
  Stethoscope, 
  CheckCircle2, 
  Pill, 
  HeartHandshake, 
  Send
} from 'lucide-react';
import { PatientProfile } from '@/types/clinical';

interface OrdonnanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient: PatientProfile;
}

export const OrdonnanceModal: React.FC<OrdonnanceModalProps> = ({
  isOpen,
  onClose,
  patient,
}) => {
  const [diagnosis, setDiagnosis] = useState(
    'Poussée hypertensive modérée (Grade 2) secondaire à une rupture thérapeutique'
  );
  const [molecules, setMolecules] = useState(
    '1. Amlodipine 5 mg : 1 comprimé le matin au petit-déjeuner (30 jours)\n2. Ramipril 5 mg : 1 comprimé le soir au coucher (30 jours)'
  );
  const [advice, setAdvice] = useState(
    '- Régime hyposodé strict (< 5g de sel/jour, éviter charcuterie, conserves et tajines trop salés)\n- Carnet d\'automesure tensionnelle (règle des 3 : 3 mesures matin et soir pendant 3 jours)\n- Consultation de contrôle dans 15 jours avec bilan rénal (créatininémie, ionogramme)'
  );
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
    setTimeout(() => {
      alert("✓ Ordonnance soumise avec succès ! Prête pour l'évaluation DMP RAG (Milestone 3).");
      setIsSubmitted(false);
      onClose();
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#121826] border border-white/80 dark:border-slate-800 rounded-[28px] w-full max-w-2xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center font-bold">
              <Stethoscope className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Prescription Clinique (Ordonnance Médicale)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Patient : <strong className="text-slate-800 dark:text-slate-200">{patient.patientName}</strong> ({patient.patientAge} ans) • Session {patient.sessionId}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-2xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          
          {/* 1. Working Diagnosis */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Diagnostic Retenu (Working Diagnosis)</span>
            </label>
            <input
              type="text"
              required
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 focus:border-[#0F172A] dark:focus:border-emerald-500 rounded-2xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
            />
          </div>

          {/* 2. Molecules & Dosages */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Pill className="w-3.5 h-3.5 text-indigo-500" />
              <span>Molecules, Posologie & Durée (Formulaire DMP Maroc)</span>
            </label>
            <textarea
              required
              rows={4}
              value={molecules}
              onChange={(e) => setMolecules(e.target.value)}
              placeholder="Ex: Amlodipine 5mg 1 cp/j le matin pendant 1 mois..."
              className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 focus:border-[#0F172A] dark:focus:border-emerald-500 rounded-2xl p-4 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none resize-none font-mono text-xs leading-relaxed transition-all"
            />
          </div>

          {/* 3. Lifestyle Advice */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <HeartHandshake className="w-3.5 h-3.5 text-rose-500" />
              <span>Conseils Hygiéno-Diététiques & Plan de Suivi</span>
            </label>
            <textarea
              rows={3}
              value={advice}
              onChange={(e) => setAdvice(e.target.value)}
              placeholder="Ex: Régime sans sel, carnet d'automesure..."
              className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/80 focus:border-[#0F172A] dark:focus:border-emerald-500 rounded-2xl p-4 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none resize-none text-xs leading-relaxed transition-all"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Poursuivre la consultation
            </button>

            {/* Deep Obsidian Charcoal Button (#0F172A) */}
            <button
              type="submit"
              disabled={isSubmitted}
              className="px-6 py-3 rounded-2xl bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-50 text-white font-bold text-xs shadow-xl shadow-slate-900/20 active:scale-[0.98] transition-all flex items-center gap-2"
            >
              <Send className="w-4 h-4 text-emerald-400" />
              <span>{isSubmitted ? 'Envoi en cours...' : 'Valider & Transmettre l\'Ordonnance ➔'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
