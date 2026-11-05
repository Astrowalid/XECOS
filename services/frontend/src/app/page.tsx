'use client';

import React, { useState } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { VitalsCard } from '@/components/VitalsCard';
import { ChatBox } from '@/components/ChatBox';
import { NewConsultationView } from '@/components/NewConsultationView';
import { PatientProfile, Dialect } from '@/types/clinical';
import { FileText, CheckCircle2 } from 'lucide-react';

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
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showVitalsPanel, setShowVitalsPanel] = useState(true);
  const [selectedCaseId, setSelectedCaseId] = useState<string>('hajja-fatima');
  const [patient, setPatient] = useState<PatientProfile>(defaultPatient);
  const [useLiveBackend, setUseLiveBackend] = useState(false);
  const [backendUrl] = useState('http://localhost:8000/api/v1/chat/message');

  const handleSelectCase = (caseId: string) => {
    setSelectedCaseId(caseId);
    if (caseId === 'hajja-fatima') {
      setPatient(defaultPatient);
    }
  };

  const handleNewConsultation = () => {
    setSelectedCaseId('new');
  };

  const handleSelectDialect = (dialect: Dialect) => {
    setPatient((prev) => ({ ...prev, dialect }));
  };

  return (
    <div className="h-screen w-screen bg-slate-950 text-slate-100 flex overflow-hidden font-sans">
      {/* 1. Claude-Style Left Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        selectedCaseId={selectedCaseId}
        onSelectCase={handleSelectCase}
        onNewConsultation={handleNewConsultation}
        currentDialect={patient.dialect}
        onSelectDialect={handleSelectDialect}
      />

      {/* 2. Main Content Canvas */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
        {/* Fixed Top Header Bar */}
        <Header
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          isSidebarOpen={isSidebarOpen}
          showVitalsPanel={showVitalsPanel}
          onToggleVitalsPanel={() => setShowVitalsPanel(!showVitalsPanel)}
          patientName={selectedCaseId === 'hajja-fatima' ? patient.patientName : 'Nouveau Cas ECOS'}
          useLiveBackend={useLiveBackend}
          onToggleBackendMode={() => setUseLiveBackend(!useLiveBackend)}
        />

        {/* Dynamic Body Content */}
        {selectedCaseId === 'new' ? (
          <NewConsultationView onSelectCase={handleSelectCase} />
        ) : (
          <div className="flex-1 flex overflow-hidden">
            {/* Scrollable / Collapsible Clinical Vitals & Checklist Side Panel */}
            {showVitalsPanel && (
              <div className="w-80 md:w-96 border-r border-slate-800 bg-slate-900/40 overflow-y-auto p-4 space-y-4 shrink-0 hidden lg:block">
                <VitalsCard patient={patient} />

                {/* ECOS Checklist */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-indigo-400" />
                      Grille ECOS (Anamnèse)
                    </h3>
                    <span className="text-[11px] text-slate-400 font-mono">/20 pts</span>
                  </div>

                  <ul className="space-y-2 text-xs text-slate-300">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>Recherche céphalées occipitales</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>Antécédents HTA personnelle</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>Arrêt intempestif du traitement</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-slate-600 shrink-0 mt-0.5" />
                      <span>Écart de régime sans sel</span>
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {/* Conversation Area with Fixed Input and Independent Scroll */}
            <div className="flex-1 h-full min-w-0 overflow-hidden">
              <ChatBox
                patient={patient}
                useLiveBackend={useLiveBackend}
                backendUrl={backendUrl}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
