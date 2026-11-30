'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { 
  Stethoscope, 
  Clock, 
  Languages, 
  ShieldCheck, 
  Play, 
  LogOut, 
  Sparkles, 
  Filter, 
  User, 
  Activity,
  ChevronRight,
  BookOpen
} from 'lucide-react';
import { Scenario } from '@/types/auth';

const PRESET_SCENARIOS: Scenario[] = [
  {
    id: 'scen-hta-fatima',
    title: 'Station 01 — Poussée hypertensive chez une patiente âgée',
    specialty: 'Cardiologie / Médecine Interne',
    difficulty: 'Intermédiaire',
    duration_minutes: 8,
    patient_name: 'Hajja Fatima',
    patient_age: 58,
    target_dialect: 'darija',
    chief_complaint: 'Sda3 f rasi w dwekh (Céphalées occipitales pulsatiles et vertiges)',
    door_briefing: 'Vous êtes interne aux urgences médicales. Une femme de 58 ans consulte pour des céphalées occipitales sévères évoluant depuis 48 heures accompagnées de vertiges à la marche.',
    vitals: {
      bloodPressure: '175/105 mmHg',
      heartRate: 88,
      temperature: 36.8,
      oxygenSaturation: 98,
      bloodSugar: '1.42 g/L',
      respiratoryRate: 18,
    },
  },
  {
    id: 'scen-diabete-brahim',
    title: 'Station 02 — Décompensation acido-cétosique débutante',
    specialty: 'Endocrinologie',
    difficulty: 'Avancé',
    duration_minutes: 8,
    patient_name: 'Si Brahim',
    patient_age: 46,
    target_dialect: 'darija',
    chief_complaint: '3tch kbir, kandkhol l toilet bzzaf w fchlan (Polyuro-polydipsie et asthénie)',
    door_briefing: 'Patient de 46 ans, chauffeur de taxi, présentant depuis 10 jours une soif inextinguible et un amaigrissement rapide non chiffré.',
    vitals: {
      bloodPressure: '130/80 mmHg',
      heartRate: 96,
      temperature: 37.1,
      oxygenSaturation: 99,
      bloodSugar: '3.10 g/L',
      respiratoryRate: 20,
    },
  },
  {
    id: 'scen-asthme-mohamed',
    title: 'Station 03 — Crise d\'asthme aiguë modérée',
    specialty: 'Pneumologie',
    difficulty: 'Intermédiaire',
    duration_minutes: 8,
    patient_name: 'Mohamed',
    patient_age: 24,
    target_dialect: 'french',
    chief_complaint: 'Crise d\'étouffement nocturne avec sifflements thoraciques',
    door_briefing: 'Jeune étudiant de 24 ans connu asthmatique, consultant à minuit après exposition à des solvants de peinture. Dyspnée sifflante prédominante.',
    vitals: {
      bloodPressure: '125/75 mmHg',
      heartRate: 104,
      temperature: 37.0,
      oxygenSaturation: 94,
      respiratoryRate: 26,
    },
  },
  {
    id: 'scen-ulcera-khadija',
    title: 'Station 04 — Épigastralgies récidivantes suspectes',
    specialty: 'Gastro-entérologie',
    difficulty: 'Intermédiaire',
    duration_minutes: 8,
    patient_name: 'Khadija',
    patient_age: 52,
    target_dialect: 'darija',
    chief_complaint: 'Hriq f fomm el me3da kayfeye9ni b lil (Brûlures épigastriques nocturnes)',
    door_briefing: 'Femme de 52 ans sans antécédents notables hormis la prise récente d\'AINS automédiqués pour des lombalgies. Épigastralgies post-prandiales tardives.',
    vitals: {
      bloodPressure: '120/70 mmHg',
      heartRate: 78,
      temperature: 36.7,
      oxygenSaturation: 99,
      respiratoryRate: 16,
    },
  },
];

export default function ScenariosHubPage() {
  const router = useRouter();
  const { user, token, isLoading: authLoading, logout, isAdmin } = useAuth();
  const [scenarios, setScenarios] = useState<Scenario[]>(PRESET_SCENARIOS);
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('all');
  const [selectedDialect, setSelectedDialect] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(false);

  // Authentication check: redirect to /login if user is not authenticated
  useEffect(() => {
    if (!authLoading && !token && !user) {
      router.push('/login?redirect=/scenarios');
    }
  }, [authLoading, token, user, router]);

  // Attempt to fetch fresh scenarios from Dev 2 API if available
  useEffect(() => {
    async function fetchScenarios() {
      try {
        setIsLoading(true);
        const res = await fetch('/api/v1/scenarios');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setScenarios(data);
          }
        }
      } catch {
        // Keep PRESET_SCENARIOS
      } finally {
        setIsLoading(false);
      }
    }
    fetchScenarios();
  }, []);

  const handleStartStation = (scenario: Scenario) => {
    // Store selected scenario in sessionStorage to populate the clinical session
    try {
      sessionStorage.setItem('current_scenario', JSON.stringify(scenario));
    } catch (e) {
      console.error('Failed to set scenario in storage', e);
    }
    router.push(`/simulation?scenarioId=${scenario.id}`);
  };

  const filteredScenarios = scenarios.filter((s) => {
    if (selectedSpecialty !== 'all' && !s.specialty.toLowerCase().includes(selectedSpecialty.toLowerCase())) {
      return false;
    }
    if (selectedDialect !== 'all' && s.target_dialect !== selectedDialect) {
      return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col transition-colors">
      {/* Top Navbar */}
      <header className="h-16 border-b border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-40 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-cyan-600 dark:bg-cyan-500 text-white flex items-center justify-center font-bold shadow-md shadow-cyan-600/20 group-hover:scale-105 transition-transform">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base text-slate-900 dark:text-white tracking-tight">
                  XECOS
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300">
                  Hub Stations
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Examens Cliniques Objectifs Structurés — Faculté de Médecine
              </p>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          {/* Persistent Admin Button for Evaluators */}
          {isAdmin && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Admin Telemetry & Chaos</span>
            </Link>
          )}

          {/* User Profile Pill */}
          <div className="flex items-center gap-2 pl-3 border-l border-slate-200 dark:border-slate-800">
            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-700 dark:text-slate-300">
              {user?.full_name ? user.full_name[0].toUpperCase() : 'C'}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold leading-tight text-slate-800 dark:text-slate-200">
                {user?.full_name || 'Dr. Candidat'}
              </p>
              <p className="text-[10px] text-slate-400">
                {user?.role === 'admin' ? 'Administrateur' : user?.student_id || 'Étudiant'}
              </p>
            </div>

            <button
              onClick={() => {
                logout();
                router.push('/login');
              }}
              title="Déconnexion"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Banner Section */}
        <div className="bg-gradient-to-r from-cyan-900 via-slate-900 to-indigo-950 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-cyan-800/40">
          <div className="relative z-10 max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 backdrop-blur text-cyan-300 text-xs font-medium border border-white/10">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Session ECOS Clinique Virtuelle 2026</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Sélectionnez votre Station d&apos;Évaluation
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              Chaque station simule une consultation réelle de 8 minutes. Conduisez l&apos;anamnèse dans la langue naturelle du patient (Darija, Français, Tashlhit), notez vos hypothèses au brouillon et soumettez votre ordonnance pour notation DMP automatisée.
            </p>
          </div>
          <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        </div>

        {/* Filter Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Filter className="w-3.5 h-3.5" />
              <span>Spécialité :</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['all', 'Cardiologie', 'Endocrinologie', 'Pneumologie', 'Gastro-entérologie'].map((spec) => (
                <button
                  key={spec}
                  onClick={() => setSelectedSpecialty(spec)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${
                    selectedSpecialty === spec
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {spec === 'all' ? 'Toutes' : spec}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Langue :</span>
            <select
              value={selectedDialect}
              onChange={(e) => setSelectedDialect(e.target.value)}
              className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              <option value="all">Toutes langues</option>
              <option value="darija">Moroccan Darija (الدارجة)</option>
              <option value="french">Français médical</option>
              <option value="tashlhit">Tashlhit / Amazigh</option>
            </select>
          </div>
        </div>

        {/* Station Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
          {filteredScenarios.map((scen) => (
            <div
              key={scen.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 flex flex-col justify-between hover:border-cyan-500 dark:hover:border-cyan-500 transition-all hover:shadow-lg group"
            >
              <div className="space-y-4">
                {/* Station Tag & Time */}
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200/60 dark:border-cyan-800/60">
                    <Activity className="w-3.5 h-3.5" />
                    {scen.specialty}
                  </span>

                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-1 rounded-md border border-amber-200 dark:border-amber-800/60">
                    <Clock className="w-3.5 h-3.5" />
                    {scen.duration_minutes} min
                  </span>
                </div>

                {/* Title */}
                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                  {scen.title}
                </h3>

                {/* Patient Vignette Info */}
                <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-100 dark:border-slate-800/80 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                      <User className="w-3.5 h-3.5 text-slate-500" />
                      <span>{scen.patient_name}, {scen.patient_age} ans</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      <Languages className="w-3 h-3" />
                      {scen.target_dialect === 'darija' ? 'Darija (Maroc)' : scen.target_dialect === 'french' ? 'Français' : 'Tashlhit'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                    « {scen.chief_complaint} »
                  </p>
                </div>

                {/* Door Briefing Summary */}
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {scen.door_briefing}
                </p>
              </div>

              {/* Action Button */}
              <div className="pt-5 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  Consignes au pas de porte
                </span>

                <button
                  onClick={() => handleStartStation(scen)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-700 text-white dark:bg-cyan-500 dark:hover:bg-cyan-600 shadow-sm transition-all"
                >
                  <span>Commencer la station</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
