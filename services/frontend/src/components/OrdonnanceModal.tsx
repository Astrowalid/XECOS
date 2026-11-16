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
import { PatientProfile, EcosScorecard } from '@/types/clinical';

interface OrdonnanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient: PatientProfile;
  onViewScorecard?: (scorecard: EcosScorecard) => void;
}

export const OrdonnanceModal: React.FC<OrdonnanceModalProps> = ({
  isOpen,
  onClose,
  patient,
  onViewScorecard,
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
      setIsSubmitted(false);
      onClose();

      if (onViewScorecard) {
        const mockScorecard: EcosScorecard = {
          sessionId: patient.sessionId || 'session-current',
          patientName: patient.patientName,
          studentId: 'EXT-2026-MED',
          historyTakingScore: 18,
          pharmacologicalScore: 17,
          totalScore: 35,
          percentage: 87.5,
          status: 'EVALUATED',
          evaluatorNotes: 'Excellente anamnèse ciblée. Bonne identification de la rupture thérapeutique et adaptation cohérente de la bithérapie.',
          rubrics: [
            {
              category: 'Anamnèse (Histoire de la maladie)',
              criterion: 'Exploration de la plainte principale et des céphalées matinales',
              score: 5,
              maxScore: 5,
              feedback: 'Très bonne caractérisation de la céphalée en casque.',
            },
            {
              category: 'Anamnèse (Observance)',
              criterion: 'Recherche de l\'interruption du traitement antihypertenseur',
              score: 5,
              maxScore: 5,
              feedback: 'Interruption liée au jeûne/rupture d\'approvisionnement bien mise en évidence.',
            },
            {
              category: 'Pharmacologie & Ordonnance',
              criterion: 'Choix de la bithérapie synergique (Amlodipine + IEC/ARA2)',
              score: 9,
              maxScore: 10,
              feedback: 'Prescription conforme aux recommandations ESH/SMC 2024.',
            },
            {
              category: 'Pharmacologie & Mesures Hygiéno-Diététiques',
              criterion: 'Conseils diététiques (sel) et carnet d\'automesure',
              score: 8,
              maxScore: 10,
              feedback: 'Règle des 3 et consignes diététiques claires fournies.',
            },
          ],
        };
        onViewScorecard(mockScorecard);
      } else {
        alert("✓ Ordonnance soumise avec succès ! Prête pour l'évaluation DMP RAG (Milestone 3).");
      }
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center border border-slate-700/50">
              <Stethoscope className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                Prescription Clinique (Ordonnance Médicale)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Patient : <strong className="text-slate-800 dark:text-slate-200">{patient.patientName}</strong> ({patient.patientAge} ans) • Session {patient.sessionId}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
          
          {/* 1. Working Diagnosis */}
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Diagnostic Retenu (Working Diagnosis)</span>
            </label>
            <input
              type="text"
              required
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-slate-500 dark:focus:border-emerald-500 rounded-lg px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
            />
          </div>

          {/* 2. Molecules & Dosages */}
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Pill className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
              <span>Molecules, Posologie & Durée (Formulaire DMP Maroc)</span>
            </label>
            <textarea
              required
              rows={4}
              value={molecules}
              onChange={(e) => setMolecules(e.target.value)}
              placeholder="Ex: Amlodipine 5mg 1 cp/j le matin pendant 1 mois..."
              className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-slate-500 dark:focus:border-emerald-500 rounded-lg px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none resize-none font-mono text-xs leading-relaxed transition-all"
            />
          </div>

          {/* 3. Lifestyle Advice */}
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <HeartHandshake className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
              <span>Conseils Hygiéno-Diététiques & Plan de Suivi</span>
            </label>
            <textarea
              rows={3}
              value={advice}
              onChange={(e) => setAdvice(e.target.value)}
              placeholder="Ex: Régime sans sel, carnet d'automesure..."
              className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-slate-500 dark:focus:border-emerald-500 rounded-lg px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none resize-none text-xs leading-relaxed transition-all"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Poursuivre la consultation
            </button>

            {/* Swiss minimal tactile button */}
            <button
              type="submit"
              disabled={isSubmitted}
              className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-medium border border-slate-800 dark:border-slate-200 shadow-xs flex items-center gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
              <span>{isSubmitted ? 'Envoi en cours...' : 'Valider & Transmettre l\'Ordonnance ➔'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
