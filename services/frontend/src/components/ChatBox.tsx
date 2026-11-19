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
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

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
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming) {
        handleSendMessage();
      }
    }
  };

  const quickQuestions = [
    'Fin kayderrek a Hajja b dhabt?',
    'Wach 3ndek chi dwa dyal tansion katakhdih?',
    'Kif dayra l\'makla dyalek had lyamat? Wach kliti l\'mel7a?',
    'Wach 3ndek 7riq f l\'galb wla diqa f nefs?',
  ];

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#0E1524] relative overflow-hidden select-text">
      {/* Scrollable Conversation Stream */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 md:px-6 py-5 space-y-4"
      >
        <div className="max-w-2xl mx-auto space-y-4">
          {/* Case Header Notice — Swiss Minimal */}
          <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-cyan-600 flex items-center justify-center text-white font-bold text-xs tracking-tight">
                EC
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white tracking-tight">Consultation ECOS : {patient.patientName}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Dialecte: <span className="capitalize text-slate-700 dark:text-slate-300">{patient.dialect}</span> • Modèle: <span className="font-mono text-slate-700 dark:text-slate-300">Qwen2.5-3B Zero-Shot</span>
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
              {patient.sessionId}
            </span>
          </div>

          {/* Messages Timeline */}
          {messages.map((msg) => {
            const isDoctor = msg.role === 'doctor';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 group ${
                  isDoctor ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                {/* Avatar — Swiss clean */}
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    isDoctor
                      ? 'bg-slate-900 dark:bg-slate-800 text-white border border-slate-700'
                      : 'bg-cyan-600 text-white'
                  }`}
                >
                  {isDoctor ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>

                {/* Bubble — 1px border Swiss Minimalist */}
                <div
                  className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm transition-all ${
                    isDoctor
                      ? 'bg-slate-900 dark:bg-slate-800 text-white rounded-tr-none border border-slate-700/80'
                      : 'bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-none'
                  }`}
                >
                  <div className={`flex items-center justify-between gap-4 mb-1 text-[11px] ${
                    isDoctor ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                  }`}>
                    <span className="font-semibold tracking-wide">
                      {isDoctor ? 'Médecin (Vous)' : patient.patientName}
                    </span>
                    <span className="font-mono text-[10px]">{msg.timestamp}</span>
                  </div>

                  <p className="leading-relaxed whitespace-pre-wrap">
                    {msg.content}
                    {msg.streaming && (
                      <span className="inline-block w-1.5 h-3.5 ml-1 bg-cyan-500 animate-pulse align-middle" />
                    )}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={chatBottomRef} />
        </div>
      </div>

      {/* Floating Scroll-to-Bottom Button */}
      {userScrolledUp && (
        <button
          onClick={() => {
            setUserScrolledUp(false);
            scrollToBottom('smooth');
          }}
          className="absolute right-6 bottom-36 p-1.5 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-md transition-all z-20 flex items-center gap-1.5 text-xs px-2.5 font-medium cursor-pointer"
        >
          <ArrowDown className="w-3.5 h-3.5" />
          <span>Bas de page</span>
        </button>
      )}

      {/* Fixed Bottom Input Area */}
      <div className="shrink-0 bg-white dark:bg-[#0B0F19] border-t border-slate-200 dark:border-slate-800 p-3 md:p-4 z-20">
        <div className="max-w-2xl mx-auto space-y-2">
          {/* Quick Suggestion Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <span className="shrink-0 flex items-center gap-1 text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
              <Sparkles className="w-3 h-3 text-amber-500" />
              Suggéré :
            </span>
            {quickQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(q)}
                disabled={isStreaming}
                className="shrink-0 text-xs bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 transition-all disabled:opacity-50 active:scale-[0.98] cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Swiss Clinical Input Bar */}
          <div className="relative bg-white dark:bg-[#121826] border border-slate-300 dark:border-slate-700 focus-within:border-slate-600 dark:focus-within:border-slate-500 rounded-xl p-2 transition-all">
            <textarea
              ref={inputRef}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              placeholder={isStreaming ? "Hajja Fatima est en train de répondre... Vous pouvez préparer votre question" : "Posez votre question clinique en Darija ou Français… (Entrée pour envoyer, Maj+Entrée pour saut de ligne)"}
              className="w-full bg-transparent text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-sm focus:outline-none resize-none px-2 py-1 leading-relaxed"
            />

            <div className="flex items-center justify-between pt-1 px-1">
              <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                {useLiveBackend ? '● Live Gateway' : '○ Local Mock'}
              </span>

              <button
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim() || isStreaming}
                className="bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white disabled:bg-slate-200 dark:disabled:bg-slate-800 text-white dark:text-slate-900 disabled:text-slate-400 dark:disabled:text-slate-600 font-medium px-4 py-1.5 rounded-lg transition-all flex items-center gap-1.5 disabled:cursor-not-allowed active:scale-[0.98] cursor-pointer"
              >
                {isStreaming ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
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
