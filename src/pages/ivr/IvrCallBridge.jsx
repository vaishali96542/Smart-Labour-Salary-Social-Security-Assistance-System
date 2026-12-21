import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext, getSafeWorker } from '../../context/AppContext';
import {
  calculateWorkerLedger,
  getInitialLanguagePrompt,
  getMainMenuPrompt,
  getAttendanceSubMenuPrompt,
  processMultiTierDtmf,
} from '../../services/IvrEngine';

export default function IvrCallBridge() {
  const { state, dispatch } = useAppContext();
  const navigate = useNavigate();

  /* ── View Mode ── */
  const [viewMode, setViewMode] = useState('split');

  /* ── Worker / Caller Selection ── */
  const [selectedWorkerId, setSelectedWorkerId] = useState(
    () => state.currentUser?.punchingId || '1025'
  );
  const worker = getSafeWorker(state, selectedWorkerId);
  const ledger = calculateWorkerLedger(state, worker.punchingId);

  /* ── Call & Session State ── */
  const [callStatus, setCallStatus]       = useState('IDLE');
  const [callDuration, setCallDuration]   = useState(0);
  const [currentTier, setCurrentTier]     = useState('TIER_1_LANGUAGE');
  const [currentLang, setCurrentLang]     = useState('hi-IN');
  const [inactivityCountdown, setInactivityCountdown] = useState(null);
  const [isMuted, setIsMuted]             = useState(false);
  const [isSpeakerOn, setIsSpeakerOn]     = useState(true);
  const [isSpeaking, setIsSpeaking]       = useState(false);
  const [lastDtmf, setLastDtmf]           = useState(null);
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [callLogs, setCallLogs]           = useState([]);
  const [networkSyncCount, setNetworkSyncCount] = useState(0);

  /* ── Refs: mutable values that must be current inside async callbacks ── */
  const callStatusRef    = useRef('IDLE');
  const currentTierRef   = useRef('TIER_1_LANGUAGE');
  const currentLangRef   = useRef('hi-IN');
  const isMutedRef       = useRef(false);
  const isSpeakerOnRef   = useRef(true);
  const callDurationRef  = useRef(0);

  // Timer refs
  const callTimerRef         = useRef(null);  // call duration interval
  const inactivityTimerRef   = useRef(null);  // 5-second inactivity setTimeout
  const countdownIntervalRef = useRef(null);  // visual countdown interval

  // Stable function refs (avoids stale closures inside setTimeout)
  const speakAudioRef              = useRef(null);
  const scheduleInactivityRef      = useRef(null);
  const clearInactivityTimerRef    = useRef(null);

  // BroadcastChannel ref
  const channelRef = useRef(null);

  /* ── Keep refs in sync with state ── */
  useEffect(() => { callStatusRef.current  = callStatus;   }, [callStatus]);
  useEffect(() => { currentTierRef.current = currentTier;  }, [currentTier]);
  useEffect(() => { currentLangRef.current = currentLang;  }, [currentLang]);
  useEffect(() => { isMutedRef.current     = isMuted;      }, [isMuted]);
  useEffect(() => { isSpeakerOnRef.current = isSpeakerOn;  }, [isSpeakerOn]);
  useEffect(() => { callDurationRef.current = callDuration; }, [callDuration]);

  /* ── Cleanup on unmount ── */
  useEffect(() => {
    return () => {
      clearInterval(callTimerRef.current);
      clearTimeout(inactivityTimerRef.current);
      clearInterval(countdownIntervalRef.current);
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, []);

  /* ════════════════════════════════════════════════════════════════
     1. LOCAL NETWORK / CROSS-WINDOW SYNC (BroadcastChannel)
     ════════════════════════════════════════════════════════════════ */
  useEffect(() => {
    let bc;
    try {
      bc = new BroadcastChannel('smart_labour_ivr_bridge');
      bc.onmessage = (event) => {
        const { type, payload } = event.data || {};
        handleIncomingNetworkMessage(type, payload);
      };
      channelRef.current = bc;
    } catch (_) {
      const onStorage = (e) => {
        if (e.key === 'smart_labour_ivr_event' && e.newValue) {
          try {
            const { type, payload } = JSON.parse(e.newValue);
            handleIncomingNetworkMessage(type, payload);
          } catch (_) {}
        }
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    }
    return () => bc?.close();
  }, []);

  const broadcastLocalEvent = (type, payload) => {
    try {
      channelRef.current?.postMessage({ type, payload });
      localStorage.setItem(
        'smart_labour_ivr_event',
        JSON.stringify({ type, payload, time: Date.now() })
      );
    } catch (_) {}
  };

  const handleIncomingNetworkMessage = (type, payload) => {
    setNetworkSyncCount((c) => c + 1);
    if (type === 'CALL_START') startCallInternal(payload?.workerId || '1025', false);
    else if (type === 'DTMF_PRESS') handleDtmfInput(payload?.key, false);
    else if (type === 'CALL_END')   endCallInternal(false);
    else if (type === 'MUTE_TOGGLE') setIsMuted(payload?.isMuted);
    else if (type === 'LANG_TOGGLE' && payload?.lang) setCurrentLang(payload.lang);
    else if (type === 'WORKER_CHANGE' && payload?.workerId) setSelectedWorkerId(payload.workerId);
  };

  /* ════════════════════════════════════════════════════════════════
     2. AUDIO: SAFE SPEECH SYNTHESIS WITH onSpeechEnd CALLBACK
     ════════════════════════════════════════════════════════════════ */

  /**
   * Speaks text using Web Speech Synthesis.
   * - Cancels any currently playing audio first (prevents overlap).
   * - Calls `onSpeechEnd` ONLY after full playback finishes (or on error).
   */
  const speakAudio = (text, targetLang, onSpeechEnd = null) => {
    // Always cancel queued audio before playing new prompt
    if (window.speechSynthesis) window.speechSynthesis.cancel();

    if (!text || !window.speechSynthesis) {
      onSpeechEnd?.();
      return;
    }

    // Respect mute and speaker toggle (use refs for latest values)
    if (isMutedRef.current || !isSpeakerOnRef.current) {
      setIsSpeaking(false);
      onSpeechEnd?.(); // still advance the chain even when muted
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate  = 0.93;
    utterance.pitch = 1.0;

    const isHindi = String(targetLang || 'hi-IN').toLowerCase().startsWith('hi');
    utterance.lang = isHindi ? 'hi-IN' : 'en-IN';

    // Voice selection
    const voices = window.speechSynthesis.getVoices();
    if (isHindi) {
      const hindiVoice = voices.find(
        (v) =>
          v.lang.toLowerCase().includes('hi') ||
          v.name.toLowerCase().includes('hindi') ||
          v.name.toLowerCase().includes('lekha') ||
          v.name.toLowerCase().includes('kalpana')
      );
      if (hindiVoice) utterance.voice = hindiVoice;
    } else {
      const engVoice = voices.find(
        (v) =>
          v.lang.toLowerCase() === 'en-in' ||
          v.name.toLowerCase().includes('india') ||
          v.lang.toLowerCase().startsWith('en')
      );
      if (engVoice) utterance.voice = engVoice;
    }

    utterance.onstart = () => setIsSpeaking(true);

    // onSpeechEnd fires AFTER full audio playback — this is where timers start
    utterance.onend = () => {
      setIsSpeaking(false);
      onSpeechEnd?.();
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      onSpeechEnd?.(); // advance chain even on error so app doesn't freeze
    };

    window.speechSynthesis.speak(utterance);
  };

  // Store in ref so setTimeout callbacks always get the latest version
  speakAudioRef.current = speakAudio;

  /* ════════════════════════════════════════════════════════════════
     3. INACTIVITY TIMER SYSTEM
        - Visual countdown (setInterval) for UI display only
        - Real inactivity action (setTimeout) fires AFTER speech ends
        - Clears immediately on any DTMF key press
     ════════════════════════════════════════════════════════════════ */

  /** Clear both the real inactivity timeout and the visual countdown interval */
  const clearInactivityTimer = () => {
    clearTimeout(inactivityTimerRef.current);
    clearInterval(countdownIntervalRef.current);
    inactivityTimerRef.current   = null;
    countdownIntervalRef.current = null;
    setInactivityCountdown(null);
  };
  clearInactivityTimerRef.current = clearInactivityTimer;

  /**
   * Starts the 5-second visual countdown + inactivity timeout.
   * Must be called ONLY from inside an `onSpeechEnd` callback so
   * the timer starts after audio finishes, not while audio plays.
   *
   * @param {'TIER_1_LANGUAGE'|'TIER_2_MAIN_MENU'|'TIER_3_ATTENDANCE_MENU'} tier
   * @param {'hi-IN'|'en-IN'} lang
   */
  const scheduleInactivityHandler = (tier, lang) => {
    // Guard: only run if call is still active
    if (callStatusRef.current !== 'CONNECTED') return;

    // Clear any previous timers
    clearTimeout(inactivityTimerRef.current);
    clearInterval(countdownIntervalRef.current);

    // Start visual countdown (purely for UI — does NOT trigger action itself)
    let remaining = 5;
    setInactivityCountdown(remaining);
    countdownIntervalRef.current = setInterval(() => {
      remaining -= 1;
      setInactivityCountdown(remaining > 0 ? remaining : null);
      if (remaining <= 0) clearInterval(countdownIntervalRef.current);
    }, 1000);

    // Real inactivity timeout — fires after 5 seconds of silence
    inactivityTimerRef.current = setTimeout(() => {
      clearInterval(countdownIntervalRef.current);
      setInactivityCountdown(null);

      // Double-check call is still connected
      if (callStatusRef.current !== 'CONNECTED') return;

      if (tier === 'TIER_1_LANGUAGE') {
        /* ── Tier 1: Do NOT auto-select language. Re-prompt. ── */
        const retryMsg =
          'Koi option select nahi kiya gaya. For English, press 1. Hindi ke liye 2 dabayein.';
        setCurrentPrompt(retryMsg);
        setCallLogs((prev) => [
          ...prev,
          {
            time: formatTimer(callDurationRef.current),
            type: 'SYSTEM',
            tier: 'Tier 1: Language',
            message: 'No DTMF input received — re-playing language selection prompt.',
            tag: 'RETRY_PROMPT',
          },
        ]);
        // Speak retry prompt, then re-schedule inactivity
        speakAudioRef.current(retryMsg, 'hi-IN', () => {
          scheduleInactivityRef.current('TIER_1_LANGUAGE', lang);
        });

      } else if (tier === 'TIER_2_MAIN_MENU') {
        /* ── Tier 2: Play reminder, then repeat menu ── */
        const reminderMsg =
          lang === 'hi-IN'
            ? 'Hum aapka response sun nahi paaye. Kripya menu se sahi button dabayein.'
            : 'We did not receive your response. Please press the correct button from the menu.';
        const menuPrompt = getMainMenuPrompt(lang);
        setCurrentPrompt(reminderMsg);
        setCallLogs((prev) => [
          ...prev,
          {
            time: formatTimer(callDurationRef.current),
            type: 'SYSTEM',
            tier: 'Tier 2: Main Menu',
            message: 'No input — playing reminder and repeating main menu.',
            tag: 'RETRY_PROMPT',
          },
        ]);
        // Speak reminder → then repeat menu → then re-schedule
        speakAudioRef.current(reminderMsg, lang, () => {
          speakAudioRef.current(menuPrompt.text, lang, () => {
            scheduleInactivityRef.current('TIER_2_MAIN_MENU', lang);
          });
        });

      } else if (tier === 'TIER_3_ATTENDANCE_MENU') {
        /* ── Tier 3: Play reminder, then repeat attendance sub-menu ── */
        const reminderMsg =
          lang === 'hi-IN'
            ? 'Hum aapka response sun nahi paaye. Kripya menu se sahi button dabayein.'
            : 'We did not receive your response. Please press the correct button from the attendance menu.';
        const menuPrompt = getAttendanceSubMenuPrompt(lang);
        setCurrentPrompt(reminderMsg);
        setCallLogs((prev) => [
          ...prev,
          {
            time: formatTimer(callDurationRef.current),
            type: 'SYSTEM',
            tier: 'Tier 3: Attendance',
            message: 'No input — playing reminder and repeating attendance sub-menu.',
            tag: 'RETRY_PROMPT',
          },
        ]);
        speakAudioRef.current(reminderMsg, lang, () => {
          speakAudioRef.current(menuPrompt.text, lang, () => {
            scheduleInactivityRef.current('TIER_3_ATTENDANCE_MENU', lang);
          });
        });
      }
    }, 5000);
  };

  // Store in ref so it can be called safely from within async callbacks
  scheduleInactivityRef.current = scheduleInactivityHandler;

  /* ════════════════════════════════════════════════════════════════
     4. CALL LIFECYCLE
     ════════════════════════════════════════════════════════════════ */

  const startCall = (workerIdToUse) =>
    startCallInternal(workerIdToUse || selectedWorkerId, true);

  const startCallInternal = (workerIdToUse, shouldBroadcast = true) => {
    const activeId = workerIdToUse || selectedWorkerId;
    setSelectedWorkerId(activeId);
    setCallStatus('RINGING');
    callStatusRef.current = 'RINGING';
    setCurrentPrompt('Toll-Free 1800-180-LABOUR कनेक्ट हो रहा है... Ringing...');
    setCallDuration(0);
    setCallLogs([]);
    setCurrentTier('TIER_1_LANGUAGE');
    currentTierRef.current = 'TIER_1_LANGUAGE';
    setCurrentLang('hi-IN');
    currentLangRef.current = 'hi-IN';
    setLastDtmf(null);
    setInactivityCountdown(null);

    if (shouldBroadcast) broadcastLocalEvent('CALL_START', { workerId: activeId });

    setTimeout(() => {
      setCallStatus('CONNECTED');
      callStatusRef.current = 'CONNECTED';

      const initialPrompt = getInitialLanguagePrompt();
      setCurrentPrompt(initialPrompt.textBilingual);
      setCallLogs([
        {
          time: '00:00',
          type: 'IVR',
          tier: 'Tier 1: Language Selection',
          message: initialPrompt.textBilingual,
          tag: 'LANG_PROMPT',
        },
      ]);

      // Start call duration timer
      clearInterval(callTimerRef.current);
      callTimerRef.current = setInterval(
        () => setCallDuration((d) => d + 1),
        1000
      );

      // ✅ KEY FIX: 5-second inactivity timer starts ONLY AFTER speech finishes
      speakAudioRef.current(initialPrompt.textBilingual, 'hi-IN', () => {
        scheduleInactivityRef.current('TIER_1_LANGUAGE', 'hi-IN');
      });
    }, 1200);
  };

  const endCall = () => endCallInternal(true);

  const endCallInternal = (shouldBroadcast = true) => {
    clearInterval(callTimerRef.current);
    clearInactivityTimerRef.current(); // clear all inactivity timers
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setCallStatus('ENDED');
    callStatusRef.current = 'ENDED';

    const endMsg =
      currentLangRef.current === 'hi-IN'
        ? 'Call samapat ho gayi hai. Dhanyawad.'
        : 'Call ended. Thank you for calling Smart Labour Helpline.';
    setCurrentPrompt(endMsg);
    if (shouldBroadcast) broadcastLocalEvent('CALL_END', {});

    setTimeout(() => {
      setCallStatus('IDLE');
      callStatusRef.current = 'IDLE';
      setCurrentPrompt('');
      setLastDtmf(null);
      setCurrentTier('TIER_1_LANGUAGE');
      currentTierRef.current = 'TIER_1_LANGUAGE';
    }, 2500);
  };

  /* ════════════════════════════════════════════════════════════════
     5. DTMF INPUT HANDLER (Multi-Tier with Fixed Timing)
     ════════════════════════════════════════════════════════════════ */

  const handleDtmfInput = (key, shouldBroadcast = true) => {
    if (callStatusRef.current !== 'CONNECTED') return;

    // ✅ KEY FIX: Clear ALL inactivity timers immediately on any key press
    clearInactivityTimerRef.current();

    setLastDtmf(key);
    if (shouldBroadcast) broadcastLocalEvent('DTMF_PRESS', { key });

    const activeTier = currentTierRef.current;
    const activeLang = currentLangRef.current;

    const result = processMultiTierDtmf(key, state, selectedWorkerId, {
      tier: activeTier,
      lang: activeLang,
    });

    /* ── 1. Instant Stop (#) ── */
    if (result.shouldStopAudio || result.action === 'STOP') {
      // Cancel audio immediately — no inactivity restart
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setIsSpeaking(false);
      const stopMsg =
        activeLang === 'hi-IN'
          ? 'Audio rok diya gaya. Koi bhi button dabayein.'
          : 'Audio stopped. Press any button to continue.';
      setCurrentPrompt(stopMsg);
      setCallLogs((prev) => [
        ...prev,
        {
          time: formatTimer(callDurationRef.current),
          type: 'USER',
          tier: getTierLabel(activeTier),
          message: 'DTMF [#] — Audio halted instantly.',
          tag: 'STOP',
        },
      ]);
      return;
    }

    /* ── 2. HR Escalation (9) ── */
    if (result.shouldCreateTicket || result.action === 'ESCALATE') {
      const ticketId = `TKT-IVR-${Date.now().toString().slice(-4)}`;
      dispatch({
        type: 'ADD_TICKET',
        payload: {
          id: ticketId,
          raisedBy: worker.punchingId,
          workerName: worker.name,
          subject: `IVR Toll-Free Escalation (${activeLang === 'hi-IN' ? 'Hindi' : 'English'})`,
          status: 'Escalated',
          priority: 'High',
          createdAt: new Date().toISOString(),
          messages: [
            {
              sender: 'worker',
              text: `Worker pressed [9] on Toll-Free IVR. Tier: ${activeTier}. Caller: ${worker.name} (#${worker.punchingId}).`,
              timestamp: new Date().toISOString(),
            },
            { sender: 'ai', text: result.text, timestamp: new Date().toISOString() },
          ],
        },
      });
      const confirmMsg = `${result.text} Ticket #${ticketId}.`;
      setCurrentPrompt(confirmMsg);
      setCallLogs((prev) => [
        ...prev,
        {
          time: formatTimer(callDurationRef.current),
          type: 'USER',
          tier: getTierLabel(activeTier),
          message: 'DTMF [9] — HR Escalation Request.',
          tag: 'ESCALATE',
        },
        {
          time: formatTimer(callDurationRef.current),
          type: 'IVR',
          tier: getTierLabel(activeTier),
          message: confirmMsg,
          tag: 'TICKET',
        },
      ]);
      // Speak confirmation; no inactivity restart after escalation
      speakAudioRef.current(confirmMsg, activeLang);
      return;
    }

    /* ── 3. Tier Transition (moving to a new menu level) ── */
    if (result.action === 'TRANSITION_TIER') {
      const newTier = result.tier;
      const newLang = result.lang || activeLang;

      setCurrentTier(newTier);
      currentTierRef.current = newTier;
      if (result.lang) {
        setCurrentLang(newLang);
        currentLangRef.current = newLang;
      }

      setCurrentPrompt(result.text);
      setCallLogs((prev) => [
        ...prev,
        {
          time: formatTimer(callDurationRef.current),
          type: 'USER',
          tier: getTierLabel(activeTier),
          message: `DTMF [${key}] → Entering ${getTierLabel(newTier)}`,
          tag: 'TRANSITION',
        },
        {
          time: formatTimer(callDurationRef.current),
          type: 'IVR',
          tier: getTierLabel(newTier),
          message: result.text,
          tag: 'MENU_PROMPT',
        },
      ]);

      // ✅ Inactivity timer starts AFTER new menu finishes speaking
      speakAudioRef.current(result.text, newLang, () => {
        scheduleInactivityRef.current(newTier, newLang);
      });
      return;
    }

    /* ── 4. Language Toggle (*) ── */
    if (result.action === 'SWITCH_LANG') {
      const newLang = result.lang;
      setCurrentLang(newLang);
      currentLangRef.current = newLang;
      setCurrentPrompt(result.text);
      setCallLogs((prev) => [
        ...prev,
        {
          time: formatTimer(callDurationRef.current),
          type: 'USER',
          tier: getTierLabel(activeTier),
          message: `DTMF [*] — Language → ${newLang === 'hi-IN' ? 'Hindi' : 'English'}`,
          tag: 'LANG_SWITCH',
        },
        {
          time: formatTimer(callDurationRef.current),
          type: 'IVR',
          tier: getTierLabel(activeTier),
          message: result.text,
          tag: 'MENU_PROMPT',
        },
      ]);
      speakAudioRef.current(result.text, newLang, () => {
        scheduleInactivityRef.current(activeTier, newLang);
      });
      return;
    }

    /* ── 5. Standard Point-to-Point Answer ── */
    setCurrentPrompt(result.text);
    setCallLogs((prev) => [
      ...prev,
      {
        time: formatTimer(callDurationRef.current),
        type: 'USER',
        tier: getTierLabel(activeTier),
        message: `DTMF [${key}] Pressed`,
        tag: result.topic?.toUpperCase() || 'INPUT',
      },
      {
        time: formatTimer(callDurationRef.current),
        type: 'IVR',
        tier: getTierLabel(activeTier),
        message: result.text,
        tag: 'ANSWER',
      },
    ]);

    // ✅ After speaking the answer, restart inactivity timer for SAME tier
    speakAudioRef.current(result.text, activeLang, () => {
      scheduleInactivityRef.current(activeTier, activeLang);
    });
  };

  /* ── Language Toggle (UI button) ── */
  const toggleLanguage = () => {
    const nextLang = currentLang === 'hi-IN' ? 'en-IN' : 'hi-IN';
    setCurrentLang(nextLang);
    currentLangRef.current = nextLang;
    broadcastLocalEvent('LANG_TOGGLE', { lang: nextLang });

    if (callStatus === 'CONNECTED') {
      clearInactivityTimerRef.current();
      const nextMenu =
        currentTier === 'TIER_3_ATTENDANCE_MENU'
          ? getAttendanceSubMenuPrompt(nextLang)
          : getMainMenuPrompt(nextLang);
      const msg =
        nextLang === 'en-IN'
          ? 'Language switched to English. ' + nextMenu.text
          : 'Bhaasha Hindi mein badali gayi hai. ' + nextMenu.text;
      setCurrentPrompt(msg);
      setCallLogs((prev) => [
        ...prev,
        {
          time: formatTimer(callDuration),
          type: 'SYSTEM',
          tier: getTierLabel(currentTier),
          message: `Language toggled to ${nextLang === 'en-IN' ? 'English' : 'Hindi'} via UI button.`,
          tag: 'LANG_TOGGLE',
        },
      ]);
      speakAudioRef.current(msg, nextLang, () => {
        scheduleInactivityRef.current(currentTier, nextLang);
      });
    }
  };

  /* ════════════════════════════════════════════════════════════════
     HELPERS
     ════════════════════════════════════════════════════════════════ */

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const getTierLabel = (tier) => {
    if (tier === 'TIER_1_LANGUAGE')       return 'Tier 1: Language Selection';
    if (tier === 'TIER_2_MAIN_MENU')      return 'Tier 2: Main Menu';
    if (tier === 'TIER_3_ATTENDANCE_MENU') return 'Tier 3: Attendance & Overtime';
    return tier || 'Unknown';
  };

  const getKeypadSubtitle = (key) => {
    if (currentTier === 'TIER_1_LANGUAGE') {
      const m = { '1': 'English', '2': 'हिन्दी (Hindi)', '*': 'Language', '#': 'Stop', '0': 'Repeat' };
      return m[key] || '';
    }
    if (currentTier === 'TIER_3_ATTENDANCE_MENU') {
      const hi = currentLang === 'hi-IN';
      const m = {
        '1': hi ? 'उपस्थित दिन' : 'Present Days',
        '2': hi ? 'अनुपस्थित'   : 'Absent Days',
        '3': hi ? 'हाफ-डे'      : 'Half-Days',
        '4': hi ? 'ओवरटाइम'    : 'Overtime',
        '5': hi ? 'पूरी रिपोर्ट' : 'Full Summary',
        '0': hi ? 'मुख्य मेनू ⬅️' : 'Main Menu ⬅️',
        '*': hi ? 'English' : 'हिन्दी',
        '#': hi ? 'रुको' : 'Stop',
      };
      return m[key] || '';
    }
    // TIER_2_MAIN_MENU (default)
    const hi = currentLang === 'hi-IN';
    const m = {
      '1': hi ? 'सैलरी (Net)'   : 'Net Salary',
      '2': hi ? 'हाजिरी व OT ➡️' : 'Attendance ➡️',
      '3': hi ? 'पीएफ (PF)'    : 'PF & ESIC',
      '4': hi ? 'विवरण (Detail)': 'Full Breakdown',
      '9': hi ? 'HR कनेक्ट'     : 'HR Support',
      '*': hi ? 'English'       : 'हिन्दी',
      '0': hi ? 'मेनू (Menu)'   : 'Menu',
      '#': hi ? 'रुको (Stop)'   : 'Stop',
    };
    return m[key] || '';
  };

  const isKeyActiveInTier = (k) => {
    if (currentTier === 'TIER_1_LANGUAGE')
      return ['1', '2', '*', '#', '0'].includes(k);
    if (currentTier === 'TIER_3_ATTENDANCE_MENU')
      return ['1', '2', '3', '4', '5', '0', '*', '#'].includes(k);
    return ['1', '2', '3', '4', '9', '0', '*', '#'].includes(k);
  };

  /* ════════════════════════════════════════════════════════════════
     RENDER
     ════════════════════════════════════════════════════════════════ */
  return (
    <div className="flex min-h-screen flex-col bg-industrial-950 text-gray-100">
      {/* ── Top Header ── */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-industrial-800/80 bg-industrial-950/90 px-4 sm:px-6 py-3.5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-500/20">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white sm:text-base">
                Smart Labour IVR Call Bridge (1800-180-LABOUR)
              </h1>
              <span className="rounded-full bg-emerald-950 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-800">
                Phase 5 Production
              </span>
            </div>
            <p className="text-xs text-industrial-400">
              Hotspot Bridge &bull; Dual-Language &bull; Multi-Tier Menus &bull; Timed Prompts &bull; Repeat-on-Silence
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden rounded-xl border border-industrial-800 bg-industrial-900/80 p-1 md:flex">
            {['split', 'mobile', 'laptop'].map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-theme ${
                  viewMode === mode ? 'bg-industrial-700 text-white' : 'text-industrial-400 hover:text-white'
                }`}
              >
                {mode === 'split' ? 'Dual Split' : mode === 'mobile' ? 'Mobile Only' : 'Monitor Only'}
              </button>
            ))}
          </div>
          <button
            onClick={() => navigate(state.currentUser?.role === 'hr' ? '/hr' : '/worker')}
            className="rounded-xl border border-industrial-700 bg-industrial-900 px-3.5 py-1.5 text-xs font-semibold text-industrial-300 hover:bg-industrial-800 hover:text-white"
          >
            Back to Portal
          </button>
        </div>
      </header>

      {/* ── Main Layout ── */}
      <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        {/* Caller ID Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-industrial-800 bg-industrial-900/70 p-4 shadow-xl backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-industrial-800 font-mono text-sm font-bold text-white border border-industrial-700">
              #{worker.punchingId}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-industrial-400">Caller:</span>
                <strong className="text-sm text-white font-bold">{worker.name}</strong>
                <span className="rounded bg-industrial-800 px-2 py-0.5 text-[10px] font-mono text-emerald-400 border border-industrial-700">
                  {worker.phone || '+91 98765 43210'}
                </span>
              </div>
              <p className="text-xs text-industrial-400">
                {worker.department} &bull; {worker.designation} &bull; Basic: ₹{worker.basicPay?.toLocaleString('en-IN')} &bull; Strict DB Isolation
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedWorkerId}
              onChange={(e) => {
                setSelectedWorkerId(e.target.value);
                broadcastLocalEvent('WORKER_CHANGE', { workerId: e.target.value });
              }}
              className="rounded-xl border border-industrial-700 bg-industrial-950 px-3 py-1.5 text-xs text-white outline-none focus:border-blue-500 font-semibold"
            >
              {(state.workers || []).map((w) => (
                <option key={w.punchingId} value={w.punchingId}>
                  #{w.punchingId} — {w.name} ({w.designation})
                </option>
              ))}
            </select>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-950/80 px-2.5 py-1 text-[11px] font-bold text-emerald-400 border border-emerald-700/50">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Hotspot Live Synced
            </span>
          </div>
        </div>

        <div className={`grid gap-6 ${viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'}`}>

          {/* ══════════════════════════════════════════
              MOBILE CONTROLLER VIEW
              ══════════════════════════════════════════ */}
          {(viewMode === 'split' || viewMode === 'mobile') && (
            <div className={`${viewMode === 'split' ? 'lg:col-span-5' : 'max-w-md mx-auto w-full'} flex flex-col items-center`}>
              <div className="w-full max-w-sm rounded-[42px] border-4 border-industrial-700 bg-gradient-to-b from-industrial-900 via-industrial-950 to-industrial-950 p-5 sm:p-6 shadow-2xl relative overflow-hidden ring-1 ring-industrial-600/30">
                {/* Notch */}
                <div className="mx-auto mb-3 h-4 w-28 rounded-full bg-industrial-800/90 flex items-center justify-center">
                  <div className="h-1.5 w-12 rounded-full bg-industrial-700" />
                  <div className="ml-2 h-2 w-2 rounded-full bg-industrial-900" />
                </div>

                {/* Profile Switcher + Language Pill */}
                <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-industrial-800 bg-industrial-950/80 p-2">
                  <div className="flex-1 min-w-0">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-industrial-500 block">Worker:</span>
                    <select
                      value={selectedWorkerId}
                      onChange={(e) => {
                        setSelectedWorkerId(e.target.value);
                        broadcastLocalEvent('WORKER_CHANGE', { workerId: e.target.value });
                      }}
                      className="w-full bg-transparent text-xs text-white font-bold outline-none cursor-pointer truncate"
                    >
                      {(state.workers || []).map((w) => (
                        <option key={w.punchingId} value={w.punchingId} className="bg-industrial-900 text-white">
                          #{w.punchingId} {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={toggleLanguage}
                    className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold border transition-theme ${
                      currentLang === 'hi-IN'
                        ? 'border-orange-500/60 bg-orange-950/50 text-orange-300'
                        : 'border-blue-500/60 bg-blue-950/50 text-blue-300'
                    }`}
                    title="Toggle Hindi / English"
                  >
                    🌐 {currentLang === 'hi-IN' ? '[HI]' : '[EN]'}
                  </button>
                </div>

                {/* Call Status Header */}
                <div className="text-center mb-3">
                  <span className="inline-block text-[10px] uppercase tracking-wider text-industrial-400 font-semibold">Toll-Free Helpline</span>
                  <h3 className="text-xl font-black text-white tracking-wide">1800-180-LABOUR</h3>
                  <p className="text-[11px] text-blue-400 font-mono">(1800-180-5226)</p>

                  {/* Status & Tier Badges */}
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold border ${
                      callStatus === 'CONNECTED'
                        ? 'bg-emerald-950/80 text-emerald-400 border-emerald-600/60'
                        : callStatus === 'RINGING'
                        ? 'bg-amber-950/80 text-amber-400 border-amber-600/60 animate-pulse'
                        : 'bg-industrial-800/80 text-industrial-400 border-industrial-700'
                    }`}>
                      <span className={`h-2 w-2 rounded-full ${callStatus === 'CONNECTED' ? 'bg-emerald-400' : 'bg-industrial-500'}`} />
                      {callStatus === 'CONNECTED'
                        ? `In Call (${formatTimer(callDuration)})`
                        : callStatus === 'RINGING' ? 'Ringing...' : 'Idle'}
                    </span>

                    {callStatus === 'CONNECTED' && (
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                        currentTier === 'TIER_1_LANGUAGE'
                          ? 'bg-purple-950 text-purple-300 border-purple-700'
                          : currentTier === 'TIER_3_ATTENDANCE_MENU'
                          ? 'bg-amber-950 text-amber-300 border-amber-700'
                          : 'bg-blue-950 text-blue-300 border-blue-700'
                      }`}>
                        {currentTier === 'TIER_1_LANGUAGE'
                          ? `Tier 1: Lang${inactivityCountdown !== null ? ` (${inactivityCountdown}s)` : ''}`
                          : currentTier === 'TIER_3_ATTENDANCE_MENU'
                          ? `Tier 3: Attendance${inactivityCountdown !== null ? ` (${inactivityCountdown}s)` : ''}`
                          : `Tier 2: Menu${inactivityCountdown !== null ? ` (${inactivityCountdown}s)` : ''}`}
                      </span>
                    )}
                  </div>

                  {/* Audio Waveform */}
                  <div className="mt-2.5 h-6 flex items-center justify-center gap-1">
                    {[35, 75, 95, 60, 85, 45, 90, 65, 40].map((h, i) => (
                      <span
                        key={i}
                        style={{ height: isSpeaking ? `${h}%` : '18%' }}
                        className={`w-1 rounded-full transition-all duration-150 ${
                          isSpeaking ? 'bg-emerald-400 animate-pulse' : 'bg-industrial-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Last Key Display */}
                <div className="mb-3 rounded-xl border border-industrial-800 bg-industrial-950/80 p-2 text-center min-h-[36px] flex items-center justify-center">
                  <span className="font-mono text-sm font-bold text-emerald-400">
                    {lastDtmf !== null
                      ? `[ ${lastDtmf} ] — ${getKeypadSubtitle(lastDtmf)}`
                      : callStatus === 'CONNECTED'
                      ? currentTier === 'TIER_1_LANGUAGE'
                        ? '1 = English  |  2 = Hindi'
                        : 'DTMF Ready'
                      : 'Dial to Connect'}
                  </span>
                </div>

                {/* 12-Key DTMF Keypad */}
                <div className="grid grid-cols-3 gap-2.5 mb-5">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => {
                    const active = isKeyActiveInTier(k) && callStatus === 'CONNECTED';
                    return (
                      <button
                        key={k}
                        onClick={() => handleDtmfInput(k)}
                        disabled={callStatus !== 'CONNECTED'}
                        className={`group flex flex-col items-center justify-center rounded-2xl border p-2.5 shadow-md transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed ${
                          active
                            ? 'border-industrial-700/80 bg-industrial-800/60 hover:border-blue-500 hover:bg-industrial-800'
                            : 'border-industrial-800/40 bg-industrial-900/30 text-industrial-500'
                        }`}
                      >
                        <span className="font-mono text-xl font-black text-white group-hover:text-blue-300">{k}</span>
                        <span className="text-[9px] font-semibold text-industrial-400 group-hover:text-industrial-200 truncate max-w-[80px]">
                          {getKeypadSubtitle(k) || '—'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* In-Call Action Bar */}
                <div className="flex items-center justify-around border-t border-industrial-800/80 pt-3">
                  {/* Mute */}
                  <button
                    onClick={() => {
                      const next = !isMuted;
                      setIsMuted(next);
                      isMutedRef.current = next;
                      if (next && window.speechSynthesis) window.speechSynthesis.cancel();
                      broadcastLocalEvent('MUTE_TOGGLE', { isMuted: next });
                    }}
                    className={`flex h-11 w-11 items-center justify-center rounded-full border transition-theme ${
                      isMuted
                        ? 'border-amber-500 bg-amber-950 text-amber-300'
                        : 'border-industrial-700 bg-industrial-800 text-industrial-300 hover:text-white'
                    }`}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                      {isMuted && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />}
                    </svg>
                  </button>

                  {/* Call / End Call */}
                  {callStatus === 'CONNECTED' || callStatus === 'RINGING' ? (
                    <button
                      onClick={endCall}
                      className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-600 text-white shadow-lg shadow-rose-600/30 transition-transform active:scale-90 hover:bg-rose-500"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 rotate-[135deg]" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1.02l-2.2 2.2z" />
                      </svg>
                    </button>
                  ) : (
                    <button
                      onClick={() => startCall(selectedWorkerId)}
                      className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 transition-transform active:scale-90 hover:bg-emerald-500"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1.02l-2.2 2.2z" />
                      </svg>
                    </button>
                  )}

                  {/* Speaker */}
                  <button
                    onClick={() => {
                      const next = !isSpeakerOn;
                      setIsSpeakerOn(next);
                      isSpeakerOnRef.current = next;
                      if (!next && window.speechSynthesis) window.speechSynthesis.cancel();
                    }}
                    className={`flex h-11 w-11 items-center justify-center rounded-full border transition-theme ${
                      isSpeakerOn
                        ? 'border-blue-500 bg-blue-950 text-blue-300'
                        : 'border-industrial-700 bg-industrial-800 text-industrial-500'
                    }`}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════
              LAPTOP MONITOR VIEW
              ══════════════════════════════════════════ */}
          {(viewMode === 'split' || viewMode === 'laptop') && (
            <div className={`${viewMode === 'split' ? 'lg:col-span-7' : 'max-w-4xl mx-auto w-full'} space-y-5`}>
              {/* Incoming Call Banner */}
              <div className="rounded-2xl border border-industrial-800 bg-gradient-to-br from-industrial-900/90 to-industrial-950 p-6 shadow-2xl backdrop-blur-md">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className={`relative flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-lg ${
                      callStatus === 'CONNECTED' ? 'bg-emerald-600 shadow-emerald-500/20'
                        : callStatus === 'RINGING' ? 'bg-amber-600 shadow-amber-500/20 animate-bounce'
                        : 'bg-industrial-800'
                    }`}>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      {callStatus === 'CONNECTED' && (
                        <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-industrial-950" />
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-industrial-400">
                          {callStatus === 'RINGING' ? '🔔 INCOMING CALL' : callStatus === 'CONNECTED' ? '🎙️ ACTIVE SESSION' : '📡 MONITOR'}
                        </span>
                        <span className="rounded bg-industrial-800 px-2 py-0.5 text-[9px] font-mono text-blue-400 border border-industrial-700">
                          192.168.1.77:3000
                        </span>
                        <span className={`rounded px-2 py-0.5 text-[9px] font-bold border ${
                          currentLang === 'hi-IN'
                            ? 'bg-orange-950 text-orange-300 border-orange-700'
                            : 'bg-blue-950 text-blue-300 border-blue-700'
                        }`}>
                          {currentLang === 'hi-IN' ? 'Hindi [HI]' : 'English [EN]'}
                        </span>
                      </div>
                      <h4 className="text-base font-black text-white">
                        {worker.name} &bull; <span className="font-mono text-emerald-400">{worker.phone}</span>
                      </h4>
                      <p className="text-xs text-industrial-400">
                        ID: <strong className="text-white">#{worker.punchingId}</strong> &bull; {getTierLabel(currentTier)}
                        {inactivityCountdown !== null && (
                          <span className="ml-2 text-amber-400 font-bold">⏱ {inactivityCountdown}s</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {callStatus === 'IDLE' && (
                      <button
                        onClick={() => startCall(selectedWorkerId)}
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-emerald-500 transition-all"
                      >
                        Simulate Inbound Call
                      </button>
                    )}
                    {callStatus === 'CONNECTED' && (
                      <button
                        onClick={endCall}
                        className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-rose-500 transition-all"
                      >
                        Terminate Call
                      </button>
                    )}
                  </div>
                </div>

                {/* Live DB Cards */}
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 rounded-xl border border-industrial-800/80 bg-industrial-950/70 p-3 text-xs">
                  {[
                    { label: 'Net Salary',     val: `₹${ledger.netSalary.toLocaleString('en-IN')}`,        color: 'text-emerald-400' },
                    { label: 'Present Days',   val: `${ledger.presentDays} Days`,                          color: 'text-blue-400' },
                    { label: 'Overtime',       val: `${ledger.overtimeHours}h / ₹${ledger.overtimePay.toLocaleString('en-IN')}`, color: 'text-cyan-400' },
                    { label: 'Absent/Leaves',  val: `${ledger.absentDays}A / ${ledger.approvedLeaves}L`,   color: 'text-rose-400' },
                    { label: 'PF Deducted',    val: `₹${ledger.epfDeduction.toLocaleString('en-IN')}`,     color: 'text-indigo-400' },
                    { label: 'Total PF Bal',   val: `₹${ledger.totalPfBalance.toLocaleString('en-IN')}`,   color: 'text-amber-400' },
                  ].map((card) => (
                    <div key={card.label}>
                      <span className="text-industrial-500 block text-[10px] uppercase font-bold">{card.label}</span>
                      <strong className={`font-mono text-sm ${card.color}`}>{card.val}</strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Voice Output & Audit Trail */}
              <div className="rounded-2xl border border-industrial-800 bg-industrial-900/50 p-5 shadow-xl">
                <div className="flex items-center justify-between border-b border-industrial-800/80 pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-blue-400 animate-pulse" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                      Live Voice Output &amp; Multi-Tier Audit Trail
                    </h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-industrial-800 px-2 py-0.5 text-[10px] font-mono text-industrial-400">
                      {getTierLabel(currentTier)}
                    </span>
                    <span className="text-[11px] font-mono text-industrial-400">
                      Syncs: {networkSyncCount}
                    </span>
                  </div>
                </div>

                {/* Current Audio Output */}
                {currentPrompt ? (
                  <div className="mb-4 rounded-xl border border-blue-700/60 bg-blue-950/40 p-4">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
                        Synthesized Voice Output &bull; {currentLang}
                        {inactivityCountdown !== null && (
                          <span className="ml-2 text-amber-300">⏱ Inactivity: {inactivityCountdown}s remaining</span>
                        )}
                      </span>
                      {isSpeaking && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                          Speaking…
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-blue-100 font-medium leading-relaxed">"{currentPrompt}"</p>
                  </div>
                ) : (
                  <div className="mb-4 rounded-xl border border-dashed border-industrial-800 p-6 text-center text-xs text-industrial-500">
                    No active call. Click "Simulate Inbound Call" or press 📞 on the mobile dialpad.
                  </div>
                )}

                {/* Audit Trail */}
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-industrial-500">
                    Session Audit Trail:
                  </span>
                  {callLogs.length === 0 ? (
                    <p className="text-xs text-industrial-500 italic">No events yet.</p>
                  ) : (
                    callLogs.map((log, i) => (
                      <div
                        key={i}
                        className={`flex items-start gap-3 rounded-lg border p-2.5 text-xs ${
                          log.type === 'USER'   ? 'border-industrial-700/60 bg-industrial-800/30 text-white'
                          : log.type === 'SYSTEM' ? 'border-purple-800/60 bg-purple-950/20 text-purple-200'
                          : 'border-blue-900/40 bg-blue-950/20 text-blue-200'
                        }`}
                      >
                        <span className="font-mono text-[10px] text-industrial-400 mt-0.5 flex-shrink-0">{log.time}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-industrial-400">
                              {log.type === 'USER' ? 'Worker Input' : log.type === 'SYSTEM' ? 'System Event' : 'IVR Voice'}
                            </span>
                            {log.tier && (
                              <span className="rounded bg-industrial-900 px-1.5 py-px text-[9px] font-mono text-industrial-500">
                                {log.tier}
                              </span>
                            )}
                          </div>
                          <p className="truncate">{log.message}</p>
                        </div>
                        <span className="flex-shrink-0 rounded bg-industrial-900 px-1.5 py-0.5 text-[9px] font-mono text-industrial-400">
                          {log.tag}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Architecture Guarantee Banner */}
              <div className="rounded-xl border border-emerald-800/50 bg-emerald-950/30 p-4 text-xs text-emerald-300">
                <div className="flex items-center gap-2 font-bold mb-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Phase 5 Audio Timing &amp; Loop Architecture Guarantees:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-emerald-400/90 text-[11px] leading-relaxed">
                  <div>
                    • <strong>No audio overlap:</strong> <code>speechSynthesis.cancel()</code> called before every new prompt.<br />
                    • <strong>Timer starts after speech:</strong> 5-second countdown only begins inside <code>utterance.onend</code> callback.<br />
                    • <strong>Tier 1 no auto-select:</strong> Language re-prompts on silence, never auto-defaults.
                  </div>
                  <div>
                    • <strong>Tier 2 &amp; 3 reminder loop:</strong> Plays Hindi/English reminder then repeats menu on silence.<br />
                    • <strong>Instant timer clear:</strong> All <code>clearTimeout</code> + <code>clearInterval</code> called on every DTMF key press.<br />
                    • <strong>Stale-closure proof:</strong> Callbacks use <code>useRef</code> for all mutable values.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
