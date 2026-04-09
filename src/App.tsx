import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Volume2, Type, Globe, User, BrainCircuit } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import CameraView from './components/CameraView';
import { getSignDescription } from './services/geminiService';
import { cn } from './lib/utils';

const DIALECTS = ["ASL", "BSL", "ISL", "FSL", "Auslan"];
const PROFICIENCY_LEVELS = ["BEGINNER", "INTERMEDIATE", "FLUENT"];

export default function App() {
  const [isTranslating, setIsTranslating] = useState(false);
  const [dialect, setDialect] = useState("ASL");
  const [proficiency, setProficiency] = useState("FLUENT");
  const [lastTranslation, setLastTranslation] = useState<string>("");
  const [history, setHistory] = useState<string[]>([]);
  const [speechText, setSpeechText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [signDescription, setSignDescription] = useState<string | null>(null);
  const [isLoadingDescription, setIsLoadingDescription] = useState(false);

  // Speech to Text (Web Speech API)
  const startListening = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert("Speech recognition not supported in this browser.");
      return;
    }

    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setSpeechText(transcript);
      handleSpeechToSign(transcript);
    };

    recognition.start();
  };

  const handleSpeechToSign = async (text: string) => {
    setIsLoadingDescription(true);
    const description = await getSignDescription(text, dialect);
    setSignDescription(description);
    setIsLoadingDescription(false);
  };

  const handleTranslation = (text: string) => {
    if (text === lastTranslation) return;
    setLastTranslation(text);
    setHistory(prev => [text, ...prev].slice(0, 10));
    
    // Text to Speech
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="min-h-screen bg-bg p-4 md:p-8 relative selection:bg-magenta selection:text-white">
      <div className="crt-overlay" />
      
      {/* Header */}
      <header className="max-w-6xl mx-auto mb-8 border-b-2 border-cyan pb-4 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-4xl md:text-6xl font-bold glitch-text tracking-tighter">
            GLITCH-SIGN_v2.0
          </h1>
          <p className="text-magenta text-xs mt-2 opacity-80">
            REAL-TIME_MULTIMODAL_SIGN_INTERPRETER // [STATUS: OPERATIONAL]
          </p>
        </div>
        
        <div className="flex flex-wrap gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-cyan/60 flex items-center gap-1">
              <Globe size={10} /> DIALECT_SELECT
            </label>
            <select 
              value={dialect} 
              onChange={(e) => setDialect(e.target.value)}
              className="bg-bg border border-cyan text-cyan text-xs p-1 outline-none focus:ring-1 focus:ring-magenta"
            >
              {DIALECTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-cyan/60 flex items-center gap-1">
              <BrainCircuit size={10} /> PROFICIENCY_LEVEL
            </label>
            <select 
              value={proficiency} 
              onChange={(e) => setProficiency(e.target.value)}
              className="bg-bg border border-cyan text-cyan text-xs p-1 outline-none focus:ring-1 focus:ring-magenta"
            >
              {PROFICIENCY_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Sign to Speech */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="relative">
            <div className="absolute -top-3 -left-3 bg-magenta text-bg px-2 py-0.5 text-[10px] font-bold z-20">
              INPUT_STREAM_01
            </div>
            <CameraView 
              onTranslation={handleTranslation} 
              dialect={dialect} 
              isTranslating={isTranslating} 
            />
            
            <div className="mt-4 flex gap-4">
              <button 
                onClick={() => setIsTranslating(!isTranslating)}
                className={cn(
                  "pixel-button flex-1 flex items-center justify-center gap-2",
                  isTranslating ? "bg-magenta text-white" : "bg-cyan text-bg"
                )}
              >
                {isTranslating ? "STOP_INTERPRETATION" : "START_INTERPRETATION"}
              </button>
            </div>
          </div>

          <div className="pixel-border p-4 bg-bg/50">
            <h3 className="text-magenta text-xs font-bold mb-2 flex items-center gap-2">
              <Type size={14} /> RECENT_TRANSLATIONS
            </h3>
            <div className="h-32 overflow-y-auto font-mono text-sm space-y-1 custom-scrollbar">
              <AnimatePresence mode="popLayout">
                {history.map((text, i) => (
                  <motion.div
                    key={`${text}-${i}`}
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    className="flex items-center gap-2 border-l-2 border-cyan/30 pl-2"
                  >
                    <span className="text-[10px] text-cyan/40">[{new Date().toLocaleTimeString([], { hour12: false })}]</span>
                    <span className={i === 0 ? "text-cyan font-bold" : "text-cyan/60"}>{text}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
              {history.length === 0 && (
                <p className="text-cyan/20 italic">WAITING_FOR_DATA...</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Speech to Sign */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="pixel-border p-6 bg-bg/50 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="text-magenta text-xs font-bold flex items-center gap-2">
                <Volume2 size={14} /> SPEECH_TO_SIGN
              </h3>
              <div className={cn("w-2 h-2 rounded-full", isListening ? "bg-red-500 animate-ping" : "bg-cyan/20")} />
            </div>

            <div className="relative">
              <textarea
                value={speechText}
                onChange={(e) => setSpeechText(e.target.value)}
                placeholder="TYPE_OR_SPEAK_HERE..."
                className="w-full h-32 bg-bg border border-cyan/50 p-3 text-cyan text-sm outline-none focus:border-magenta resize-none font-mono"
              />
              <button 
                onClick={startListening}
                disabled={isListening}
                className="absolute bottom-3 right-3 p-2 bg-cyan text-bg hover:bg-magenta hover:text-white transition-colors disabled:opacity-50"
              >
                {isListening ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
            </div>

            <button 
              onClick={() => handleSpeechToSign(speechText)}
              disabled={!speechText || isLoadingDescription}
              className="pixel-button w-full flex items-center justify-center gap-2"
            >
              {isLoadingDescription ? "GENERATING_SIGN..." : "TRANSLATE_TO_SIGN"}
            </button>
          </div>

          <div className="pixel-border p-6 bg-magenta/5 flex-1 min-h-[300px] relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-magenta/20 animate-scanline" />
            <h3 className="text-magenta text-xs font-bold mb-4 flex items-center gap-2">
              <User size={14} /> SIGN_VISUALIZER
            </h3>
            
            <div className="flex flex-col items-center justify-center h-full text-center p-4">
              <AnimatePresence mode="wait">
                {signDescription ? (
                  <motion.div
                    key={signDescription}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                  >
                    <div className="text-cyan text-lg font-bold border-b border-cyan/30 pb-2">
                      {speechText.toUpperCase()}
                    </div>
                    <p className="text-cyan/80 text-sm leading-relaxed font-mono italic">
                      {signDescription}
                    </p>
                    <div className="grid grid-cols-3 gap-2 pt-4">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="aspect-square border border-magenta/30 bg-magenta/10 flex items-center justify-center">
                          <span className="text-[10px] text-magenta/40">FRAME_0{i}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  <div className="text-cyan/20 flex flex-col items-center gap-4">
                    <BrainCircuit size={48} className="opacity-20" />
                    <p className="text-xs">AWAITING_INPUT_FOR_VISUALIZATION</p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>

      {/* Footer / System Stats */}
      <footer className="max-w-6xl mx-auto mt-12 border-t border-cyan/30 pt-4 flex flex-wrap justify-between text-[10px] text-cyan/40 font-mono">
        <div className="flex gap-4">
          <span>SYSTEM_LATENCY: 42ms</span>
          <span>AI_CONFIDENCE: 98.4%</span>
          <span>UPTIME: 99.9%</span>
        </div>
        <div>
          © 2026 NEURAL_SIGN_DYNAMICS // ALL_RIGHTS_RESERVED
        </div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 255, 255, 0.05);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: var(--cyan);
        }
        @keyframes scanline {
          0% { top: 0; }
          100% { top: 100%; }
        }
        .animate-scanline {
          animation: scanline 4s linear infinite;
        }
      `}</style>
    </div>
  );
}
