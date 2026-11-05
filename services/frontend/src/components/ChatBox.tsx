'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, RefreshCw, Zap, Server } from 'lucide-react';
import { ChatMessage, PatientProfile } from '@/types/clinical';

interface ChatBoxProps {
  patient: PatientProfile;
}

export const ChatBox: React.FC<ChatBoxProps> = ({ patient }) => {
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
  const [useLiveBackend, setUseLiveBackend] = useState(false);
  const [backendUrl, setBackendUrl] = useState('http://localhost:8000/api/v1/chat/message');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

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
        // Parse SSE format: data: {"token": "...", "done": ...}\n\n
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
                // If it's a raw string chunk instead of JSON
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
                content: `[Erreur de connexion]: Impossible de joindre le service (${errMsg}). Vérifiez le mode ou l'état du conteneur.`,
                streaming: false,
              }
            : msg
        )
      );
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Clinical prompt suggestions for Moroccan Darija consultation
  const quickQuestions = [
    'Fin kayderrek a Hajja b dhabt?',
    'Wach 3ndek chi dwa dyal tansion katakhdih?',
    'Kif dayra l\'makla dyalek had lyamat? Wach kliti l\'mel7a?',
    'Wach 3ndek 7riq f l\'galb wla diqa f nefs?',
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl flex flex-col h-[700px] shadow-2xl overflow-hidden">
      {/* Header with Mode Switcher */}
      <div className="bg-slate-950/70 border-b border-slate-800 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100 flex items-center gap-2 text-sm">
              Simulation Anamnèse — {patient.patientName}
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </h3>
            <p className="text-xs text-slate-400">
              Modèle: <span className="text-slate-200 font-mono">Qwen2.5-3B (Zero-Shot Darija Lock)</span>
            </p>
          </div>
        </div>

        {/* Mock vs Live Switcher */}
        <div className="flex items-center gap-2">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-1 flex items-center gap-1 text-xs">
            <button
              onClick={() => setUseLiveBackend(false)}
              className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1.5 font-medium ${
                !useLiveBackend
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              Mock SSE (Day 1)
            </button>
            <button
              onClick={() => setUseLiveBackend(true)}
              className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1.5 font-medium ${
                useLiveBackend
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Server className="w-3.5 h-3.5" />
              Live Gateway (Day 6)
            </button>
          </div>
        </div>
      </div>

      {/* Backend URL Input if Live */}
      {useLiveBackend && (
        <div className="bg-emerald-950/30 border-b border-emerald-900/40 px-4 py-2 flex items-center gap-2 text-xs">
          <span className="text-emerald-400 font-mono font-medium">Gateway URL:</span>
          <input
            type="text"
            value={backendUrl}
            onChange={(e) => setBackendUrl(e.target.value)}
            className="flex-1 bg-slate-900 border border-emerald-800/60 rounded px-2 py-0.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
          />
        </div>
      )}

      {/* Messages Timeline */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((msg) => {
          const isDoctor = msg.role === 'doctor';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                isDoctor ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold ${
                  isDoctor
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-indigo-600 text-white'
                }`}
              >
                {isDoctor ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm shadow-md transition-all ${
                  isDoctor
                    ? 'bg-emerald-600/90 text-white rounded-tr-none'
                    : 'bg-slate-800 border border-slate-700/60 text-slate-100 rounded-tl-none'
                }`}
              >
                <div className="flex items-center justify-between gap-4 mb-1 text-[11px] opacity-75">
                  <span className="font-semibold">
                    {isDoctor ? 'Médecin (Vous)' : patient.patientName}
                  </span>
                  <span>{msg.timestamp}</span>
                </div>

                <p className="leading-relaxed whitespace-pre-wrap">
                  {msg.content}
                  {msg.streaming && (
                    <span className="inline-block w-2 h-4 ml-1 bg-emerald-400 animate-pulse align-middle" />
                  )}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={chatBottomRef} />
      </div>

      {/* Quick Clinical Suggestions */}
      <div className="bg-slate-950/40 border-t border-slate-800 px-4 py-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
          <Sparkles className="w-3 h-3 text-amber-400" />
          Questions cliniques suggérées (Anamnèse ciblée):
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {quickQuestions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(q)}
              disabled={isStreaming}
              className="shrink-0 text-xs bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white px-3 py-1.5 rounded-lg border border-slate-700/50 transition-colors disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input Field */}
      <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center gap-3">
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Posez votre question clinique en Darija ou Français..."
          disabled={isStreaming}
          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 disabled:opacity-50"
        />

        <button
          onClick={() => handleSendMessage()}
          disabled={!inputMessage.trim() || isStreaming}
          className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-medium px-5 py-3 rounded-xl transition-all flex items-center gap-2 shadow-lg disabled:cursor-not-allowed"
        >
          {isStreaming ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span>Envoyer</span>
        </button>
      </div>
    </div>
  );
};
