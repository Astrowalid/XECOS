'use client';

import React, { useState, useEffect } from 'react';
import { 
  FileEdit, 
  Check, 
  ArrowRight, 
  Lightbulb, 
  ClipboardList,
  RotateCcw,
  Sparkles
} from 'lucide-react';

interface ScratchpadPanelProps {
  onOpenOrdonnance: () => void;
}

export const ScratchpadPanel: React.FC<ScratchpadPanelProps> = ({
  onOpenOrdonnance,
}) => {
  const [activeTab, setActiveTab] = useState<'notes' | 'hypotheses' | 'plan'>('notes');
  const [notes, setNotes] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('xecos-scratchpad-notes') || 
        "- Céphalées occipitales matinales depuis 48h\n- Vertiges rotatoires au lever du lit\n- Bourdonnements d'oreille (acouphènes)\n- Rupture thérapeutique d'antihypertenseur depuis 3 semaines\n- Pas de douleur thoracique ni dyspnée";
    }
    return '';
  });

  const [hypotheses, setHypotheses] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('xecos-scratchpad-hypo') || 
        "1. Poussée hypertensive grade 2 secondaire à rupture thérapeutique.\n2. Éliminer une urgence hypertensive (pas de signe de défaillance viscérale immédiate).\n3. Facteur déclenchant : écart de régime sodé.";
    }
    return '';
  });

  const [plan, setPlan] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('xecos-scratchpad-plan') || 
        "- Reprise ou adaptation du traitement antihypertenseur (ARA2 ou IEC + BCC)\n- Bilan de retentissement (ECG, créatininémie, protéinurie)\n- Mesures hygiéno-diététiques : régime hyposodé strict";
    }
    return '';
  });

  const [isSaved, setIsSaved] = useState(true);

  // Auto-save logic
  useEffect(() => {
    setIsSaved(false);
    const timer = setTimeout(() => {
      if (typeof window !== 'undefined') {
        localStorage.setItem('xecos-scratchpad-notes', notes);
        localStorage.setItem('xecos-scratchpad-hypo', hypotheses);
        localStorage.setItem('xecos-scratchpad-plan', plan);
        setIsSaved(true);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [notes, hypotheses, plan]);

  const quickSnippets = [
    "+ Céphalées occipitales",
    "+ Rupture de traitement",
    "+ Pas de déficit neuro",
    "+ Régime hyposodé",
  ];

  const handleInsertSnippet = (snippet: string) => {
    const textToInsert = snippet.replace('+', '').trim();
    if (activeTab === 'notes') {
      setNotes((prev) => (prev ? `${prev}\n- ${textToInsert}` : `- ${textToInsert}`));
    } else if (activeTab === 'hypotheses') {
      setHypotheses((prev) => (prev ? `${prev}\n• ${textToInsert}` : `• ${textToInsert}`));
    } else {
      setPlan((prev) => (prev ? `${prev}\n• ${textToInsert}` : `• ${textToInsert}`));
    }
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-900 border-l border-slate-200/80 dark:border-slate-800 transition-colors">
      
      {/* 1. Header with Tab selection */}
      <div className="p-3.5 border-b border-slate-200/80 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
              <FileEdit className="w-3.5 h-3.5" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Brouillon du Médecin
              </h2>
              <p className="text-[10px] text-slate-400">Notes & synthèse d&apos;anamnèse</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
            <Check className="w-3 h-3" />
            <span>{isSaved ? 'Enregistré' : 'Sauvegarde...'}</span>
          </div>
        </div>

        {/* Tab Pills */}
        <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('notes')}
            className={`py-1 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 ${
              activeTab === 'notes'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <ClipboardList className="w-3 h-3" />
            <span>Notes</span>
          </button>
          <button
            onClick={() => setActiveTab('hypotheses')}
            className={`py-1 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 ${
              activeTab === 'hypotheses'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Lightbulb className="w-3 h-3" />
            <span>Hypothèses</span>
          </button>
          <button
            onClick={() => setActiveTab('plan')}
            className={`py-1 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 ${
              activeTab === 'plan'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <FileEdit className="w-3 h-3" />
            <span>Conduite</span>
          </button>
        </div>
      </div>

      {/* 2. Quick Clinical Chips */}
      <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-950/40 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">Ajouter :</span>
        {quickSnippets.map((chip, i) => (
          <button
            key={i}
            onClick={() => handleInsertSnippet(chip)}
            className="shrink-0 text-[11px] px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-cyan-500 hover:text-cyan-600 transition-colors"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* 3. Textarea editor */}
      <div className="flex-1 p-3.5 flex flex-col">
        {activeTab === 'notes' && (
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Prenez des notes en direct pendant l'interrogatoire..."
            className="flex-1 w-full bg-slate-50/50 dark:bg-slate-950/50 rounded-xl p-3 text-xs sm:text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-cyan-500 resize-none font-mono leading-relaxed"
          />
        )}
        {activeTab === 'hypotheses' && (
          <textarea
            value={hypotheses}
            onChange={(e) => setHypotheses(e.target.value)}
            placeholder="Listez vos hypothèses diagnostiques..."
            className="flex-1 w-full bg-slate-50/50 dark:bg-slate-950/50 rounded-xl p-3 text-xs sm:text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-cyan-500 resize-none font-mono leading-relaxed"
          />
        )}
        {activeTab === 'plan' && (
          <textarea
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
            placeholder="Examens complémentaires & plan thérapeutique..."
            className="flex-1 w-full bg-slate-50/50 dark:bg-slate-950/50 rounded-xl p-3 text-xs sm:text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-cyan-500 resize-none font-mono leading-relaxed"
          />
        )}
      </div>

      {/* 4. Bottom Action Button: Rédiger l'Ordonnance */}
      <div className="p-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-2">
        <button
          onClick={onOpenOrdonnance}
          className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-500 dark:hover:bg-cyan-600 transition-all flex items-center justify-center gap-2 shadow-sm"
        >
          <span>Rédiger l&apos;Ordonnance & Conduite</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

    </div>
  );
};
