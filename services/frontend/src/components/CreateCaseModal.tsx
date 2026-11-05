'use client';

import React, { useState } from 'react';
import { X, UserPlus, Stethoscope, Activity, Heart, ShieldCheck } from 'lucide-react';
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
  const [patientAge, setPatientAge] = useState('50');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [hiddenPathology, setHiddenPathology] = useState('');
  const [dialect, setDialect] = useState<Dialect>('darija');
  const [bloodPressure, setBloodPressure] = useState('130/80 mmHg');
  const [heartRate, setHeartRate] = useState('78');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || !chiefComplaint.trim()) return;

    const newSessionId = `session-${Date.now().toString(36)}`;
    const newProfile: PatientProfile = {
      sessionId: newSessionId,
      patientName: patientName.trim(),
      patientAge: parseInt(patientAge, 10) || 50,
      chiefComplaint: chiefComplaint.trim(),
      hiddenPathology: hiddenPathology.trim() || 'À investiguer',
      dialect,
      vitals: {
        bloodPressure: bloodPressure.trim() || '120/80 mmHg',
        heartRate: parseInt(heartRate, 10) || 75,
        temperature: 37.0,
        oxygenSaturation: 98,
      },
    };

    const sessionTitle = `${patientName.trim()} (${patientAge} ans)`;
    onCreateCase(newProfile, sessionTitle);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Nouveau Cas Clinique ECOS</h3>
              <p className="text-xs text-slate-400">Ajouter un nouveau patient standardisé dans la barre latérale</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[75vh]">
          {/* Patient Name & Age */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Nom du Patient</label>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="ex: Si Mohammed Benali"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Âge</label>
              <input
                type="number"
                min="1"
                max="110"
                required
                value={patientAge}
                onChange={(e) => setPatientAge(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Chief Complaint */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              Motif de Consultation / Plainte Principale (Anamnèse)
            </label>
            <textarea
              required
              rows={2}
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
              placeholder="ex: Kayderni kerchi men lba7 w rani kandokh (Douleurs abdominales et nausées)"
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none resize-none"
            />
          </div>

          {/* Hidden Pathology */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span>Diagnostic / Pathologie Cachée</span>
              <span className="text-[10px] text-slate-500 font-normal">Optionnel (pour l&apos;évaluation)</span>
            </label>
            <input
              type="text"
              value={hiddenPathology}
              onChange={(e) => setHiddenPathology(e.target.value)}
              placeholder="ex: Ulcère gastroduodénal / Gastro-entérite aiguë"
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none"
            />
          </div>

          {/* Dialect */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              Dialecte de Consultation
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(['darija', 'tashlhit', 'french', 'english'] as Dialect[]).map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setDialect(d)}
                  className={`text-xs py-2 px-2 rounded-xl capitalize font-medium border text-center transition-all ${
                    dialect === d
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Vitals Grid */}
          <div className="pt-2 border-t border-slate-800/80">
            <label className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              Constantes Vitales Initiales
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[11px] text-slate-400">Tension Artérielle</span>
                <input
                  type="text"
                  value={bloodPressure}
                  onChange={(e) => setBloodPressure(e.target.value)}
                  placeholder="130/80 mmHg"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] text-slate-400">Fréquence Cardiaque</span>
                <input
                  type="number"
                  value={heartRate}
                  onChange={(e) => setHeartRate(e.target.value)}
                  placeholder="78"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="pt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-950/50 transition-all flex items-center gap-2"
            >
              <Stethoscope className="w-4 h-4" />
              <span>Créer et Ajouter à la Barre Latérale</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
