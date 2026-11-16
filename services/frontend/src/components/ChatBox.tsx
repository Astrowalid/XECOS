'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Bot, User, Sparkles, RefreshCw, ArrowDown } from 'lucide-react';
import { ChatMessage, PatientProfile } from '@/types/clinical';

interface ChatBoxProps {
  patient: PatientProfile;
  useLiveBackend: boolean;
  backendUrl: string;
}

export const ChatBox: React.FC<ChatBoxProps> = ({
  patient,
  useLiveBackend,
  backendUrl,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'patient',
      content: 'Salam a si l\'tbib. Rasi kayderni men lor bzaf w melli kanoud kan7ess b dwekh...',
      timestamp: '10:00',
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [userScrolledUp, setUserScrolledUp] = useState(false);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Check if user is scrolling up to prevent jarring autoscrolls
  const handleScroll = useCallback(() => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 120;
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
      console.error('Streaming error:', err);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === patientResponseId
            ? {
                ...msg,
                content: `[Erreur de connexion]: Impossible de joindre le service (${errMsg}). Vérifiez l'état du conteneur ou repassez en mode Mock.`,
                streaming: false,
              }
            : msg
        )
      );
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const quickQuestions = [
    'Fin kayderrek a Hajja b dhabt?',
    'Wach 3ndek chi dwa dyal tansion katakhdih?',
    'Kif dayra l\'makla dyalek had lyamat? Wach kliti l\'mel7a?',
    'Wach 3ndek 7riq f l\'galb wla diqa f nefs?',
  ];

  return (
    <div className="flex flex-col h-full bg-slate-950 relative overflow-hidden select-text">
      {/* Scrollable Conversation Stream (Scroll up/down freely) */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 md:px-8 py-6 space-y-6"
      >
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Case Header Notice (Claude Style) */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 text-xs text-slate-300 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-semibold">
                EF
              </div>
              <div>
                <p className="font-semibold text-white">Consultation ECOS : {patient.patientName}</p>
                <p className="text-[11px] text-slate-400">
                  Dialecte: <span className="capitalize text-slate-200">{patient.dialect}</span> • Modèle: <span className="font-mono text-slate-200">Qwen2.5-3B Zero-Shot Lock</span>
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-1 rounded bg-slate-800 text-slate-400 border border-slate-700">
              Session: {patient.sessionId}
            </span>
          </div>

          {/* Messages Timeline */}
          {messages.map((msg) => {
            const isDoctor = msg.role === 'doctor';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3.5 group ${
                  isDoctor ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-semibold shadow-md ${
                    isDoctor
                      ? 'bg-[#0F172A] text-white ring-1 ring-cyan-500/20'
                      : 'bg-cyan-700 text-white'
                  }`}
                >
                  {isDoctor ? <User className="w-4 h-4 text-cyan-300" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Bubble Container */}
                <div
                  className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-5 py-3.5 text-sm shadow-md transition-all ${
                    isDoctor
                      ? 'bg-[#0F172A] text-white rounded-tr-none border border-slate-800'
                      : 'bg-white dark:bg-[#0B132B] border border-cyan-100/70 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-none'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 mb-1.5 text-[11px] opacity-75">
                    <span className="font-semibold tracking-wide">
                      {isDoctor ? 'Médecin (Vous)' : patient.patientName}
                    </span>
                    <span className="font-mono">{msg.timestamp}</span>
                  </div>

                  <p className="leading-relaxed whitespace-pre-wrap text-[13.5px]">
                    {msg.content}
                    {msg.streaming && (
                      <span className="inline-block w-2 h-4 ml-1 bg-cyan-400 animate-pulse align-middle rounded-sm" />
                    )}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={chatBottomRef} />
        </div>
      </div>

      {/* Floating Scroll-to-Bottom Button if Scrolled Up */}
      {userScrolledUp && (
        <button
          onClick={() => {
            setUserScrolledUp(false);
            scrollToBottom('smooth');
          }}
          className="absolute right-6 bottom-36 p-2 rounded-full bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 shadow-xl transition-all z-20 flex items-center gap-1.5 text-xs px-3"
        >
          <ArrowDown className="w-3.5 h-3.5" />
          <span>Bas de page</span>
        </button>
      )}

      {/* Fixed Bottom Input Area (Never Moves When Scrolling) */}
      <div className="shrink-0 bg-white/80 dark:bg-[#0B132B]/95 border-t border-cyan-100/70 dark:border-slate-800/80 p-3 md:p-4 z-20 backdrop-blur-md">
        <div className="max-w-3xl mx-auto space-y-2.5">
          {/* Quick Clinical Suggestions Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <span className="shrink-0 flex items-center gap-1 text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              <Sparkles className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
              Suggéré :
            </span>
            {quickQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(q)}
                disabled={isStreaming}
                className="shrink-0 text-xs bg-slate-100 dark:bg-slate-900 hover:bg-cyan-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-cyan-800 dark:hover:text-cyan-300 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-800 hover:border-cyan-300 dark:hover:border-slate-700 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Claude-Style Input Bar */}
          <div className="relative bg-white dark:bg-[#101827] border border-slate-300 dark:border-slate-700/80 focus-within:border-cyan-600 dark:focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-500/20 rounded-2xl p-2 transition-all shadow-xl">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              placeholder="Posez votre question clinique en Darija ou Français... (Entrée pour envoyer, Maj+Entrée pour saut de ligne)"
              disabled={isStreaming}
              className="w-full bg-transparent text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm focus:outline-none resize-none px-2 py-1 leading-relaxed disabled:opacity-50"
            />

            <div className="flex items-center justify-between pt-1 px-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="text-[10px] font-mono">
                {useLiveBackend ? '● Live Gateway' : '○ Local Mock'}
              </span>

              <button
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim() || isStreaming}
                className="bg-[#0F172A] hover:bg-[#1E293B] disabled:bg-slate-200 dark:disabled:bg-slate-800 text-white disabled:text-slate-400 font-semibold px-4 py-1.5 rounded-xl transition-all flex items-center gap-1.5 shadow-md disabled:cursor-not-allowed ring-1 ring-cyan-500/30 cursor-pointer"
              >
                {isStreaming ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                ) : (
                  <Send className="w-3.5 h-3.5 text-cyan-400 stroke-[2.5]" />
                )}
                <span className="text-xs">Envoyer</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
