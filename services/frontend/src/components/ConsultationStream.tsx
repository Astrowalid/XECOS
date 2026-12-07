'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Send, 
  Mic, 
  MicOff,
  Volume2,
  Sparkles, 
  RefreshCw, 
  ArrowDown, 
  User, 
  Bot, 
  CheckCheck,
  RotateCcw
} from 'lucide-react';
import { ChatMessage, PatientProfile, Dialect } from '@/types/clinical';

// Web Speech API interfaces
interface IWindow extends Window {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  webkitSpeechRecognition?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  SpeechRecognition?: any;
}

interface ConsultationStreamProps {
  patient: PatientProfile;
  useLiveBackend?: boolean;
  backendUrl?: string;
  onUpdateDialect?: (dialect: Dialect) => void;
}

export const ConsultationStream: React.FC<ConsultationStreamProps> = ({
  patient,
  useLiveBackend = true,
  backendUrl = '/api/v1/chat/message',
}) => {
  const getInitialGreeting = () => {
    if (patient.chiefComplaint) {
      if (patient.dialect === 'french') {
        return `Bonjour Docteur. ${patient.chiefComplaint}.`;
      }
      return `Salam a si l'tbib. ${patient.chiefComplaint}.`;
    }
    return patient.dialect === 'french'
      ? "Bonjour Docteur. J'ai très mal à la tête depuis deux jours et dès que je me lève j'ai des vertiges..."
      : "Salam a si l'tbib. Rasi kayderni men lor bzaf w melli kanoud kan7ess b dwekh kbira...";
  };

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'patient',
      content: getInitialGreeting(),
      timestamp: '08:00',
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [userScrolledUp, setUserScrolledUp] = useState(false);
  
  // Voice Audio States
  const [isListening, setIsListening] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Initialize Speech Recognition if supported
  useEffect(() => {
    const win = typeof window !== 'undefined' ? (window as unknown as IWindow) : null;
    const SpeechRecognition = win?.SpeechRecognition || win?.webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      // Set recognition language based on patient dialect
      recognition.lang = patient.dialect === 'french' ? 'fr-FR' : 'ar-MA';

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputMessage((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
        setIsListening(false);
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onerror = (event: any) => {
        console.error("Speech recognition error:", event?.error, event);
        setIsListening(false);
        if (event?.error === 'not-allowed' || event?.error === 'service-not-allowed') {
          alert("Accès au microphone refusé ou service vocal bloqué par le navigateur. Vérifiez les permissions du micro (icône cadenas dans la barre d'adresse) ou utilisez Chrome/Edge.");
        } else if (event?.error === 'audio-capture') {
          alert("Aucun microphone détecté sur cet appareil.");
        } else if (event?.error === 'network') {
          alert("Erreur réseau du service de reconnaissance vocale du navigateur.");
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [patient.dialect]);

  // Toggle Voice Input (STT)
  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("La reconnaissance vocale n'est pas prise en charge sur votre navigateur (veuillez utiliser Chrome ou Edge).");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.lang = patient.dialect === 'french' ? 'fr-FR' : 'ar-MA';
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e) {
        console.error("Speech recognition start failed:", e);
        setIsListening(false);
      }
    }
  };

  // Text-To-Speech (TTS) for patient responses
  const playSpeechSynthesis = (text: string, messageId: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      alert("La synthèse vocale n'est pas supportée par ce navigateur.");
      return;
    }

    // If already playing this message, cancel it
    if (speakingMessageId === messageId) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }

    window.speechSynthesis.cancel(); // Stop any previous speech
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Choose appropriate voice/language
    if (patient.dialect === 'french') {
      utterance.lang = 'fr-FR';
    } else {
      // Arabic voice for Darija
      utterance.lang = 'ar-SA';
    }

    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);

    setSpeakingMessageId(messageId);
    window.speechSynthesis.speak(utterance);
  };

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

    try {
      if (useLiveBackend) {
        const response = await fetch(backendUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'text/event-stream',
          },
          body: JSON.stringify({
            session_id: patient.sessionId,
            message: text,
            dialect: patient.dialect,
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder('utf-8');

        if (!reader) {
          throw new Error('No reader available from response');
        }

        let accumulatedContent = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.slice(6).trim();
              if (dataStr === '[DONE]') {
                continue;
              }

              try {
                const parsed = JSON.parse(dataStr);
                const token = parsed.token || parsed.delta || parsed.content || '';
                accumulatedContent += token;

                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === patientResponseId
                      ? { ...msg, content: accumulatedContent, streaming: true }
                      : msg
                  )
                );
              } catch {
                accumulatedContent += dataStr;
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === patientResponseId
                      ? { ...msg, content: accumulatedContent, streaming: true }
                      : msg
                  )
                );
              }
            }
          }
        }

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === patientResponseId
              ? { ...msg, content: accumulatedContent, streaming: false }
              : msg
          )
        );
      } else {
        // Mock fallback if offline
        const mockFallback = patient.dialect === 'french'
          ? "Oui docteur, la douleur est apparue il y a 2 jours. J'ai arrêté mon traitement contre la tension la semaine dernière car je n'avais plus de boîte."
          : "Ih a si tbib, rasi kayderni bzaf men lor w dwekh katchedni melli kanweqef. 9te3t dwa d tansion simana hadi 7it sala liya.";

        let currentMock = '';
        const words = mockFallback.split(' ');
        for (let i = 0; i < words.length; i++) {
          currentMock += (i === 0 ? '' : ' ') + words[i];
          const snap = currentMock;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === patientResponseId ? { ...m, content: snap, streaming: true } : m
            )
          );
          await new Promise((r) => setTimeout(r, 45));
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === patientResponseId ? { ...m, streaming: false } : m
          )
        );
      }
    } catch (err) {
      console.error('Error during consultation chat streaming:', err);
      const fallbackError = patient.dialect === 'french'
        ? "Docteur, je ne me sens vraiment pas bien... Pouvez-vous répéter votre question ?"
        : "A si tbib mafehmtch mezyan, rasi kayderni bzaf ma9dertch nrekkez...";
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === patientResponseId
            ? { ...msg, content: fallbackError, streaming: false }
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
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const activeQuickQuestions = patient.dialect === 'french'
    ? [
        "Depuis quand avez-vous mal à la tête ?",
        "Prenez-vous un traitement pour l'hypertension ?",
        "Avez-vous des nausées ou des troubles visuels ?",
        "Avez-vous mesuré votre tension récemment ?",
      ]
    : [
        "Fina blasa kayderek rasek bedabt ?",
        "Wach katakhdi dwa dyal la tension ?",
        "Wach kayn teqya wla dbaba f l'3inine ?",
        "Wach 3berti la tension lyouma ?",
      ];

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50/50 dark:bg-slate-950/40 overflow-hidden relative">
      
      {/* 1. Speech Transcript Stream (Messages List) */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-4"
      >
        <div className="max-w-3xl mx-auto space-y-4">
          
          {/* Welcome Banner */}
          <div className="text-center py-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium border border-slate-200 dark:border-slate-700">
              <Sparkles className="w-3.5 h-3.5 text-cyan-500" />
              Dialogue Clinique ECOS avec {patient.patientName} ({patient.dialect.toUpperCase()})
            </span>
          </div>

          {/* Messages */}
          {messages.map((msg) => {
            const isDoctor = msg.role === 'doctor';
            const isSpeakingThis = speakingMessageId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 group ${
                  isDoctor ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold shadow-xs ${
                    isDoctor
                      ? 'bg-slate-900 dark:bg-slate-800 text-white border border-slate-700'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {isDoctor ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div
                  className={`max-w-[85%] sm:max-w-[80%] transition-all ${
                    isDoctor
                      ? 'bg-slate-900 dark:bg-slate-800 text-white rounded-2xl rounded-tr-none px-4 py-3 border border-slate-700/80 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-2xl rounded-tl-none px-4 py-3 shadow-xs'
                  }`}
                >
                  {/* Sender, Timestamp & Voice Playback */}
                  <div
                    className={`flex items-center justify-between gap-4 mb-1.5 text-xs ${
                      isDoctor ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span className="font-semibold tracking-wide">
                      {isDoctor ? 'Dr. Candidat (Vous)' : patient.patientName}
                    </span>
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span>{msg.timestamp}</span>
                      {isDoctor ? (
                        <CheckCheck className="w-3.5 h-3.5 text-cyan-400" />
                      ) : (
                        /* Text-to-speech icon for patient message */
                        <button
                          type="button"
                          onClick={() => playSpeechSynthesis(msg.content, msg.id)}
                          title={isSpeakingThis ? "Arrêter la voix" : "Écouter la réponse du patient"}
                          className={`p-1 rounded-md transition-colors ${
                            isSpeakingThis 
                              ? 'text-cyan-500 bg-cyan-50 dark:bg-cyan-950 animate-pulse' 
                              : 'text-slate-400 hover:text-cyan-600 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Body Text */}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap font-normal">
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

      {/* Floating Scroll-to-Bottom button */}
      {userScrolledUp && (
        <button
          onClick={() => {
            setUserScrolledUp(false);
            scrollToBottom('smooth');
          }}
          className="absolute right-6 bottom-32 p-2 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-md transition-all z-20 flex items-center gap-1.5 text-xs font-semibold"
        >
          <ArrowDown className="w-4 h-4 text-cyan-500" />
          <span>Bas de page</span>
        </button>
      )}

      {/* 2. Bottom Clinical Input & Suggestions Section */}
      <div className="shrink-0 p-4 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 z-20">
        <div className="max-w-3xl mx-auto space-y-2.5">
          
          {/* Quick Suggestion Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            <span className="shrink-0 flex items-center gap-1 text-[11px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
              <Sparkles className="w-3 h-3 text-cyan-500" />
              Suggestions :
            </span>
            {activeQuickQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(q)}
                disabled={isStreaming}
                className="shrink-0 text-xs bg-slate-50 dark:bg-slate-800 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 text-slate-700 dark:text-slate-300 hover:text-cyan-700 dark:hover:text-cyan-300 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 transition-all disabled:opacity-50 font-medium"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Clinical Input Bar with Microphone (STT) and Send */}
          <div className="relative flex items-center bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus-within:border-cyan-500 dark:focus-within:border-cyan-500 focus-within:ring-2 focus-within:ring-cyan-500/20 rounded-2xl px-2.5 py-1.5 transition-all">
            
            {/* Speech-to-Text Microphone Button */}
            <button
              type="button"
              onClick={toggleListening}
              title={isListening ? "Arrêter la dictée vocale" : `Dicter en ${patient.dialect === 'french' ? 'Français' : 'Darija'}`}
              className={`p-2 rounded-xl transition-all ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse shadow-md shadow-rose-500/30'
                  : 'text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {/* Input Field */}
            <input
              ref={inputRef}
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isListening
                  ? "Dictée vocale en cours... Parlez maintenant."
                  : patient.dialect === 'french'
                  ? (isStreaming ? `${patient.patientName} vous répond...` : "Posez une question en français... (Entrée pour envoyer)")
                  : (isStreaming ? `${patient.patientName} katjaweb...` : `Souwel ${patient.patientName} b Darija... (Entrée pour envoyer)`)
              }
              className="flex-1 bg-transparent px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
            />

            {/* Send Button */}
            <button
              onClick={() => handleSendMessage()}
              disabled={!inputMessage.trim() || isStreaming}
              className="h-9 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-500 dark:hover:bg-cyan-600 text-white disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 font-semibold text-xs transition-all flex items-center gap-1.5 shadow-sm disabled:shadow-none shrink-0"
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
