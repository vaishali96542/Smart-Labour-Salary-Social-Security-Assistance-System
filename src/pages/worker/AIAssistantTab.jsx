import React, { useState, useEffect, useRef } from 'react';
import { useAppContext, getSafeWorker } from '../../context/AppContext';
import { processSpokenVoiceQuery, calculateWorkerLedger } from '../../services/IvrEngine';

export default function AIAssistantTab() {
  const { state, dispatch } = useAppContext();
  const user = state.currentUser;
  const worker = getSafeWorker(state, user?.punchingId || '1025');
  const ledger = calculateWorkerLedger(state, worker.punchingId);

  // STRICT LANGUAGE RULE: Default is strictly Hindi ('hi')
  const [lang, setLang] = useState('hi');
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [transcriptInput, setTranscriptInput] = useState('');
  const [escalationSuccess, setEscalationSuccess] = useState('');

  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);

  /* ── Initial Chat Message (Strictly Hindi Default) ── */
  const [messages, setMessages] = useState([
    {
      id: 'welcome-hi-1',
      sender: 'ai',
      text: `नमस्ते ${worker.name} जी! मैं आपका टू-वे वॉयस असिस्टेंट हूँ। आप मुझसे अपनी सैलरी, हाजिरी, या पीएफ के बारे में पूछ सकते हैं।`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  /* ── Auto-scroll to latest message ── */
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isListening]);

  /* ── Speech Synthesis: Window.speechSynthesis ── */
  const speakText = (text, targetLang = lang) => {
    if (!speechEnabled || !window.speechSynthesis || !text) return;

    try {
      // ✅ Always cancel queued audio before playing new message — prevents overlap
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate  = 0.95;
      utterance.pitch = 1.0;

      // Wait for voices to load on first call (mobile browsers are slow)
      const tryWithVoices = () => {
        const voices = window.speechSynthesis.getVoices();

        if (targetLang === 'hi') {
          utterance.lang = 'hi-IN';
          const hindiVoice = voices.find(
            (v) =>
              v.lang.toLowerCase().includes('hi') ||
              v.name.toLowerCase().includes('hindi') ||
              v.name.toLowerCase().includes('lekha') ||
              v.name.toLowerCase().includes('kalpana') ||
              v.name.toLowerCase().includes('neerja')
          );
          if (hindiVoice) utterance.voice = hindiVoice;
        } else {
          utterance.lang = 'en-IN';
          const englishVoice = voices.find(
            (v) =>
              v.lang.toLowerCase() === 'en-in' ||
              v.name.toLowerCase().includes('india') ||
              v.lang.toLowerCase().startsWith('en')
          );
          if (englishVoice) utterance.voice = englishVoice;
        }

        window.speechSynthesis.speak(utterance);
      };

      // If voices not yet loaded, wait for voiceschanged event then retry
      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.onvoiceschanged = null;
          tryWithVoices();
        };
      } else {
        tryWithVoices();
      }
    } catch (err) {
      console.warn('Speech synthesis error:', err);
    }
  };

  /* ── Web Speech API: Speech Recognition ── */
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';

      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setIsListening(false);
        handleUserQuery(transcript);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
    }
  }, [lang]);

  const toggleListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Browser Web Speech API is not supported in this browser. Please type your query in Hindi or English.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        if (recognitionRef.current) {
          recognitionRef.current.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
          recognitionRef.current.start();
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  /* ── Process Query with Phase 5 Conversational Logic Engine ── */
  const handleUserQuery = (text) => {
    if (!text || !text.trim()) return;
    const query = text.trim();

    // 1. Instant Stop Command check ("Ruko", "Stop", "Chup", "Bas", "रुको", "स्टॉप", "बस")
    const stopKeywords = ['ruko', 'stop', 'chup', 'bas', 'रुको', 'स्टॉप', 'बस', 'शांत'];
    const lower = query.toLowerCase();
    if (stopKeywords.some((w) => lower === w || lower.startsWith(w + ' ') || lower.endsWith(' ' + w))) {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setTranscriptInput('');
      setMessages((prev) => [
        ...prev,
        {
          id: `user-${Date.now()}`,
          sender: 'worker',
          text: query,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
        {
          id: `ai-${Date.now() + 1}`,
          sender: 'ai',
          text: 'ऑडियो रोक दिया गया है (Playback Halted).',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      return;
    }

    // Check language switches
    if (lower.includes('speak in english') || lower.includes('english me bolo') || lower.includes('in english')) {
      setLang('en');
    } else if (lower.includes('speak in hindi') || lower.includes('hindi me bolo') || lower.includes('हिन्दी में बोलो')) {
      setLang('hi');
    }

    const userMessage = {
      id: `user-${Date.now()}`,
      sender: 'worker',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Evaluate using Phase 5 IvrEngine
    const parsed = processSpokenVoiceQuery(query, state, worker.punchingId);

    const chosenText = lang === 'hi' ? parsed.textHi : parsed.textHinglish;

    const aiMessage = {
      id: `ai-${Date.now() + 1}`,
      sender: 'ai',
      text: chosenText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      canEscalate: parsed.action === 'ESCALATE' || !parsed.topic || parsed.topic === 'unmatched',
      originalQuery: query,
      topic: parsed.topic,
    };

    setMessages((prev) => [...prev, userMessage, aiMessage]);
    setTranscriptInput('');

    // Trigger Speech Synthesis
    speakText(chosenText, lang);
  };

  /* ── Escalation to HR Handler ── */
  const handleEscalateToHR = (queryText, aiResponseText) => {
    const ticketId = `TKT-${worker.punchingId}-${Math.floor(100 + Math.random() * 900)}`;
    const newTicket = {
      id: ticketId,
      raisedBy: worker.punchingId,
      workerName: worker.name,
      subject: `Worker Voice Dispute: "${(queryText || 'Query').slice(0, 45)}..."`,
      status: 'Escalated',
      priority: 'High',
      createdAt: new Date().toISOString(),
      messages: [
        { sender: 'worker', text: queryText || 'Worker escalated inquiry', timestamp: new Date().toISOString() },
        { sender: 'ai', text: aiResponseText, timestamp: new Date().toISOString() },
      ],
    };

    dispatch({ type: 'ADD_TICKET', payload: newTicket });

    const confirmationText =
      lang === 'hi'
        ? `आपकी शिकायत HR एडमिन पूजा शर्मा के पास टिकट #${ticketId} के रूप में दर्ज कर दी गई है। HR टीम इसकी शीघ्र जाँच करेगी।`
        : `Your support ticket #${ticketId} has been escalated directly to HR Admin Pooja. HR will investigate and resolve this grievance.`;

    setMessages((prev) => [
      ...prev,
      {
        id: `sys-${Date.now()}`,
        sender: 'system',
        text: confirmationText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);

    speakText(confirmationText, lang);
    setEscalationSuccess(`✓ Ticket #${ticketId} created in HR Admin Suite.`);
    setTimeout(() => setEscalationSuccess(''), 5000);
  };

  /* ── Quick Chips testing Phase 5 Strict Rules ── */
  const quickChips = [
    { label: 'सैलरी (Point-to-Point)', query: 'Mera salary kitna hai?' },
    { label: 'हाजिरी (Point-to-Point)', query: 'Meri haziri kitni hai?' },
    { label: 'पीएफ (Point-to-Point)', query: 'Mera PF kitna kata?' },
    { label: 'पूरा विवरण (Full Detail)', query: 'Pura detail batao' },
    { label: 'अवधि स्पष्टीकरण (Clarification)', query: 'Kya yeh 2 mahine ka hai?' },
    { label: 'रुको / Stop', query: 'Ruko' },
    { label: 'Speak in English', query: 'Speak in English' },
  ];

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6 space-y-4">
      {/* ── Top Bar ── */}
      <div className="flex flex-col gap-3 rounded-2xl border border-industrial-800 bg-industrial-900/60 p-4 sm:flex-row sm:items-center sm:justify-between shadow-xl backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-industrial-800 text-white shadow-lg shadow-blue-500/20">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 100-6 3 3 0 000 6z" />
            </svg>
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-industrial-950" />
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white sm:text-base">
                टू-वे वॉयस असिस्टेंट (Phase 5 Upgraded Logic)
              </h2>
              <span className="rounded-full bg-emerald-950/80 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-700/50">
                Point-to-Point Mode
              </span>
            </div>
            <p className="text-xs text-industrial-400">
              {lang === 'hi'
                ? 'सटीक उत्तर (Direct Answers Only) &bull; तुरंत रुकने के लिए "रुको" बोलें'
                : 'Direct Answers Only &bull; Say "Stop" to halt audio immediately'}
            </p>
          </div>
        </div>

        {/* Mute Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (speechEnabled) window.speechSynthesis?.cancel();
              setSpeechEnabled(!speechEnabled);
            }}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-theme ${
              speechEnabled
                ? 'border-blue-700/70 bg-blue-950/50 text-blue-300'
                : 'border-industrial-700 bg-industrial-900 text-industrial-500'
            }`}
          >
            {speechEnabled ? 'आवाज़ चालू (Active)' : 'म्यूट (Muted)'}
          </button>
        </div>
      </div>

      {/* ── Quick Chips ── */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-industrial-400">
          फेज 5 त्वरित प्रॉम्प्ट्स (Phase 5 Direct Answer Chips):
        </p>
        <div className="flex flex-wrap gap-2">
          {quickChips.map((chip, idx) => (
            <button
              key={idx}
              onClick={() => handleUserQuery(chip.query)}
              className="group flex items-center gap-1.5 rounded-full border border-industrial-800 bg-industrial-900/80 px-3.5 py-1.5 text-xs text-industrial-300 shadow-sm transition-theme hover:border-blue-500 hover:bg-industrial-800 hover:text-white"
            >
              <span className="text-blue-400 group-hover:scale-110 transition-transform">💬</span>
              <span>{chip.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Messages Container ── */}
      <div className="h-[420px] overflow-y-auto rounded-2xl border border-industrial-800/80 bg-industrial-950/80 p-4 space-y-4 shadow-inner">
        {messages.map((msg) => {
          const isUser = msg.sender === 'worker';
          const isSystem = msg.sender === 'system';

          if (isSystem) {
            return (
              <div
                key={msg.id}
                className="mx-auto my-2 max-w-lg rounded-xl border border-emerald-800/60 bg-emerald-950/40 p-3 text-center text-xs text-emerald-300 shadow"
              >
                <div className="flex items-center justify-center gap-1.5 font-bold mb-0.5">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  शिकायत दर्ज (Ticket Escalated)
                </div>
                {msg.text}
              </div>
            );
          }

          return (
            <div
              key={msg.id}
              className={`flex gap-3 text-xs ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-xs font-bold text-white shadow">
                  AI
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl p-4 shadow-md ${
                  isUser
                    ? 'bg-industrial-800 text-white border border-industrial-700'
                    : 'bg-industrial-900/90 text-industrial-100 border border-industrial-800'
                }`}
              >
                <div className="flex items-center justify-between gap-4 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-industrial-400">
                    {isUser ? `${worker.name} (आवाज़ / इनपुट)` : 'स्मार्ट लेबर एआई (Voice AI)'}
                  </span>
                  <span className="text-[10px] text-industrial-500 font-mono">{msg.timestamp}</span>
                </div>

                <p className="leading-relaxed text-sm whitespace-pre-line">{msg.text}</p>

                {/* AI Audio Replay & Escalation Controls */}
                {!isUser && (
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-industrial-800/80 pt-2.5">
                    <button
                      onClick={() => speakText(msg.text, lang)}
                      className="flex items-center gap-1 text-[11px] font-semibold text-industrial-400 hover:text-blue-400"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      फिर से सुनें (Listen Again)
                    </button>

                    {msg.canEscalate && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-industrial-500">
                          {lang === 'hi' ? 'संतुष्ट नहीं हैं?' : 'Satisfied?'}
                        </span>
                        <button
                          onClick={() => handleEscalateToHR(msg.originalQuery, msg.text)}
                          className="flex items-center gap-1 rounded-lg border border-rose-700/60 bg-rose-950/40 px-2.5 py-1 text-[11px] font-bold text-rose-300 transition-theme hover:border-rose-500 hover:bg-rose-900/60"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                          No (Escalate to HR)
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {isUser && (
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-industrial-700 text-xs font-bold text-white">
                  {worker.name?.charAt(0)}
                </div>
              )}
            </div>
          );
        })}
        <div ref={chatEndRef} />
      </div>

      {/* ── Listening Status ── */}
      {isListening && (
        <div className="flex items-center justify-center gap-3 rounded-xl border border-blue-600/50 bg-blue-950/60 p-3 text-xs text-blue-300 animate-pulse">
          <span className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500" />
          </span>
          <span>
            {lang === 'hi'
              ? 'आपकी आवाज़ सुन रहा हूँ (हिन्दी)... कृपया बोलें!'
              : 'Listening to your spoken voice in English... Speak now!'}
          </span>
        </div>
      )}

      {/* ── Mic & Input ── */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleUserQuery(transcriptInput);
        }}
        className="flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleListening}
          className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl shadow-lg transition-theme ${
            isListening
              ? 'bg-rose-600 text-white ring-4 ring-rose-500/40 animate-pulse'
              : 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white hover:from-blue-500 hover:to-indigo-500 shadow-blue-600/25'
          }`}
          title={isListening ? 'सुनना बंद करें' : 'माइक दबाकर बोलें'}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 100-6 3 3 0 000 6z" />
          </svg>
        </button>

        <input
          type="text"
          value={transcriptInput}
          onChange={(e) => setTranscriptInput(e.target.value)}
          placeholder={
            lang === 'hi'
              ? 'माइक दबाकर बोलें या यहाँ लिखें (जैसे: Mera salary kitna hai?)...'
              : 'Tap mic to speak or type query here...'
          }
          className="flex-1 rounded-2xl border border-industrial-800 bg-industrial-900/80 px-4 py-3 text-xs sm:text-sm text-white placeholder-industrial-500 outline-none transition-theme focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
        />

        <button
          type="submit"
          disabled={!transcriptInput.trim()}
          className="flex h-12 px-5 items-center justify-center rounded-2xl bg-industrial-800 font-bold text-xs text-white border border-industrial-700 transition-theme hover:bg-industrial-700 disabled:opacity-40"
        >
          {lang === 'hi' ? 'पूछें' : 'Ask'}
        </button>
      </form>

      {/* Escalation Alert */}
      {escalationSuccess && (
        <div className="rounded-xl border border-emerald-700/60 bg-emerald-950/60 p-3 text-xs text-emerald-300 text-center animate-fade-in">
          {escalationSuccess}
        </div>
      )}
    </div>
  );
}
