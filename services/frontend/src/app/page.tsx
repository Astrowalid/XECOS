'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { 
  Stethoscope, 
  ArrowRight, 
  ShieldCheck, 
  Sparkles, 
  Mic, 
  BookOpen, 
  GraduationCap, 
  CheckCircle2, 
  Cpu, 
  Languages, 
  Activity, 
  FileText,
  Clock,
  Layers,
  ChevronRight,
  Play,
  LogIn,
  UserPlus
} from 'lucide-react';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col transition-colors selection:bg-cyan-500 selection:text-white">
      
      {/* 1. Navigation Bar */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/80 dark:bg-slate-900/80 border-b border-slate-200/80 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-cyan-500 text-white flex items-center justify-center shadow-md shadow-cyan-600/25 group-hover:scale-105 transition-transform">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                X<span className="text-cyan-600 dark:text-cyan-400">ECOS</span>
              </span>
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800">
                Morocco Clinical Edition
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-4">
            {user ? (
              <>
                <Link
                  href="/scenarios"
                  className="text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white px-3 py-2 rounded-lg transition-colors"
                >
                  Stations ECOS
                </Link>
                {user.role === 'admin' && (
                  <Link
                    href="/admin"
                    className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 px-3 py-2 rounded-lg transition-colors"
                  >
                    Faculté / Admin
                  </Link>
                )}
                <Link
                  href="/scenarios"
                  className="inline-flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-500 dark:hover:bg-cyan-600 shadow-md shadow-cyan-600/20 active:scale-95 transition-all"
                >
                  <span>Mon Espace ({user.full_name?.split(' ')[0]})</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Connexion</span>
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-500 dark:hover:bg-cyan-600 shadow-md shadow-cyan-600/20 active:scale-95 transition-all"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Inscription Candidat</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-100/50 via-transparent to-transparent dark:from-cyan-950/30 dark:via-transparent"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/60 text-cyan-700 dark:text-cyan-300 text-xs font-semibold shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Plateforme Clinique XECOS • Examen Clinique Objectif Structuré</span>
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-4xl mx-auto leading-tight sm:leading-none">
            Entraînez-vous sur{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-600 via-teal-600 to-cyan-500 dark:from-cyan-400 dark:to-teal-300">
              XECOS
            </span>{' '}
            avec des Patients Virtuels Marocains
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Consultez des patients virtuels interactifs en <strong>Darija marocaine</strong> ou <strong>Français</strong>, 
            rédigez vos ordonnances médicales validées par la <strong>DMP marocaine</strong>, et obtenez instantanément votre note facultaire ECOS sur 20.
          </p>

          {/* User Pathway Steps Card */}
          <div className="max-w-3xl mx-auto bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
              
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/60 flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-cyan-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">1. Connexion / Inscription</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Créez votre profil étudiant ou connectez-vous</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/60 flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-cyan-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">2. Choix de la Station</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Explorez le hub de cas cliniques marocains</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/60 flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-cyan-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  3
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">3. Consultation & Note ECOS</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">8 min d&apos;épreuve, ordonnance et note sur 20</p>
                </div>
              </div>

            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pt-2">
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 shadow-lg shadow-cyan-600/25 active:scale-98 transition-all"
            >
              <LogIn className="w-4 h-4 text-white" />
              <span>Se Connecter / Démo Rapide</span>
            </Link>

            <Link
              href="/signup"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 hover:bg-cyan-100 transition-all"
            >
              <UserPlus className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Créer un Compte Candidat</span>
            </Link>

            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80 shadow-xs transition-all"
            >
              <span>Accès Enseignant & Admin</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>

          {/* Key Metrics / Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto pt-8 text-left">
            <Link href="/login" className="group bg-white/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:border-cyan-400 transition-all">
              <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400 mb-1">
                <Clock className="w-4 h-4" />
                <span className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white">8 min</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Chronomètre ECOS standardisé</p>
            </Link>

            <Link href="/login" className="group bg-white/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:border-cyan-400 transition-all">
              <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400 mb-1">
                <Languages className="w-4 h-4" />
                <span className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white">Darija & FR</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Bilinguisme médical réel</p>
            </Link>

            <Link href="/login" className="group bg-white/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:border-cyan-400 transition-all">
              <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400 mb-1">
                <FileText className="w-4 h-4" />
                <span className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white">DMP Maroc</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Validation pharmacologique</p>
            </Link>

            <Link href="/login" className="group bg-white/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:border-cyan-400 transition-all">
              <div className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400 mb-1">
                <GraduationCap className="w-4 h-4" />
                <span className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white">Radar /20</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Grille d&apos;évaluation facultaire</p>
            </Link>
          </div>

        </div>
      </section>

      {/* 3. Feature Pillars Section */}
      <section className="py-16 bg-white dark:bg-slate-900 border-y border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Une architecture clinique conçue pour les facultés de médecine marocaines
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Développé avec les standards universitaires marocains pour préparer efficacement les étudiants aux épreuves ECOS.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Pillar 1 */}
            <div className="bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 hover:border-cyan-300 dark:hover:border-cyan-800 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold">
                <Mic className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Dialogue Vocal & Textuel en Darija
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Interrogez le patient à la voix (STT) et écoutez ses réponses (TTS) en Darija marocaine authentique avec les expressions populaires médicales (« Sda3 », « Dwekh », « Hriq »).
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 hover:border-cyan-300 dark:hover:border-cyan-800 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-teal-100 dark:bg-teal-950 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Vérification DMP Pharmacologie
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Vérification instantanée des prescriptions selon le catalogue national des médicaments (DCI, marques marocaines, contre-indications et posologies officielles).
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 hover:border-cyan-300 dark:hover:border-cyan-800 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Évaluation & Scorecard ECOS
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Calcul automatisé de la note sur 20 avec mention facultaire (Très Bien, Bien, Passable), analyse radar des compétences et export PDF pour l&apos;enseignant.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* 4. Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 py-8 bg-slate-100/50 dark:bg-slate-950 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-cyan-600 text-white flex items-center justify-center text-xs font-bold">
              +
            </div>
            <span className="font-semibold text-slate-700 dark:text-slate-300">XECOS Platform</span>
            <span>© 2026 — Distributed Clinical Simulation System</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-cyan-600 dark:hover:text-cyan-400">Accueil</Link>
            <Link href="/login" className="hover:text-cyan-600 dark:hover:text-cyan-400">Connexion</Link>
            <Link href="/signup" className="hover:text-cyan-600 dark:hover:text-cyan-400">Inscription</Link>
            <Link href="/admin" className="hover:text-cyan-600 dark:hover:text-cyan-400">Administration</Link>
          </div>
        </div>
      </footer>

    </div>
  );
}
