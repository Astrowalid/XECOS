'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Send, 
  Mic, 
  Sparkles, 
  RefreshCw, 
  ArrowDown, 
  Languages, 
  User, 
  Bot, 
  CheckCheck
} from 'lucide-react';
import { ChatMessage, PatientProfile, Dialect } from '@/types/clinical';

interface ConsultationStreamProps {
  patient: PatientProfile;
  useLiveBackend: boolean;
  backendUrl: string;
  onUpdateDialect: (dialect: Dialect) => void;
}

export const ConsultationStream: React.FC<ConsultationStreamProps> = ({
  patient,
  useLiveBackend,
  backendUrl,
  onUpdateDialect,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'patient',
      content: patient.dialect === 'french'
        ? "Bonjour Docteur. J'ai très mal à la tête depuis deux jours et dès que je me lève j'ai des vertiges..."
        : "Salam a si l'tbib. Rasi kayderni men lor bzaf w melli kanoud kan7ess b dwekh kbira...",
      timestamp: '08:00',
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [userScrolledUp, setUserScrolledUp] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Scroll bottom listener
  const handleScroll = useCallback(() => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
    setUserScrolledUp(!isNearBottom);
  }, []);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    chatBottomRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    if (!userScrolledUp) {
      scrollToBottom('smooth');
    }
  }, [messages, userScrolledUp]);

  // Send message with SSE streaming
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isStreaming) return;

    const userMessageId = `msg-${Date.now()}`;
    const userMessage: ChatMessage = {
      id: userMessageId,
      role: 'doctor',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const patientResponseId = `reply-${Date.now()}`;
    const initialPatientMessage: ChatMessage = {
      id: patientResponseId,
      role: 'patient',
      content: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      streaming: true,
    };

    setMessages((prev) => [...prev, userMessage, initialPatientMessage]);
    setInputMessage('');
    setIsStreaming(true);
    setUserScrolledUp(false);
    // Retain focus so student can continue typing or prepare next query
    inputRef.current?.focus();

    const targetUrl = useLiveBackend ? backendUrl : '/api/mock/chat';

    try {
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          session_id: patient.sessionId,
          message: text,
          dialect: patient.dialect,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let accumulatedReply = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const rawChunk = decoder.decode(value, { stream: true });
        const lines = rawChunk.split('\n');
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data:')) {
            const dataStr = trimmed.slice(5).trim();
            if (dataStr) {
              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.token) {
                  accumulatedReply += parsed.token;
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === patientResponseId
                        ? { ...msg, content: accumulatedReply, streaming: !parsed.done }
                        : msg
                    )
                  );
                }
                if (parsed.done) {
                  break;
                }
              } catch {
                accumulatedReply += dataStr;
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === patientResponseId
                      ? { ...msg, content: accumulatedReply }
                      : msg
                  )
                );
              }
            }
          }
        }
      }

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === patientResponseId ? { ...msg, streaming: false } : msg
        )
      );
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Unknown error';
      console.error('SSE streaming error:', err);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === patientResponseId
            ? {
                ...msg,
                content: `[Erreur réseau]: Impossible de contacter le flux SSE (${errMsg}). Vérifiez le statut du backend ou repassez en mode Mock.`,
                streaming: false,
              }
            : msg
        )
      );
    } finally {
      setIsStreaming(false);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!isStreaming) {
        handleSendMessage();
      }
    }
  };

  // Quick suggestion chips based on active dialect
  const quickQuestionsDarija = [
    'Fin kayderrek a Hajja b dhabt?',
    'Wach katakhdi dwa dyal tansion?',
    'Wach kliti l\'mel7a had l\'weekend?',
    'Wach 3ndek tnin f wednek wla dwekh?',
  ];

  const quickQuestionsFrench = [
    'Où avez-vous mal exactement ?',
    'Prenez-vous un traitement pour votre tension ?',
    'Avez-vous mangé très salé récemment ?',
    'Ressentez-vous des bourdonnements d\'oreille ?',
  ];

  const activeQuickQuestions = patient.dialect === 'french' ? quickQuestionsFrench : quickQuestionsDarija;

  return (
    <div className="h-full flex flex-col min-w-0 bg-transparent relative overflow-hidden select-text">
      
      {/* 1. Station Control Bar (Darija/French Switch & Status) */}
      <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1524] flex items-center justify-between shrink-0 select-none">
        
        {/* Darija / French Switch Pill */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 pl-2 pr-1 flex items-center gap-1">
            <Languages className="w-3 h-3 text-slate-400" />
            <span className="hidden sm:inline">Langue :</span>
          </span>
          
          <button
            onClick={() => onUpdateDialect('darija')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1 ${
              patient.dialect === 'darija'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>🇲🇦</span>
            <span>Darija</span>
          </button>

          <button
            onClick={() => onUpdateDialect('french')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1 ${
              patient.dialect === 'french'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>🇫🇷</span>
            <span>Français</span>
          </button>
        </div>

        {/* Live Audio / Realtime Token Stream Indicator */}
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border ${
            useLiveBackend
              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isStreaming ? 'animate-ping' : ''} ${
              useLiveBackend ? 'bg-emerald-500' : 'bg-slate-400'
            }`} />
            <span>{useLiveBackend ? 'Live Nginx Gateway (:80)' : 'Mock SSE Mode'}</span>
          </div>
        </div>

      </div>

      {/* 2. Speech Transcript Stream (Messages List) */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4"
      >
        <div className="max-w-2xl mx-auto space-y-4">
          
          {/* Welcome Soft Banner */}
          <div className="text-center py-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 text-[11px] font-medium border border-slate-200 dark:border-slate-800">
              <Sparkles className="w-3 h-3 text-amber-500" />
              Consultation en direct avec {patient.patientName} • Début de l&apos;anamnèse
            </span>
          </div>

          {/* Messages */}
          {messages.map((msg) => {
            const isDoctor = msg.role === 'doctor';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 group ${
                  isDoctor ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                {/* Clean Avatar */}
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                    isDoctor
                      ? 'bg-slate-900 dark:bg-slate-800 text-white border border-slate-700'
                      : 'bg-emerald-700 text-white'
                  }`}
                >
                  {isDoctor ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>

                {/* Message Bubble - 1px border Swiss Minimalist */}
                <div
                  className={`max-w-[85%] sm:max-w-[78%] transition-all ${
                    isDoctor
                      ? 'bg-slate-900 dark:bg-slate-800 text-white rounded-2xl rounded-tr-none px-4 py-3 border border-slate-700/80 shadow-xs'
                      : 'bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-2xl rounded-tl-none px-4 py-3 shadow-xs'
                  }`}
                >
                  {/* Sender & Timestamp */}
                  <div
                    className={`flex items-center justify-between gap-4 mb-1 text-[11px] ${
                      isDoctor ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span className="font-semibold tracking-wide">
                      {isDoctor ? 'Vous (Médecin)' : patient.patientName}
                    </span>
                    <div className="flex items-center gap-1 font-mono text-[10px]">
                      <span>{msg.timestamp}</span>
                      {isDoctor && <CheckCheck className="w-3 h-3 text-emerald-400 ml-0.5" />}
                    </div>
                  </div>

                  {/* Body Text */}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {msg.content}
                    {msg.streaming && (
                      <span className="inline-block w-1.5 h-3.5 ml-1 bg-emerald-500 animate-pulse align-middle" />
                    )}
                  </p>
                </div>
              </div>
            );
          })}

          <div ref={chatBottomRef} />
        </div>
      </div>

      {/* Floating Scroll-to-Bottom button */}
      {userScrolledUp && (
        <button
          onClick={() => {
            setUserScrolledUp(false);
            scrollToBottom('smooth');
          }}
          className="absolute right-6 bottom-28 p-1.5 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-md transition-all z-20 flex items-center gap-1.5 text-xs px-2.5 font-medium"
        >
          <ArrowDown className="w-3.5 h-3.5" />
          <span>Bas de page</span>
        </button>
      )}

      {/* 3. Bottom Clinical Input Section */}
      <div className="shrink-0 p-3 sm:p-4 bg-white dark:bg-[#0B0F19] border-t border-slate-200 dark:border-slate-800 z-20">
        <div className="max-w-2xl mx-auto space-y-2">
          
          {/* Quick Suggestion Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            <span className="shrink-0 flex items-center gap-1 text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
              <Sparkles className="w-3 h-3 text-amber-500" />
              Suggéré :
            </span>
            {activeQuickQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(q)}
                disabled={isStreaming}
                className="shrink-0 text-xs bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 transition-all disabled:opacity-50 font-normal active:scale-[0.98]"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Clinical Input Bar - Swiss 1px border rounded-lg */}
          <div className="relative flex items-center bg-white dark:bg-[#121826] border border-slate-300 dark:border-slate-700 focus-within:border-slate-600 dark:focus-within:border-slate-500 rounded-xl px-2 py-1 transition-all shadow-xs">
            
            {/* Microphone Button */}
            <button
              type="button"
              onClick={() => setIsMicActive(!isMicActive)}
              title={isMicActive ? "Désactiver le microphone" : "Activer la saisie vocale"}
              className={`p-2 rounded-lg transition-colors ${
                isMicActive
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Mic className="w-4 h-4" />
            </button>

            {/* Input Field: Retains focus at all times */}
            <input
              ref={inputRef}
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                patient.dialect === 'french'
                  ? (isStreaming ? "Hajja Fatima répond... Vous pouvez préparer votre question (Entrée pour envoyer)" : "Posez votre question clinique en français... (Entrée pour envoyer)")
                  : (isStreaming ? "Hajja Fatima katjaweb... Wjjad sou2al dyalek (Entrée pour envoyer)" : "Souwel Hajja Fatima b Darija... (Entrée pour envoyer)")
              }
              className="flex-1 bg-transparent px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
            />

            {/* Send Button: Swiss minimal tactile button */}
            <button
              onClick={() => handleSendMessage()}
              disabled={!inputMessage.trim() || isStreaming}
              className="h-8 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 font-medium text-xs transition-all flex items-center gap-1.5 active:scale-[0.98] disabled:scale-100 disabled:cursor-not-allowed shrink-0"
            >
              {isStreaming ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Envoyer</span>
            </button>

          </div>

        </div>
      </div>

    </div>
  );
};
