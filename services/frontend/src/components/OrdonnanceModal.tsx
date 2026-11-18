'use client';

import React, { useState } from 'react';
import { 
  X, 
  Search, 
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

const COMMON_MEDICATIONS = [
  'Amlodipine 5mg',
  'Amlodipine 10mg',
  'Ramipril 5mg',
  'Ramipril 10mg',
  'Metformine 1000mg',
  'Atorvastatine 20mg',
  'Bisoprolol 2.5mg',
  'Paracétamol 1g',
  'Losartan 50mg',
  'Hydrochlorothiazide 25mg',
  'Oméprazole 20mg',
  'Amoxicilline 1g',
];

const FREQUENCY_OPTIONS = [
  'Once daily (1x/jour - matin)',
  'Twice daily (2x/jour - matin & soir)',
  'Three times daily (3x/jour)',
  'Every 8 hours',
  'At bedtime (1x/jour - coucher)',
  'As needed (Si besoin / PRN)',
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
  // Form fields matching the target UI design
  const [patientQuery, setPatientQuery] = useState(
    patient ? `${patient.patientName} (${patient.patientAge} ans)` : ''
  );
  const [diagnosis, setDiagnosis] = useState(
    'Poussée hypertensive modérée (Grade 2) secondaire à une rupture thérapeutique'
  );
  
  const [medicationSearch, setMedicationSearch] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const [medications, setMedications] = useState<MedicationItem[]>([
    {
      id: 'med-1',
      name: 'Amlodipine',
      dosage: '10mg',
      frequency: 'Once daily',
      duration: '30 days',
      refills: '0',
      instructions: '1 comprimé le matin au petit-déjeuner. Surveiller la tolérance (œdèmes des chevilles).',
    },
    {
      id: 'med-2',
      name: 'Ramipril',
      dosage: '5mg',
      frequency: 'Once daily',
      duration: '30 days',
      refills: '0',
      instructions: '1 comprimé le soir au coucher.',
    },
  ]);

  const [notes, setNotes] = useState(
    '- Régime hyposodé strict (< 5g/j) & carnet d\'automesure tensionnelle (règle des 3)\n- Bilan rénal de contrôle (ionogramme, créatininémie) dans 15 jours'
  );
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleAddMedication = (medName: string) => {
    const newMed: MedicationItem = {
      id: `med-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: medName,
      dosage: medName.includes(' ') ? medName.split(' ')[1] : '10mg',
      frequency: 'Once daily',
      duration: '30 days',
      refills: '0',
      instructions: '',
    };
    setMedications([...medications, newMed]);
    setMedicationSearch('');
    setIsSearchOpen(false);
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

  const filteredMeds = COMMON_MEDICATIONS.filter((m) =>
    m.toLowerCase().includes(medicationSearch.toLowerCase())
  );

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
              score: 5,
              maxScore: 5,
              feedback: 'Très bonne caractérisation de la céphalée en casque.',
            },
            {
              category: 'Anamnèse (Observance)',
              criterion:
                "Recherche de l'interruption du traitement antihypertenseur",
              score: 5,
              maxScore: 5,
              feedback:
                "Interruption liée au jeûne/rupture d'approvisionnement bien mise en évidence.",
            },
            {
              category: 'Pharmacologie & Ordonnance',
              criterion:
                'Choix de la bithérapie synergique (Amlodipine + IEC/ARA2)',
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
      <div className="bg-white dark:bg-[#0B132B] border border-cyan-100/80 dark:border-slate-800 rounded-2xl w-full max-w-xl md:max-w-2xl shadow-2xl dark:shadow-[0_25px_60px_rgba(0,0,0,0.7)] overflow-hidden flex flex-col max-h-[92vh] transition-all">
        
        {/* Header - Styled like New Prescription popup */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-white dark:bg-[#0B132B]/90">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 flex items-center justify-center border border-cyan-100 dark:border-cyan-800/50">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 tracking-tight">
                New Prescription
              </h2>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Ordonnance médicale • DMP Pharmacologie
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

        {/* Form Body - Scrollable content matching picture layout */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          
          {/* 1. Patient */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Patient
            </label>
            <div className="relative">
              <input
                type="text"
                value={patientQuery}
                onChange={(e) => setPatientQuery(e.target.value)}
                placeholder="Search patients..."
                className="w-full bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 pr-10 text-xs sm:text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-cyan-500 dark:focus:border-cyan-400 focus:ring-1 focus:ring-cyan-500/20 transition-all shadow-xs"
              />
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 2. Diagnosis */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Diagnosis
            </label>
            <input
              type="text"
              required
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="Enter diagnosis"
              className="w-full bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-cyan-500 dark:focus:border-cyan-400 focus:ring-1 focus:ring-cyan-500/20 transition-all shadow-xs"
            />
          </div>

          {/* 3. Add Medications */}
          <div className="space-y-1.5 relative">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Add Medications</span>
              <span className="text-[11px] text-cyan-600 dark:text-cyan-400 font-normal">
                {medications.length} médicament(s) sélectionné(s)
              </span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={medicationSearch}
                onChange={(e) => {
                  setMedicationSearch(e.target.value);
                  setIsSearchOpen(true);
                }}
                onFocus={() => setIsSearchOpen(true)}
                placeholder="Search medications..."
                className="w-full bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 pr-10 text-xs sm:text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-cyan-500 dark:focus:border-cyan-400 focus:ring-1 focus:ring-cyan-500/20 transition-all shadow-xs"
              />
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Quick Suggestions Dropdown */}
            {isSearchOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 z-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg p-1.5 max-h-48 overflow-y-auto">
                {filteredMeds.length > 0 ? (
                  filteredMeds.map((med) => (
                    <button
                      key={med}
                      type="button"
                      onClick={() => handleAddMedication(med)}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs sm:text-sm text-slate-700 dark:text-slate-300 hover:bg-cyan-50 dark:hover:bg-cyan-950/50 hover:text-cyan-700 dark:hover:text-cyan-300 flex items-center justify-between transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Pill className="w-3.5 h-3.5 text-cyan-500" />
                        {med}
                      </span>
                      <Plus className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  ))
                ) : (
                  <div className="px-3 py-2 text-xs text-slate-400 flex items-center justify-between">
                    <span>Aucun résultat prédéfini</span>
                    {medicationSearch.trim() && (
                      <button
                        type="button"
                        onClick={() => handleAddMedication(medicationSearch.trim())}
                        className="text-cyan-600 dark:text-cyan-400 hover:underline font-medium"
                      >
                        Ajouter &ldquo;{medicationSearch}&rdquo;
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 4. Selected Medications */}
          <div className="space-y-3 pt-1">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Selected Medications
            </h3>

            {medications.length === 0 ? (
              <div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center text-slate-400 text-xs">
                Aucun médicament sélectionné. Utilisez la barre de recherche ci-dessus pour ajouter des molécules.
              </div>
            ) : (
              medications.map((med) => (
                <div
                  key={med.id}
                  className="border border-slate-200/90 dark:border-slate-700/80 rounded-xl p-4 bg-slate-50/50 dark:bg-slate-900/40 relative space-y-3.5 shadow-2xs hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
                >
                  {/* Card Title & Close Button */}
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
                      {med.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMedication(med.id)}
                      className="text-slate-400 hover:text-rose-500 p-1 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      title="Supprimer ce médicament"
                    >
                      <X className="w-4 h-4" />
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
                        placeholder="e.g. 10mg"
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition-all"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        Frequency
                      </label>
                      <div className="relative">
                        <select
                          value={med.frequency}
                          onChange={(e) =>
                            handleUpdateMedication(
                              med.id,
                              'frequency',
                              e.target.value
                            )
                          }
                          className="w-full appearance-none bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 pr-8 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition-all cursor-pointer"
                        >
                          {FREQUENCY_OPTIONS.map((f) => (
                            <option key={f} value={f.split(' ')[0]}>
                              {f}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Duration & Refills */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        Duration
                      </label>
                      <input
                        type="text"
                        value={med.duration}
                        onChange={(e) =>
                          handleUpdateMedication(med.id, 'duration', e.target.value)
                        }
                        placeholder="30 days"
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition-all"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        Refills
                      </label>
                      <input
                        type="text"
                        value={med.refills}
                        onChange={(e) =>
                          handleUpdateMedication(med.id, 'refills', e.target.value)
                        }
                        placeholder="0"
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition-all"
                      />
                    </div>
                  </div>

                  {/* Row 3: Instructions */}
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      Instructions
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
                      placeholder="Special instructions for this medication"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 transition-all resize-none leading-relaxed"
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* 5. Notes / Conseils Hygiéno-Diététiques */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Clinical notes, lifestyle advice, follow-up recommendations..."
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
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitted || medications.length === 0}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white font-medium text-xs sm:text-sm shadow-md shadow-cyan-500/20 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center gap-2"
            >
              <Send className="w-3.5 h-3.5 text-white" />
              <span>{isSubmitted ? 'Submitting...' : 'Save & Submit Prescription'}</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
