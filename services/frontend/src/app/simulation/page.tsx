'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { DoorBriefingView } from '@/components/DoorBriefingView';
import { ConsultationStream } from '@/components/ConsultationStream';
import { ScratchpadPanel } from '@/components/ScratchpadPanel';
import { OrdonnanceModal } from '@/components/OrdonnanceModal';
import { TimeUpModal } from '@/components/TimeUpModal';
import { ScorecardModal } from '@/components/ScorecardModal';
import { ConsultationSession, PatientProfile, Dialect, StationView, EcosScorecard } from '@/types/clinical';
import { Scenario } from '@/types/auth';
import { useAuth } from '@/context/AuthContext';

const defaultHajjaFatima: PatientProfile = {
  sessionId: 'test-session-123',
  patientName: 'Hajja Fatima',
  patientAge: 58,
  chiefComplaint: 'Sda3 f rasi w dwekh (Céphalées occipitales et vertiges rotatoires)',
  hiddenPathology: 'Hypertension artérielle mal équilibrée (Rupture thérapeutique)',
  dialect: 'darija',
  vitals: {
    bloodPressure: '175/105 mmHg',
    heartRate: 88,
    temperature: 36.8,
    oxygenSaturation: 98,
    bloodSugar: '1.42 g/L',
    respiratoryRate: 18,
  },
};

export default function ClinicalStationPage() {
  const router = useRouter();
  const { user, token, isLoading: authLoading } = useAuth();
  const [stationView, setStationView] = useState<StationView>('door');
  const [scenarioTitle, setScenarioTitle] = useState('Station 01 — Céphalées et vertiges');
  const [patient, setPatient] = useState<PatientProfile>(defaultHajjaFatima);

  // Authentication check: redirect to /login if user is not authenticated
  useEffect(() => {
    if (!authLoading && !token && !user) {
      router.push('/login?redirect=/simulation');
    }
  }, [authLoading, token, user, router]);

  // Modals
  const [isOrdonnanceOpen, setIsOrdonnanceOpen] = useState(false);
  const [isTimeUpModalOpen, setIsTimeUpModalOpen] = useState(false);
  const [isScorecardOpen, setIsScorecardOpen] = useState(false);
  const [activeScorecard, setActiveScorecard] = useState<EcosScorecard | null>(null);

  // 8-minute ECOS countdown timer (480 seconds)
  const [timerSeconds, setTimerSeconds] = useState(480);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Restore scenario from sessionStorage if student navigated from /scenarios
  useEffect(() => {
    if (authLoading) return;
    async function initSessionFromScenario() {
      try {
        const storedScen = sessionStorage.getItem('current_scenario');
        if (storedScen) {
          const scen: Scenario = JSON.parse(storedScen);
          setScenarioTitle(scen.title);

          let activeSessionId = `sess_${scen.id}_${Date.now().toString(36)}`;

          // Initialize official session in Redis/Backend so chat route loads the right scenario prompt
          try {
            const tokenHeader: Record<string, string> = { 'Content-Type': 'application/json' };
            if (token) {
              tokenHeader['Authorization'] = `Bearer ${token}`;
            }
            const res = await fetch('/api/v1/cases/init', {
              method: 'POST',
              headers: tokenHeader,
              body: JSON.stringify({
                scenario_id: scen.id,
                dialect: scen.target_dialect,
                student_id: user?.student_id,
                student_name: user?.full_name,
              }),
            });
            if (res.ok) {
              const data = await res.json();
              if (data.session_id) {
                activeSessionId = data.session_id;
              }
            }
          } catch (initErr) {
            console.warn('Backend session init warning (using client session ID):', initErr);
          }

          setPatient({
            sessionId: activeSessionId,
            patientName: scen.patient_name,
            patientAge: scen.patient_age,
            chiefComplaint: scen.chief_complaint,
            dialect: scen.target_dialect,
            vitals: scen.vitals || {
              bloodPressure: '130/80 mmHg',
              heartRate: 80,
              temperature: 37.0,
              oxygenSaturation: 98,
            },
          });
        }
      } catch (e) {
        console.error('Failed to parse scenario from storage', e);
      }
    }

    initSessionFromScenario();
  }, [authLoading, token, user]);

  // Keep live session active on /admin and mark ENDED when student leaves simulation
  useEffect(() => {
    const sid = patient.sessionId;
    if (!sid || sid === 'hajja-fatima') return;

    const sendHeartbeat = () => {
      fetch(`/api/v1/cases/${encodeURIComponent(sid)}/heartbeat`, { method: 'POST' }).catch(() => {});
    };

    const endSession = () => {
      const endUrl = `/api/v1/cases/${encodeURIComponent(sid)}/end`;
      if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
        navigator.sendBeacon(endUrl);
      } else {
        fetch(endUrl, { method: 'POST', keepalive: true }).catch(() => {});
      }
    };

    const hbInterval = setInterval(sendHeartbeat, 30000);
    window.addEventListener('pagehide', endSession);

    return () => {
      clearInterval(hbInterval);
      window.removeEventListener('pagehide', endSession);
      endSession();
    };
  }, [patient.sessionId]);

  // Timer countdown hook
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            setIsTimeUpModalOpen(true);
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

  const handleEnterRoom = () => {
    setStationView('room');
    setIsTimerRunning(true);
  };

  const handleUpdateDialect = (newDialect: Dialect) => {
    setPatient((prev) => ({
      ...prev,
      dialect: newDialect,
    }));
  };

  const handleAddExtraTime = (extraSeconds: number) => {
    setTimerSeconds((prev) => prev + extraSeconds);
    setIsTimerRunning(true);
    setIsTimeUpModalOpen(false);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors">
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        
        {/* Simplified Header: Scenario title, Language switch, 8-min Timer */}
        <Header
          currentView={stationView}
          scenarioTitle={scenarioTitle}
          patientName={patient.patientName}
          dialect={patient.dialect}
          onUpdateDialect={handleUpdateDialect}
          timerSeconds={timerSeconds}
          isTimerRunning={isTimerRunning}
          onTimerClick={() => {
            if (timerSeconds === 0) {
              setIsTimeUpModalOpen(true);
            }
          }}
        />

        {/* Dynamic Station View */}
        {stationView === 'door' ? (
          /* Step 1: Pas de Porte Briefing */
          <DoorBriefingView
            patient={patient}
            onEnterRoom={handleEnterRoom}
          />
        ) : (
          /* Step 2: 2-Column ECOS Consultation Room */
          <div className="flex-1 flex flex-col lg:flex-row h-full min-w-0 overflow-hidden">
            
            {/* Column 1: Live Dialogue (65% width on desktop) */}
            <div className="w-full lg:w-[65%] h-full min-w-0 flex flex-col overflow-hidden">
              <ConsultationStream
                key={`${patient.sessionId}-${patient.dialect}`}
                patient={patient}
                useLiveBackend={true}
                backendUrl="/api/v1/chat/message"
                onUpdateDialect={handleUpdateDialect}
              />
            </div>

            {/* Column 2: Doctor's Brouillon / Scratchpad (35% width on desktop) */}
            <div className="w-full lg:w-[35%] h-full shrink-0 flex flex-col overflow-hidden">
              <ScratchpadPanel
                onOpenOrdonnance={() => setIsOrdonnanceOpen(true)}
              />
            </div>

          </div>
        )}

      </div>

      {/* Ordonnance Modal */}
      <OrdonnanceModal
        isOpen={isOrdonnanceOpen}
        onClose={() => setIsOrdonnanceOpen(false)}
        patient={patient}
        onViewScorecard={(scorecard) => {
          setActiveScorecard(scorecard);
          setIsScorecardOpen(true);
        }}
      />

      {/* Time Up Modal (8-min end of station) */}
      <TimeUpModal
        isOpen={isTimeUpModalOpen}
        onClose={() => setIsTimeUpModalOpen(false)}
        onOpenOrdonnance={() => setIsOrdonnanceOpen(true)}
        onAddExtraTime={handleAddExtraTime}
        patient={patient}
      />

      {/* Scorecard Radar Modal */}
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
