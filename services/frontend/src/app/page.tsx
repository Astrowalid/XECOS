'use client';

import React, { useState, useEffect } from 'react';
import { Sidebar, SidebarSessionItem } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { DoorBriefingView } from '@/components/DoorBriefingView';
import { PatientIdentityPanel } from '@/components/PatientIdentityPanel';
import { ConsultationStream } from '@/components/ConsultationStream';
import { ScratchpadPanel } from '@/components/ScratchpadPanel';
import { OrdonnanceModal } from '@/components/OrdonnanceModal';
import { TimeUpModal } from '@/components/TimeUpModal';
import { NewConsultationView, PresetPatient } from '@/components/NewConsultationView';
import { CreateCaseModal } from '@/components/CreateCaseModal';
import { ScorecardModal } from '@/components/ScorecardModal';
import { ConsultationSession, PatientProfile, Dialect, StationView, EcosScorecard } from '@/types/clinical';

const initialHajjaFatima: PatientProfile = {
  sessionId: 'test-session-123',
  patientName: 'Hajja Fatima',
  patientAge: 58,
  chiefComplaint: 'Sda3 f rasi w dwekh (Céphalées occipitales et vertiges rotatoires)',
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
        content: 'Salam a si l\'tbib. Rasi kayderni men lor bzaf w melli kanoud kan7ess b dwekh kbira...',
        timestamp: '08:00',
      },
    ],
    createdAt: '08:00',
  },
];

export default function ClinicalStationPage() {
  const [stationView, setStationView] = useState<StationView>('door'); // Default to Page 1: "Briefing"
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isOrdonnanceOpen, setIsOrdonnanceOpen] = useState(false);
  const [isTimeUpModalOpen, setIsTimeUpModalOpen] = useState(false);
  const [isScorecardOpen, setIsScorecardOpen] = useState(false);
  const [activeScorecard, setActiveScorecard] = useState<EcosScorecard | null>(null);
  const [useLiveBackend, setUseLiveBackend] = useState(true);
  const [backendUrl] = useState(
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost/api/v1/chat/message'
  );

  // ECOS Station 8-minute timer (480 seconds)
  const [timerSeconds, setTimerSeconds] = useState(480);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  const [sessions, setSessions] = useState<ConsultationSession[]>(initialSessions);
  const [currentSessionId, setCurrentSessionId] = useState<string>('hajja-fatima');

  // Timer countdown hook with automatic Pop-up when timer ends
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            setIsTimeUpModalOpen(true); // Automatic pop-up when timer ends!
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, timerSeconds]);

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
  const handleEnterRoom = () => {
    setStationView('room');
    setIsTimerRunning(true);
  };

  const handleReturnToDoor = () => {
    setStationView('door');
  };

  const handleSelectSession = (sessionId: string) => {
    setCurrentSessionId(sessionId);
    setStationView('door'); // Return to Briefing for newly selected session
    setTimerSeconds(480);
    setIsTimerRunning(false);
    setIsTimeUpModalOpen(false);
  };

  const handleNewConsultation = () => {
    setCurrentSessionId('new');
    setStationView('door');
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
          content: preset.dialect === 'french'
            ? `Bonjour Docteur. ${preset.complaint}...`
            : `Salam a si l'tbib. ${preset.complaint}...`,
          timestamp: '08:00',
        },
      ],
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setSessions((prev) => [newSession, ...prev]);
    setCurrentSessionId(newSessionId);
    setStationView('door');
    setTimerSeconds(480);
    setIsTimerRunning(false);
    setIsTimeUpModalOpen(false);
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
          content: profile.dialect === 'french'
            ? `Bonjour Docteur. ${profile.chiefComplaint}...`
            : `Salam a si l'tbib. ${profile.chiefComplaint}...`,
          timestamp: '08:00',
        },
      ],
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setSessions((prev) => [newSession, ...prev]);
    setCurrentSessionId(profile.sessionId);
    setStationView('door');
    setTimerSeconds(480);
    setIsTimerRunning(false);
    setIsTimeUpModalOpen(false);
  };

  const handleUpdateDialect = (dialect: Dialect) => {
    if (!activeSession) return;
    setSessions((prev) =>
      prev.map((s) =>
        s.id === currentSessionId
          ? { ...s, patient: { ...s.patient, dialect } }
          : s
      )
    );
  };

  const handleAddExtraTime = (extraSeconds: number) => {
    setTimerSeconds((prev) => prev + extraSeconds);
    setIsTimerRunning(true);
    setIsTimeUpModalOpen(false);
  };

  return (
    <div className="h-screen w-screen flex overflow-hidden font-sans select-none transition-colors duration-300 bg-gradient-to-br from-[#ECFEFF] via-[#F8FAFC] to-[#EFF6FF] dark:from-[#060D17] dark:via-[#0B132B] dark:to-[#0F172A] text-slate-800 dark:text-slate-100">
      
      {/* 1. Collapsible Sidebar */}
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
        onSelectDialect={handleUpdateDialect}
      />

      {/* 2. Main Workspace */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
        
        {/* Persistent Top Header with Theme Switcher, Timer and View Nav ("Briefing" / "Dans la Salle") */}
        <Header
          currentView={stationView}
          onChangeView={setStationView}
          patientName={activeSession ? activeSession.patient.patientName : 'Nouvelle Station'}
          timerSeconds={timerSeconds}
          isTimerRunning={isTimerRunning}
          useLiveBackend={useLiveBackend}
          onToggleBackendMode={() => setUseLiveBackend(!useLiveBackend)}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          isSidebarOpen={isSidebarOpen}
          onTimerClick={() => {
            if (timerSeconds === 0) {
              setIsTimeUpModalOpen(true);
            }
          }}
        />

        {/* Dynamic Station Body */}
        {currentSessionId === 'new' || !activeSession ? (
          <NewConsultationView
            onStartPreset={handleStartPreset}
            onOpenCreateModal={() => setIsCreateModalOpen(true)}
          />
        ) : stationView === 'door' ? (
          /* Milestone 1 Page 1: "Briefing" (Pas de Porte) */
          <DoorBriefingView
            patient={activeSession.patient}
            onEnterRoom={handleEnterRoom}
          />
        ) : (
          /* Milestone 1 Page 2: "Dans la Salle" (3-Zone Suite: Left 25%, Center 50%, Right 25%) */
          <div className="flex-1 flex flex-col lg:flex-row h-full min-w-0 overflow-hidden">
            
            {/* Zone 1: Left (25%) - Patient identity, live vitals monitor, Darija badge */}
            <div className="w-full lg:w-1/4 h-auto lg:h-full shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-800/90 overflow-y-auto">
              <PatientIdentityPanel
                patient={activeSession.patient}
                onReturnToDoor={handleReturnToDoor}
                onSelectDialect={handleUpdateDialect}
              />
            </div>

            {/* Zone 2: Center (50%) - Speech transcript stream with real-time SSE tokens, soft pill message bubbles, Darija/French switch, rounded-full input */}
            <div className="w-full lg:w-1/2 h-full min-w-0 flex flex-col overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-800/90">
              <ConsultationStream
                key={`${activeSession.id}-${activeSession.patient.dialect}`}
                patient={activeSession.patient}
                useLiveBackend={useLiveBackend}
                backendUrl={backendUrl}
                onUpdateDialect={handleUpdateDialect}
              />
            </div>

            {/* Zone 3: Right (25%) - "Brouillon d'Examen" auto-saving scratchpad with button [ Rédiger l'Ordonnance ➔ ] */}
            <div className="w-full lg:w-1/4 h-auto lg:h-full shrink-0 overflow-y-auto">
              <ScratchpadPanel
                onOpenOrdonnance={() => setIsOrdonnanceOpen(true)}
              />
            </div>

          </div>
        )}

      </div>

      {/* 3. Create Case Modal */}
      <CreateCaseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateCase={handleCreateCustomCase}
      />

      {/* 4. Ordonnance Modal */}
      {activeSession && (
        <OrdonnanceModal
          isOpen={isOrdonnanceOpen}
          onClose={() => setIsOrdonnanceOpen(false)}
          patient={activeSession.patient}
          onViewScorecard={(scorecard) => {
            setActiveScorecard(scorecard);
            setIsScorecardOpen(true);
          }}
        />
      )}

      {/* 5. Pop-up Modal when 8:00 Timer Ends */}
      {activeSession && (
        <TimeUpModal
          isOpen={isTimeUpModalOpen}
          onClose={() => setIsTimeUpModalOpen(false)}
          onOpenOrdonnance={() => setIsOrdonnanceOpen(true)}
          onAddExtraTime={handleAddExtraTime}
          patient={activeSession.patient}
        />
      )}

      {/* 6. Scorecard Modal (M2 Dev 1 Task 1.3) */}
      <ScorecardModal
        isOpen={isScorecardOpen}
        onClose={() => setIsScorecardOpen(false)}
        scorecard={activeScorecard}
        onRestartStation={() => {
          setStationView('door');
          setTimerSeconds(480);
          setIsTimerRunning(false);
        }}
      />

    </div>
  );
}
