'use client';

import React, { useState } from 'react';
import { X, UserPlus, Stethoscope, Activity, Languages } from 'lucide-react';
import { PatientProfile, Dialect } from '@/types/clinical';

interface CreateCaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateCase: (profile: PatientProfile, title: string) => void;
}

export const CreateCaseModal: React.FC<CreateCaseModalProps> = ({
  isOpen,
  onClose,
  onCreateCase,
}) => {
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('58');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [hiddenPathology, setHiddenPathology] = useState('');
  const [dialect, setDialect] = useState<Dialect>('darija');
  const [bloodPressure, setBloodPressure] = useState('165/95 mmHg');
  const [heartRate, setHeartRate] = useState('88');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || !chiefComplaint.trim()) return;

    const newSessionId = `session-${Date.now().toString(36)}`;
    const newProfile: PatientProfile = {
      sessionId: newSessionId,
      patientName: patientName.trim(),
      patientAge: parseInt(patientAge, 10) || 58,
      chiefComplaint: chiefComplaint.trim(),
      hiddenPathology: hiddenPathology.trim() || 'À investiguer',
      dialect,
      vitals: {
        bloodPressure: bloodPressure.trim() || '120/80 mmHg',
        heartRate: parseInt(heartRate, 10) || 75,
        temperature: 37.1,
        oxygenSaturation: 98,
      },
    };

    const sessionTitle = `${patientName.trim()} (${patientAge} ans)`;
    onCreateCase(newProfile, sessionTitle);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-lg shadow-xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center border border-slate-700/50">
              <UserPlus className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">Nouveau Cas Clinique ECOS</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Ajouter un patient standardisé personnalisé</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto max-h-[75vh]">
          {/* Patient Name & Age */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Nom du Patient</label>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="ex: Hajja Fatima"
                className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-slate-500 dark:focus:border-cyan-500 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Âge</label>
              <input
                type="number"
                min="1"
                max="110"
                required
                value={patientAge}
                onChange={(e) => setPatientAge(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-slate-500 dark:focus:border-cyan-500 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Chief Complaint */}
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Plainte Principale (Anamnèse)
            </label>
            <textarea
              required
              rows={2}
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
              placeholder="ex: Céphalées occipitales et vertiges rotatoires..."
              className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-slate-500 dark:focus:border-cyan-500 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none resize-none transition-all"
            />
          </div>

          {/* Hidden Pathology */}
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Diagnostic Retenu</span>
              <span className="text-[10px] text-slate-400 font-normal">Pour évaluation</span>
            </label>
            <input
              type="text"
              value={hiddenPathology}
              onChange={(e) => setHiddenPathology(e.target.value)}
              placeholder="ex: Hypertension artérielle décompensée"
              className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-slate-500 dark:focus:border-cyan-500 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
            />
          </div>

          {/* Dialect */}
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-slate-500" />
              <span>Dialecte</span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(['darija', 'tashlhit', 'french', 'english'] as Dialect[]).map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setDialect(d)}
                  className={`text-xs py-1.5 px-2 rounded-lg capitalize font-medium border text-center transition-all active:scale-[0.98] ${
                    dialect === d
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-800 dark:border-slate-200 font-semibold shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Vitals Grid */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Constantes Vitales</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[11px] text-slate-500">Tension Artérielle</span>
                <input
                  type="text"
                  value={bloodPressure}
                  onChange={(e) => setBloodPressure(e.target.value)}
                  placeholder="165/95 mmHg"
                  className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-slate-500"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] text-slate-500">Fréquence Cardiaque</span>
                <input
                  type="number"
                  value={heartRate}
                  onChange={(e) => setHeartRate(e.target.value)}
                  placeholder="88"
                  className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:border-slate-500"
                />
              </div>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 border border-slate-800 dark:border-slate-200 shadow-xs transition-all active:scale-[0.98] flex items-center gap-2"
            >
              <Stethoscope className="w-3.5 h-3.5 text-cyan-400 dark:text-cyan-600" />
              <span>Créer la Station</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
