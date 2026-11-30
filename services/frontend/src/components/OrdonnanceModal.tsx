'use client';

import React, { useState } from 'react';
import { 
  X, 
  Trash2, 
  Plus, 
  Pill, 
  FileText, 
  Send, 
  Sparkles,
  ChevronDown,
  AlertCircle
} from 'lucide-react';
import { PatientProfile, EcosScorecard } from '@/types/clinical';

export interface MedicationItem {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  refills: string;
  instructions: string;
}

const FREQUENCY_OPTIONS = [
  '1x/jour - matin',
  '1x/jour - soir',
  '2x/jour - matin & soir',
  '3x/jour - matin, midi & soir',
  'Toutes les 8 heures',
  'Au coucher',
  'Si besoin / PRN'
];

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
  const [patientQuery, setPatientQuery] = useState(
    patient ? `${patient.patientName} (${patient.patientAge} ans)` : ''
  );
  const [diagnosis, setDiagnosis] = useState(
    'Poussée hypertensive modérée (Grade 2) secondaire à une rupture thérapeutique'
  );

  // Directly editable list of medications with free text inputs
  const [medications, setMedications] = useState<MedicationItem[]>([
    {
      id: 'med-1',
      name: 'Amlodipine',
      dosage: '10mg',
      frequency: '1x/jour - matin',
      duration: '30 jours',
      refills: '0',
      instructions: '1 comprimé le matin au petit-déjeuner. Surveiller tolérance (œdèmes).',
    },
    {
      id: 'med-2',
      name: 'Ramipril',
      dosage: '5mg',
      frequency: '1x/jour - soir',
      duration: '30 jours',
      refills: '0',
      instructions: '1 comprimé le soir au coucher.',
    },
  ]);

  const [notes, setNotes] = useState(
    '- Régime hyposodé strict (< 5g/j) & carnet d\'automesure tensionnelle (règle des 3)\n- Bilan rénal de contrôle (ionogramme, créatininémie) dans 15 jours'
  );
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleAddNewMedication = () => {
    const newMed: MedicationItem = {
      id: `med-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: '',
      dosage: '',
      frequency: '1x/jour - matin',
      duration: '30 jours',
      refills: '0',
      instructions: '',
    };
    setMedications([...medications, newMed]);
  };

  const handleRemoveMedication = (id: string) => {
    setMedications(medications.filter((m) => m.id !== id));
  };

  const handleUpdateMedication = (
    id: string,
    field: keyof MedicationItem,
    value: string
  ) => {
    setMedications(
      medications.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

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
          evaluatorNotes:
            'Excellente anamnèse ciblée. Bonne identification de la rupture thérapeutique et adaptation cohérente de la bithérapie.',
          rubrics: [
            {
              category: 'Anamnèse (Histoire de la maladie)',
              criterion:
                'Exploration de la plainte principale et des céphalées matinales',
              score: 9,
              maxScore: 10,
              feedback:
                'Patient interrogé de manière bienveillante et structurée en Darija.',
            },
            {
              category: 'Anamnèse (Histoire de la maladie)',
              criterion: 'Recherche des facteurs de risque et observance',
              score: 9,
              maxScore: 10,
              feedback:
                'Rupture de traitement bien dépistée et comprise par l’étudiant.',
            },
            {
              category: 'Pharmacologie & Ordonnance',
              criterion: 'Choix de la molécule (Guide DMP Maroc) & Posologie',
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
        alert("✓ Ordonnance soumise avec succès ! Prête pour l'évaluation DMP RAG.");
      }
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 dark:bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0B132B] border border-cyan-100/80 dark:border-slate-800 rounded-2xl w-full max-w-xl md:max-w-2xl shadow-2xl dark:shadow-[0_25px_60px_rgba(0,0,0,0.7)] overflow-y-auto max-h-[92vh] flex flex-col transition-all">
        
        {/* Header - Styled like Prescription popup */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-white dark:bg-[#0B132B]/90">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 flex items-center justify-center border border-cyan-100 dark:border-cyan-800/50">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
                Rédaction de l&apos;Ordonnance Médicale
              </h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                XECOS • DMP Pharmacologie Maroc
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
            title="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          
          {/* 1. Patient */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Patient
            </label>
            <input
              type="text"
              value={patientQuery}
              onChange={(e) => setPatientQuery(e.target.value)}
              placeholder="Nom et âge du patient..."
              className="w-full bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-cyan-500 dark:focus:border-cyan-400 focus:ring-1 focus:ring-cyan-500/20 transition-all shadow-xs"
            />
          </div>

          {/* 2. Diagnosis */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Diagnostic & Hypothèse Clinique
            </label>
            <input
              type="text"
              required
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="Saisissez le diagnostic..."
              className="w-full bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-cyan-500 dark:focus:border-cyan-400 focus:ring-1 focus:ring-cyan-500/20 transition-all shadow-xs"
            />
          </div>

          {/* 3. Prescription - Saisie directe des médicaments */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Médicaments Prescrits
                </h3>
                <p className="text-[11px] text-slate-400">
                  Saisissez directement les molécules, dosages et posologies (évalués selon la DMP)
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddNewMedication}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-50 hover:bg-cyan-100 text-cyan-700 dark:bg-cyan-950/60 dark:hover:bg-cyan-900/60 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter un médicament</span>
              </button>
            </div>

            {medications.length === 0 ? (
              <div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center text-slate-400 text-xs">
                Aucun médicament prescrit. Cliquez sur &ldquo;Ajouter un médicament&rdquo; pour remplir l&apos;ordonnance.
              </div>
            ) : (
              medications.map((med, index) => (
                <div
                  key={med.id}
                  className="border border-slate-200/90 dark:border-slate-700/80 rounded-xl p-4 bg-slate-50/50 dark:bg-slate-900/40 relative space-y-3.5 shadow-2xs hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
                >
                  {/* Top Bar of item: Name input & Remove */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                        <Pill className="w-3.5 h-3.5 text-cyan-500" />
                        <span>Médicament #{index + 1} (DCI ou Nom commercial)</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={med.name}
                        onChange={(e) =>
                          handleUpdateMedication(med.id, 'name', e.target.value)
                        }
                        placeholder="Ex: Amlodipine, Ramipril, Doliprane, Metformine..."
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition-all"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveMedication(med.id)}
                      className="text-slate-400 hover:text-rose-500 p-2 mt-5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      title="Supprimer cette ligne"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Row 1: Dosage & Frequency */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        Dosage
                      </label>
                      <input
                        type="text"
                        value={med.dosage}
                        onChange={(e) =>
                          handleUpdateMedication(med.id, 'dosage', e.target.value)
                        }
                        placeholder="Ex: 5mg, 10mg, 1g..."
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition-all"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        Fréquence / Prise
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={med.frequency}
                          onChange={(e) =>
                            handleUpdateMedication(
                              med.id,
                              'frequency',
                              e.target.value
                            )
                          }
                          placeholder="Ex: 1x/jour le matin"
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Duration & Refills */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        Durée du traitement
                      </label>
                      <input
                        type="text"
                        value={med.duration}
                        onChange={(e) =>
                          handleUpdateMedication(med.id, 'duration', e.target.value)
                        }
                        placeholder="Ex: 30 jours, 3 mois..."
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition-all"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        Renouvelable
                      </label>
                      <input
                        type="text"
                        value={med.refills}
                        onChange={(e) =>
                          handleUpdateMedication(med.id, 'refills', e.target.value)
                        }
                        placeholder="Ex: Non renouvelable, 2 fois..."
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition-all"
                      />
                    </div>
                  </div>

                  {/* Row 3: Instructions */}
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      Consignes spécifiques & Précautions
                    </label>
                    <textarea
                      rows={2}
                      value={med.instructions}
                      onChange={(e) =>
                        handleUpdateMedication(
                          med.id,
                          'instructions',
                          e.target.value
                        )
                      }
                      placeholder="Précautions d'emploi, surveillance des effets secondaires..."
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition-all resize-none leading-relaxed"
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* 4. Notes / Conseils Hygiéno-Diététiques */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mesures Hygiéno-Diététiques & Plan de Suivi
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Régime sans sel, carnet d'automesure, bilan biologique de contrôle..."
              className="w-full bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-cyan-500 dark:focus:border-cyan-400 focus:ring-1 focus:ring-cyan-500/20 transition-all shadow-xs leading-relaxed"
            />
          </div>

          {/* Submit and Actions */}
          <div className="pt-3 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
            >
              Annuler
            </button>

            <button
              type="submit"
              disabled={isSubmitted || medications.length === 0}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white font-medium text-xs sm:text-sm shadow-md shadow-cyan-500/20 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center gap-2"
            >
              <Send className="w-3.5 h-3.5 text-white" />
              <span>{isSubmitted ? 'Envoi en cours...' : 'Valider & Soumettre l\'Ordonnance'}</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
