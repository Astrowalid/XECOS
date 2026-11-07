'use client';

import React, { useState, useEffect } from 'react';
import { 
  FileEdit, 
  Check, 
  Sparkles, 
  ArrowRight, 
  Stethoscope, 
  Lightbulb, 
  ClipboardList,
  RotateCcw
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
        "- Céphalées occipitales matinales depuis 48h\n- Vertiges rotatoires au lever du lit\n- Bourdonnements d'oreille (acouphènes)\n- Rupture thérapeutique d'antihypertenseur depuis 3 semaines\n- Pas de douleur thoracique ni dyspnée\n- Repas de fête salé le weekend dernier";
    }
    return '';
  });

  const [hypotheses, setHypotheses] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('xecos-scratchpad-hypo') || 
        "1. Poussée hypertensive de grade 2 secondaire à une rupture thérapeutique (non-observance).\n2. Éliminer une urgence hypertensive (pas de signe de défaillance viscérale immédiate).\n3. Facteur déclenchant surajouté : écart de régime sodé (tajine salé).";
    }
    return '';
  });

  const [plan, setPlan] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('xecos-scratchpad-plan') || 
        "- Reprise du traitement antihypertenseur antérieur (ou bithérapie si non contrôlée)\n- Mesure ambulatoire de la pression artérielle (MAPA / Automesure)\n- Bilan de retentissement (ECG, créatininémie, protéinurie, fond d'œil)\n- Mesures hygiéno-diététiques : régime hyposodé strict, arrêt tabac si besoin";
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
    "+ TA 165/95 mmHg",
    "+ Régime sans sel",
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

  const handleClear = () => {
    if (confirm("Réinitialiser le bloc-notes de cette consultation ?")) {
      setNotes('');
      setHypotheses('');
      setPlan('');
    }
  };

  const currentContent = activeTab === 'notes' ? notes : activeTab === 'hypotheses' ? hypotheses : plan;
  const wordCount = currentContent.trim() ? currentContent.trim().split(/\s+/).length : 0;

  return (
    <div className="h-full flex flex-col min-w-0 p-4 gap-4 overflow-hidden select-none">
      
      {/* Floating Pure White Card (Comfy Clinical Spec: rounded-[28px], border border-white/80, shadow-[0_20px_50px_rgba(0,0,0,0.04)]) */}
      <div className="flex-1 bg-white/95 dark:bg-[#121826]/90 backdrop-blur-xl rounded-[28px] border border-white/80 dark:border-slate-800 shadow-[0_20px_50px_rgba(0,0,0,0.04)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden transition-all">
        
        {/* 1. Header with Auto-Save Badge */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shadow-xs">
              <FileEdit className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Brouillon d&apos;Examen
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Bloc-notes de l&apos;interne
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-medium flex items-center gap-1 px-2.5 py-0.5 rounded-full transition-colors ${
                isSaved
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40'
                  : 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40'
              }`}
            >
              <Check className="w-3 h-3" />
              <span>{isSaved ? 'Auto-enregistré' : 'Enregistrement...'}</span>
            </span>

            <button
              onClick={handleClear}
              title="Vider le bloc-notes"
              className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* 2. Tabs Selector */}
        <div className="px-4 pt-3 pb-1 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-1 text-xs shrink-0 bg-slate-50/50 dark:bg-slate-900/40">
          <button
            onClick={() => setActiveTab('notes')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
              activeTab === 'notes'
                ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white shadow-xs border border-slate-200/60 dark:border-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5 text-indigo-500" />
            <span>Anamnèse</span>
          </button>

          <button
            onClick={() => setActiveTab('hypotheses')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
              activeTab === 'hypotheses'
                ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white shadow-xs border border-slate-200/60 dark:border-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            <span>Hypothèses</span>
          </button>

          <button
            onClick={() => setActiveTab('plan')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold transition-all ${
              activeTab === 'plan'
                ? 'bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white shadow-xs border border-slate-200/60 dark:border-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5 text-emerald-500" />
            <span>Plan DMP</span>
          </button>
        </div>

        {/* 3. Quick Snippets */}
        <div className="px-4 py-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none border-b border-slate-100 dark:border-slate-800/80 shrink-0 bg-white/40 dark:bg-slate-900/20">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-500" />
            Insérer :
          </span>
          {quickSnippets.map((s, idx) => (
            <button
              key={idx}
              onClick={() => handleInsertSnippet(s)}
              className="text-[11px] px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors shrink-0 font-medium"
            >
              {s}
            </button>
          ))}
        </div>

        {/* 4. Active Textarea with Independent Scroll */}
        <div className="flex-1 p-4 flex flex-col min-h-0 select-text">
          {activeTab === 'notes' && (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Consignez ici vos observations cliniques, symptômes décrits par Hajja Fatima..."
              className="w-full flex-1 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none resize-none leading-relaxed font-sans"
            />
          )}

          {activeTab === 'hypotheses' && (
            <textarea
              value={hypotheses}
              onChange={(e) => setHypotheses(e.target.value)}
              placeholder="Listez vos hypothèses diagnostiques principales et diagnostics différentiels..."
              className="w-full flex-1 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none resize-none leading-relaxed font-sans"
            />
          )}

          {activeTab === 'plan' && (
            <textarea
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              placeholder="Définissez les molécules, examens complémentaires et règles hygiéno-diététiques..."
              className="w-full flex-1 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none resize-none leading-relaxed font-sans"
            />
          )}

          {/* Footer Count */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
            <span>{wordCount} mots</span>
            <span>Mise à jour en direct</span>
          </div>
        </div>

      </div>

      {/* 5. Primary CTA Button: [ Rédiger l'Ordonnance ➔ ] (Deep Obsidian Charcoal #0F172A) */}
      <button
        onClick={onOpenOrdonnance}
        className="w-full py-4 px-6 rounded-2xl bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold text-sm shadow-xl shadow-slate-900/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 group shrink-0"
      >
        <Stethoscope className="w-4 h-4 text-emerald-400 group-hover:rotate-12 transition-transform" />
        <span>Rédiger l&apos;Ordonnance</span>
        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
      </button>

    </div>
  );
};
