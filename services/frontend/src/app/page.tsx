'use client';

import React, { useState } from 'react';
import { VitalsCard } from '@/components/VitalsCard';
import { ChatBox } from '@/components/ChatBox';
import { PatientProfile } from '@/types/clinical';
import { Stethoscope, Clock, CheckCircle2, FileText } from 'lucide-react';

const defaultPatient: PatientProfile = {
  sessionId: 'test-session-123',
  patientName: 'Hajja Fatima',
  patientAge: 58,
  chiefComplaint: 'Sda3 f rasi w dwekh (Céphalées occipitales et vertiges)',
  hiddenPathology: 'Hypertension artérielle mal équilibrée (Rupture thérapeutique)',
  dialect: 'darija',
  vitals: {
    bloodPressure: '165/95 mmHg',
    heartRate: 88,
    temperature: 37.1,
    oxygenSaturation: 98,
  },
};

export default function ConsultationPage() {
  const [patient] = useState<PatientProfile>(defaultPatient);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 flex flex-col justify-between">
      <div className="max-w-7xl mx-auto w-full space-y-6">
        {/* Navigation / Header */}
        <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 text-slate-950">
              <Stethoscope className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white">
                  Virtual ECOS <span className="text-emerald-400 font-light">| Sim-Clinique Maroc</span>
                </h1>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  M1: Walking Skeleton
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Plateforme Distribuée de Simulation Clinique Multilingue (Darija / Tashlhit / Français)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3.5 py-1.5 rounded-xl">
              <Clock className="w-4 h-4 text-amber-400" />
              <span className="text-slate-300 font-medium">Chronomètre ECOS:</span>
              <span className="font-mono text-amber-400 font-bold text-sm">11:42</span>
            </div>

            <div className="flex items-center gap-2 bg-emerald-950/40 border border-emerald-800/50 px-3.5 py-1.5 rounded-xl text-emerald-300 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              Station 1 : Cardiologie & Médecine Interne
            </div>
          </div>
        </header>

        {/* Clinical Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Vitals Card & ECOS Checklist */}
          <div className="lg:col-span-5 space-y-6">
            <VitalsCard patient={patient} />

            {/* Clinical Objective Checklist */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-400" />
                  Objectifs d&apos;Anamnèse (Grille ECOS)
                </h3>
                <span className="text-[11px] text-slate-400 font-mono">Barème /20</span>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-300">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Identifier les caractéristiques du mal de tête (siège occipital, intensité).</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Rechercher les antécédents médicaux personnels (HTA connue).</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>Évaluer l&apos;observance médicamenteuse (arrêt intempestif du traitement).</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                  <span>Explorer les facteurs déclenchants hygiéno-diététiques (excès d&apos;apport sodé).</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                  <span>Éliminer les signes de gravité ou complications aiguës (douleur thoracique, déficit moteur).</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column: Streaming Consultation Chat */}
          <div className="lg:col-span-7">
            <ChatBox patient={patient} />
          </div>
        </div>
      </div>

      {/* Footer / Distributed Node Info */}
      <footer className="mt-8 pt-4 border-t border-slate-800/80 text-[11px] text-slate-500 flex flex-col sm:flex-row items-center justify-between max-w-7xl mx-auto w-full gap-2">
        <div>
          <span>Virtual ECOS Distributed Platform</span> • <span>Master IA &amp; Systèmes Distribués</span>
        </div>
        <div className="flex items-center gap-4 font-mono text-[10px] text-slate-400">
          <span>Frontend: Next.js 14 (:3000)</span>
          <span>Gateway: nginx_gateway (:80)</span>
          <span>Backend: web_api_1 (:8000)</span>
          <span>State: redis_state (:6379)</span>
        </div>
      </footer>
    </main>
  );
}
