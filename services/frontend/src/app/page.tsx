'use client';

import React, { useState } from 'react';
import { Sidebar, SidebarSessionItem } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { VitalsCard } from '@/components/VitalsCard';
import { ChatBox } from '@/components/ChatBox';
import { NewConsultationView, PresetPatient, presetPatients } from '@/components/NewConsultationView';
import { CreateCaseModal } from '@/components/CreateCaseModal';
import { ConsultationSession, PatientProfile, Dialect } from '@/types/clinical';
import { FileText, CheckCircle2 } from 'lucide-react';

const initialHajjaFatima: PatientProfile = {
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

const initialSessions: ConsultationSession[] = [
  {
    id: 'hajja-fatima',
    title: 'Hajja Fatima (58 ans)',
    patient: initialHajjaFatima,
    messages: [
      {
        id: 'init-1',
        role: 'patient',
        content: 'Salam a si l\'tbib. Rasi kayderni men lor bzaf w melli kanoud kan7ess b dwekh...',
        timestamp: '10:00',
      },
    ],
    createdAt: '10:00',
  },
];

export default function ConsultationPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showVitalsPanel, setShowVitalsPanel] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [useLiveBackend, setUseLiveBackend] = useState(false);
  const [backendUrl] = useState('http://localhost:8000/api/v1/chat/message');

  const [sessions, setSessions] = useState<ConsultationSession[]>(initialSessions);
  const [currentSessionId, setCurrentSessionId] = useState<string>('hajja-fatima');

  // Find active session
  const activeSession = sessions.find((s) => s.id === currentSessionId);

  // Map sessions for sidebar
  const sidebarSessions: SidebarSessionItem[] = sessions.map((s) => ({
    id: s.id,
    title: s.title,
    patientName: s.patient.patientName,
    patientAge: s.patient.patientAge,
    dialect: s.patient.dialect,
    chiefComplaint: s.patient.chiefComplaint,
  }));

  // Handlers
  const handleSelectSession = (sessionId: string) => {
    setCurrentSessionId(sessionId);
  };

  const handleNewConsultation = () => {
    setCurrentSessionId('new');
  };

  const handleDeleteSession = (sessionId: string) => {
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== sessionId);
      if (currentSessionId === sessionId) {
        setCurrentSessionId(filtered.length > 0 ? filtered[0].id : 'new');
      }
      return filtered;
    });
  };

  const handleStartPreset = (preset: PresetPatient) => {
    const newSessionId = `session-${preset.id}-${Date.now().toString(36)}`;
    const newProfile: PatientProfile = {
      sessionId: newSessionId,
      patientName: preset.name,
      patientAge: preset.age,
      chiefComplaint: preset.complaint,
      hiddenPathology: preset.pathology,
      dialect: preset.dialect,
      vitals: preset.vitals,
    };

    const newSession: ConsultationSession = {
      id: newSessionId,
      title: `${preset.name} (${preset.age} ans)`,
      patient: newProfile,
      messages: [
        {
          id: `msg-${Date.now()}`,
          role: 'patient',
          content: `Salam a si l'tbib. ${preset.complaint}...`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setSessions((prev) => [newSession, ...prev]);
    setCurrentSessionId(newSessionId);
  };

  const handleCreateCustomCase = (profile: PatientProfile, title: string) => {
    const newSession: ConsultationSession = {
      id: profile.sessionId,
      title,
      patient: profile,
      messages: [
        {
          id: `msg-${Date.now()}`,
          role: 'patient',
          content: `Salam a si l'tbib. ${profile.chiefComplaint}...`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setSessions((prev) => [newSession, ...prev]);
    setCurrentSessionId(profile.sessionId);
  };

  const handleSelectDialect = (dialect: Dialect) => {
    if (!activeSession) return;
    setSessions((prev) =>
      prev.map((s) =>
        s.id === currentSessionId
          ? { ...s, patient: { ...s.patient, dialect } }
          : s
      )
    );
  };

  return (
    <div className="h-screen w-screen bg-slate-950 text-slate-100 flex overflow-hidden font-sans select-none">
      {/* 1. Claude-Style Sidebar with Dynamic Consultation Buttons */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        sessions={sidebarSessions}
        currentSessionId={currentSessionId}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        onNewConsultation={handleNewConsultation}
        onOpenCreateModal={() => setIsCreateModalOpen(true)}
        currentDialect={activeSession ? activeSession.patient.dialect : 'darija'}
        onSelectDialect={handleSelectDialect}
      />

      {/* 2. Main Workspace */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
        {/* Fixed Top Header */}
        <Header
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          isSidebarOpen={isSidebarOpen}
          showVitalsPanel={showVitalsPanel}
          onToggleVitalsPanel={() => setShowVitalsPanel(!showVitalsPanel)}
          patientName={activeSession ? activeSession.patient.patientName : 'Nouvelle Consultation'}
          useLiveBackend={useLiveBackend}
          onToggleBackendMode={() => setUseLiveBackend(!useLiveBackend)}
        />

        {/* Dynamic Body */}
        {currentSessionId === 'new' || !activeSession ? (
          <NewConsultationView
            onStartPreset={handleStartPreset}
            onOpenCreateModal={() => setIsCreateModalOpen(true)}
          />
        ) : (
          <div className="flex-1 flex overflow-hidden">
            {/* Collapsible / Scrollable Dossier Clinique */}
            {showVitalsPanel && (
              <div className="w-80 md:w-96 border-r border-slate-800 bg-slate-900/40 overflow-y-auto p-4 space-y-4 shrink-0 hidden lg:block">
                <VitalsCard patient={activeSession.patient} />

                {/* ECOS History-Taking Checklist */}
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
                key={activeSession.id}
                patient={activeSession.patient}
                useLiveBackend={useLiveBackend}
                backendUrl={backendUrl}
              />
            </div>
          </div>
        )}
      </div>

      {/* 3. Create Case Modal (Opens from "+ Ajouter un Patient Personnalisé") */}
      <CreateCaseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateCase={handleCreateCustomCase}
      />
    </div>
  );
}
