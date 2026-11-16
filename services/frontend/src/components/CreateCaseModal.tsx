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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0B132B] border border-cyan-100/70 dark:border-slate-800 rounded-[28px] w-full max-w-lg shadow-[0_20px_50px_rgba(8,145,178,0.12)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-cyan-50/40 dark:bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center font-bold ring-1 ring-cyan-500/20">
              <UserPlus className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Nouveau Cas Clinique ECOS</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Ajouter un patient standardisé personnalisé</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-2xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[75vh]">
          {/* Patient Name & Age */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Nom du Patient</label>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="ex: Hajja Fatima"
                className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-cyan-600 dark:focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 rounded-2xl px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Âge</label>
              <input
                type="number"
                min="1"
                max="110"
                required
                value={patientAge}
                onChange={(e) => setPatientAge(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-cyan-600 dark:focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 rounded-2xl px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Chief Complaint */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Plainte Principale (Anamnèse)
            </label>
            <textarea
              required
              rows={2}
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
              placeholder="ex: Céphalées occipitales et vertiges rotatoires..."
              className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-cyan-600 dark:focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 rounded-2xl px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none resize-none transition-all"
            />
          </div>

          {/* Hidden Pathology */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Diagnostic Retenu</span>
              <span className="text-[10px] text-slate-400 font-normal">Pour évaluation</span>
            </label>
            <input
              type="text"
              value={hiddenPathology}
              onChange={(e) => setHiddenPathology(e.target.value)}
              placeholder="ex: Hypertension artérielle décompensée"
              className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-cyan-600 dark:focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 rounded-2xl px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none transition-all"
            />
          </div>

          {/* Dialect */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Dialecte</span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(['darija', 'tashlhit', 'french', 'english'] as Dialect[]).map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setDialect(d)}
                  className={`text-xs py-2 px-2 rounded-2xl capitalize font-semibold border text-center transition-all cursor-pointer ${
                    dialect === d
                      ? 'bg-[#0F172A] text-white border-slate-700 shadow-sm ring-1 ring-cyan-500/20'
                      : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Vitals Grid */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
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
                  className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-cyan-600 dark:focus:border-cyan-400 rounded-2xl px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-mono focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] text-slate-500">Fréquence Cardiaque</span>
                <input
                  type="number"
                  value={heartRate}
                  onChange={(e) => setHeartRate(e.target.value)}
                  placeholder="88"
                  className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-cyan-600 dark:focus:border-cyan-400 rounded-2xl px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 font-mono focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800/80">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-2xl text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-2xl text-xs font-bold bg-[#0F172A] hover:bg-[#1E293B] text-white shadow-xl shadow-cyan-950/20 transition-all flex items-center gap-2 ring-1 ring-cyan-500/30 cursor-pointer"
            >
              <Stethoscope className="w-4 h-4 text-cyan-400" />
              <span>Créer la Station</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
