'use client';

import React from 'react';
import { 
  X, 
  Award, 
  Stethoscope, 
  ClipboardCheck, 
  Share2, 
  RotateCcw,
  Sparkles,
  FileText
} from 'lucide-react';
import { EcosScorecard } from '@/types/clinical';

interface ScorecardModalProps {
  isOpen: boolean;
  onClose: () => void;
  scorecard: EcosScorecard | null;
  onRestartStation?: () => void;
}

export const ScorecardModal: React.FC<ScorecardModalProps> = ({
  isOpen,
  onClose,
  scorecard,
  onRestartStation,
}) => {
  if (!isOpen || !scorecard) return null;

  const isSuccess = scorecard.percentage >= 50;

  // Split rubrics into the two core domains: History-Taking (/20) & Pharmacological (/20)
  // Handles both legacy labels ("Anamnèse", "Pharmaco") and Dev 3 ECOS evaluator labels ("Enquête Clinique", "Communication", "Pharmacologie", "Sécurité")
  const historyRubrics = scorecard.rubrics.filter((r) => 
    r.category.includes('Anamnèse') || 
    r.category.includes('Enquête') || 
    r.category.includes('Communication') ||
    r.category.includes('Histoire')
  );
  const pharmaRubrics = scorecard.rubrics.filter((r) => 
    r.category.includes('Pharmaco') || 
    r.category.includes('Sécurité') ||
    r.category.includes('Ordonnance')
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0B132B] border border-cyan-100/70 dark:border-slate-800 rounded-[28px] w-full max-w-4xl shadow-[0_25px_60px_rgba(8,145,178,0.15)] dark:shadow-[0_25px_60px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Top Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-gradient-to-r from-cyan-50/70 via-white to-slate-50/60 dark:from-slate-900/80 dark:via-[#0B132B] dark:to-slate-900/40 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center font-bold ring-1 ring-cyan-500/20 shadow-md">
              <Award className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Grille d&apos;Évaluation ECOS Certifiée
                </h2>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  isSuccess
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20'
                }`}>
                  {isSuccess ? 'STATION VALIDÉE' : 'À RATTRAPER'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Patiente : <strong className="text-slate-800 dark:text-slate-200">{scorecard.patientName}</strong> • Candidat : <code className="font-mono text-cyan-700 dark:text-cyan-300 font-bold">{scorecard.studentId}</code>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-2xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 select-text">
          
          {/* 1. Score Summary Bento Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Total Score */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0F172A] to-[#1E293B] text-white flex flex-col justify-between shadow-md">
              <div className="flex items-center justify-between text-xs text-cyan-300">
                <span className="font-semibold uppercase tracking-wider text-[10px]">Note Globale Station</span>
                <Sparkles className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="my-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold font-mono text-white">
                  {scorecard.totalScore}
                </span>
                <span className="text-sm text-slate-400">/ 40</span>
                <span className="ml-auto text-sm font-bold text-cyan-400">
                  {scorecard.percentage}%
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-cyan-400 h-full rounded-full transition-all duration-700"
                  style={{ width: `${scorecard.percentage}%` }}
                />
              </div>
            </div>

            {/* History Taking /20 */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-semibold">
                <span>Anamnèse & Sémiologie</span>
                <Stethoscope className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              </div>
              <div className="my-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">
                  {scorecard.historyTakingScore}
                </span>
                <span className="text-xs text-slate-400">/ 20</span>
                <span className="ml-auto text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {Math.round((scorecard.historyTakingScore / 20) * 100)}%
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Observation et relation empathique</p>
            </div>

            {/* Pharmacological /20 */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-semibold">
                <span>Pharmacologie & DMP</span>
                <ClipboardCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="my-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">
                  {scorecard.pharmacologicalScore}
                </span>
                <span className="text-xs text-slate-400">/ 20</span>
                <span className="ml-auto text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                  {Math.round((scorecard.pharmacologicalScore / 20) * 100)}%
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Précision de l&apos;ordonnance et posologies</p>
            </div>
          </div>

          {/* 2. Structured Rubric Breakdowns (2 Columns) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            
            {/* Column A: Anamnèse Rubrics */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#101827] border border-cyan-100/70 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-800 dark:text-cyan-300 flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5" />
                  <span>1. Anamnèse & Sémiologie ({scorecard.historyTakingScore}/20)</span>
                </h4>
              </div>

              <div className="space-y-2.5">
                {historyRubrics.map((r, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-900/40 text-xs space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{r.criterion}</span>
                      <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400 shrink-0">
                        {r.score}/{r.maxScore}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">{r.feedback}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Column B: Pharmacologie Rubrics */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#101827] border border-cyan-100/70 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>2. Prescription & DMP ({scorecard.pharmacologicalScore}/20)</span>
                </h4>
              </div>

              <div className="space-y-2.5">
                {pharmaRubrics.map((r, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-900/40 text-xs space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{r.criterion}</span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                        {r.score}/{r.maxScore}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">{r.feedback}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* 3. Evaluator Comments Notice */}
          <div className="p-4 rounded-2xl bg-cyan-50/50 dark:bg-slate-900/60 border border-cyan-100 dark:border-slate-800 text-xs space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-800 dark:text-cyan-300 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-cyan-600" />
              <span>Synthèse du Jury & Recommandations Cliniques</span>
            </span>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              &ldquo;{scorecard.evaluatorNotes}&rdquo;
            </p>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/40 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-2xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            Fermer le bilan
          </button>

          <div className="flex items-center gap-2">
            {onRestartStation && (
              <button
                onClick={() => {
                  onClose();
                  onRestartStation();
                }}
                className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Recommencer la Station</span>
              </button>
            )}

            <button
              onClick={() => alert('Scorecard exportée au format PDF officiel ECOS.')}
              className="px-5 py-2.5 rounded-2xl bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold text-xs shadow-md shadow-cyan-950/20 flex items-center gap-1.5 ring-1 ring-cyan-500/30 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Exporter l&apos;Attestation</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
