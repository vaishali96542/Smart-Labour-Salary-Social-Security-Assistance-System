import { getSafeWorker } from '../context/AppContext';
import { speakNaturalNumber } from './numberToWords';

/* ────────────────────────────────────────────────────────────
   PRODUCTION-READY MULTI-TIER IVR & CONVERSATIONAL ENGINE
   ────────────────────────────────────────────────────────────
   - Tier 1: Initial Language Selection (Prompt on call connect)
   - Tier 2: Main Menu (Direct Point-to-Point Answers)
   - Tier 3: Detailed Attendance & Overtime Sub-Menu
   - Natural Number-to-Words Speech Pronunciation (Hindi & English)
   - Strict Worker Profile Isolation & Zero Data Mixing
   - Safe Fallback to Worker #1025
   ──────────────────────────────────────────────────────────── */

/**
 * Calculates complete worker payroll & attendance ledger strictly isolated
 * by worker punchingId. Zero data leakage across worker profiles.
 */
export function calculateWorkerLedger(state, activeWorkerId) {
  const worker = getSafeWorker(state, activeWorkerId);
  const rules = state?.payrollRules || {
    epfRate: 0.12,
    esicRate: 0.0075,
    overtimeMultiplier: 1.5,
    workingDaysPerMonth: 26,
  };

  // STRICT PROFILE ISOLATION: Filter strictly by activeWorkerId
  const logs = (state?.attendanceLogs || []).filter(
    (l) => String(l.punchingId) === String(worker.punchingId)
  );

  const presentDays = logs.filter((l) => l.status === 'Present').length;
  const absentDays = logs.filter((l) => l.status === 'Absent').length;
  const overtimeDays = logs.filter((l) => l.status === 'Overtime').length;
  const halfDays = logs.filter((l) => l.status === 'Half-day').length;
  const effectiveDays = presentDays + halfDays * 0.5 + overtimeDays;

  // Overtime hours estimation (approx 3.5 hrs per overtime shift)
  const overtimeHours = overtimeDays * 3.5;

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayLog = logs.find((l) => l.date === todayStr);

  const workerLeaves = (state?.leaves || []).filter(
    (l) => String(l.punchingId) === String(worker.punchingId)
  );
  const approvedLeaves = workerLeaves.filter((l) => l.status === 'Approved').length;
  const pendingLeaves = workerLeaves.filter((l) => l.status === 'Pending').length;

  const dailyBasic = worker.basicPay / (rules.workingDaysPerMonth || 26);
  const earnedBasic = Math.round(dailyBasic * (effectiveDays || 1));
  const overtimePay = Math.round(dailyBasic * (rules.overtimeMultiplier || 1.5) * overtimeDays);

  const hra = worker.allowances?.hra || 0;
  const conveyance = worker.allowances?.conveyance || 0;
  const medical = worker.allowances?.medical || 0;
  const totalAllowances = hra + conveyance + medical;

  const grossSalary = earnedBasic + overtimePay + totalAllowances;
  const epfDeduction = Math.round(earnedBasic * (rules.epfRate || 0.12));
  const esicDeduction = Math.round(grossSalary * (rules.esicRate || 0.0075));
  const totalDeductions = epfDeduction + esicDeduction;
  const netSalary = grossSalary - totalDeductions;
  const totalPfBalance = epfDeduction * 2; // Employee 12% + Employer 12%

  return {
    worker,
    rules,
    logs,
    presentDays,
    absentDays,
    overtimeDays,
    overtimeHours,
    halfDays,
    effectiveDays,
    todayLog,
    workerLeaves,
    approvedLeaves,
    pendingLeaves,
    dailyBasic: Math.round(dailyBasic),
    earnedBasic,
    overtimePay,
    hra,
    conveyance,
    medical,
    totalAllowances,
    grossSalary,
    epfDeduction,
    esicDeduction,
    totalDeductions,
    netSalary,
    totalPfBalance,
  };
}

/**
 * Generates the Initial Language Selection Prompt (Tier 1)
 */
export function getInitialLanguagePrompt() {
  return {
    tier: 'TIER_1_LANGUAGE',
    textBilingual: 'Welcome to Smart Labour Assistance System. For English, press 1. Hindi ke liye 2 dabayein.',
    textEnglish: 'Welcome to Smart Labour Assistance System. For English, press 1. For Hindi, press 2.',
    textHindi: 'स्मार्ट लेबर असिस्टेंस सिस्टम में आपका स्वागत है। अंग्रेजी के लिए 1 दबाएं। हिन्दी के लिए 2 दबाएं।',
    timeoutDefault: 'hi-IN',
    timeoutSeconds: 5,
  };
}

/**
 * Generates Main Menu Prompt (Tier 2) based on selected language
 */
export function getMainMenuPrompt(lang = 'hi-IN') {
  const isHindi = String(lang).toLowerCase().startsWith('hi');
  if (isHindi) {
    return {
      tier: 'TIER_2_MAIN_MENU',
      lang: 'hi-IN',
      text: 'मुख्य मेनू। सैलरी की जानकारी के लिए 1 दबाएं। अटेंडेंस या हाजिरी की पूरी जानकारी के लिए 2 दबाएं। पीएफ और ईएसआईसी के लिए 3 दबाएं। एचआर से बात करने के लिए 9 दबाएं। रोकने के लिए हैश दबाएं।',
    };
  } else {
    return {
      tier: 'TIER_2_MAIN_MENU',
      lang: 'en-IN',
      text: 'Main Menu. For Salary information, press 1. For Attendance and Overtime details, press 2. For PF and ESIC social security, press 3. To talk to HR Support, press 9. To silence, press hash.',
    };
  }
}

/**
 * Generates Attendance & Overtime Sub-Menu Prompt (Tier 3)
 */
export function getAttendanceSubMenuPrompt(lang = 'hi-IN') {
  const isHindi = String(lang).toLowerCase().startsWith('hi');
  if (isHindi) {
    return {
      tier: 'TIER_3_ATTENDANCE_MENU',
      lang: 'hi-IN',
      text: 'हाजिरी मेनू। उपस्थित दिनों के लिए 1 दबाएं। अनुपस्थित दिनों के लिए 2 दबाएं। हाफ-डे के लिए 3 दबाएं। ओवरटाइम घंटे और कमाई के लिए 4 दबाएं। पूरी हाजिरी रिपोर्ट के लिए 5 दबाएं। मुख्य मेनू में लौटने के लिए 0 दबाएं।',
    };
  } else {
    return {
      tier: 'TIER_3_ATTENDANCE_MENU',
      lang: 'en-IN',
      text: 'Attendance Menu. Press 1 for Total Present Days. Press 2 for Absent Days and Leaves. Press 3 for Half-Days count. Press 4 for Overtime Hours and Earnings. Press 5 for Complete Attendance Summary. Press 0 to return to Main Menu.',
    };
  }
}

/**
 * Multi-Tier DTMF Input Processor
 *
 * @param {string} key - Pressed DTMF key ('0'-'9', '*', '#')
 * @param {object} state - AppContext state
 * @param {string} activeWorkerId - Selected worker ID (Strict Profile Isolation)
 * @param {object} session - { tier: 'TIER_1_LANGUAGE' | 'TIER_2_MAIN_MENU' | 'TIER_3_ATTENDANCE_MENU', lang: 'hi-IN' | 'en-IN' }
 */
export function processMultiTierDtmf(key, state, activeWorkerId, session = {}) {
  const currentTier = session.tier || 'TIER_2_MAIN_MENU';
  const currentLang = session.lang || 'hi-IN';
  const isHindi = String(currentLang).toLowerCase().startsWith('hi');
  const cleanKey = String(key || '').trim();

  // Instant Stop Command (#) applies globally across all tiers
  if (cleanKey === '#') {
    return {
      action: 'STOP',
      tier: currentTier,
      lang: currentLang,
      text: '',
      spokenWords: '',
      shouldStopAudio: true,
    };
  }

  // ════════════════════════════════════════════════════════════════
  // TIER 1: INITIAL LANGUAGE SELECTION
  // ════════════════════════════════════════════════════════════════
  if (currentTier === 'TIER_1_LANGUAGE') {
    if (cleanKey === '1') {
      // Switched to English
      const nextMenu = getMainMenuPrompt('en-IN');
      return {
        action: 'TRANSITION_TIER',
        tier: 'TIER_2_MAIN_MENU',
        lang: 'en-IN',
        text: 'Language set to English. ' + nextMenu.text,
        spokenWords: 'Language set to English. ' + nextMenu.text,
      };
    } else if (cleanKey === '2' || cleanKey === '0') {
      // Switched to Hindi
      const nextMenu = getMainMenuPrompt('hi-IN');
      return {
        action: 'TRANSITION_TIER',
        tier: 'TIER_2_MAIN_MENU',
        lang: 'hi-IN',
        text: 'भाषा हिन्दी सेट की गई है। ' + nextMenu.text,
        spokenWords: 'भाषा हिन्दी सेट की गई है। ' + nextMenu.text,
      };
    } else {
      // Unrecognized key -> prompt again
      return {
        action: 'RETRY',
        tier: 'TIER_1_LANGUAGE',
        lang: currentLang,
        text: 'For English, press 1. Hindi ke liye 2 dabayein.',
        spokenWords: 'For English, press 1. Hindi ke liye 2 dabayein.',
      };
    }
  }

  // Calculate isolated worker ledger with guaranteed fallback
  const ledger = calculateWorkerLedger(state, activeWorkerId);
  const {
    worker,
    netSalary,
    presentDays,
    absentDays,
    halfDays,
    overtimeDays,
    overtimeHours,
    overtimePay,
    effectiveDays,
    epfDeduction,
    totalPfBalance,
    approvedLeaves,
    earnedBasic,
    totalAllowances,
    grossSalary,
    esicDeduction,
  } = ledger;

  // Language toggle shortcut (*)
  if (cleanKey === '*') {
    const newLang = isHindi ? 'en-IN' : 'hi-IN';
    const nextMenu =
      currentTier === 'TIER_3_ATTENDANCE_MENU'
        ? getAttendanceSubMenuPrompt(newLang)
        : getMainMenuPrompt(newLang);

    const switchMsg = newLang === 'en-IN' ? 'Language switched to English. ' : 'भाषा हिन्दी में बदली गई है। ';
    return {
      action: 'SWITCH_LANG',
      tier: currentTier,
      lang: newLang,
      text: switchMsg + nextMenu.text,
      spokenWords: switchMsg + nextMenu.text,
    };
  }

  // ════════════════════════════════════════════════════════════════
  // TIER 3: DETAILED ATTENDANCE & OVERTIME SUB-MENU
  // ════════════════════════════════════════════════════════════════
  if (currentTier === 'TIER_3_ATTENDANCE_MENU') {
    switch (cleanKey) {
      case '1': {
        // Press 1: Total Present Days
        const spokenCount = speakNaturalNumber(presentDays, currentLang, false);
        const text = isHindi
          ? `आप इस महीने ${spokenCount} दिन उपस्थित रहे हैं।`
          : `Your total attendance for this month is ${spokenCount} days.`;
        return {
          action: 'SPEAK',
          tier: 'TIER_3_ATTENDANCE_MENU',
          lang: currentLang,
          topic: 'present_days',
          text,
          spokenWords: text,
        };
      }

      case '2': {
        // Press 2: Absent Days & Leaves
        const spokenAbsent = speakNaturalNumber(absentDays, currentLang, false);
        const spokenLeaves = speakNaturalNumber(approvedLeaves, currentLang, false);
        const text = isHindi
          ? `आप इस महीने ${spokenAbsent} दिन अनुपस्थित रहे हैं, और आपकी ${spokenLeaves} छुट्टियां स्वीकृत हैं।`
          : `You have ${spokenAbsent} absent days and ${spokenLeaves} approved leaves this month.`;
        return {
          action: 'SPEAK',
          tier: 'TIER_3_ATTENDANCE_MENU',
          lang: currentLang,
          topic: 'absent_days',
          text,
          spokenWords: text,
        };
      }

      case '3': {
        // Press 3: Half-Days count
        const spokenHalf = speakNaturalNumber(halfDays, currentLang, false);
        const text = isHindi
          ? `इस महीने आपके कुल ${spokenHalf} हाफ-डे दर्ज हैं।`
          : `You have ${spokenHalf} half-days logged for this month.`;
        return {
          action: 'SPEAK',
          tier: 'TIER_3_ATTENDANCE_MENU',
          lang: currentLang,
          topic: 'half_days',
          text,
          spokenWords: text,
        };
      }

      case '4': {
        // Press 4: Overtime Hours & Earnings
        const spokenHours = speakNaturalNumber(overtimeHours, currentLang, false);
        const spokenPay = speakNaturalNumber(overtimePay, currentLang, true);
        const text = isHindi
          ? `आपने इस महीने ${spokenHours} घंटे ओवरटाइम कार्य किया है, जिसकी कुल कमाई ${spokenPay} है।`
          : `You have completed ${spokenHours} hours of overtime, earning ${spokenPay}.`;
        return {
          action: 'SPEAK',
          tier: 'TIER_3_ATTENDANCE_MENU',
          lang: currentLang,
          topic: 'overtime',
          text,
          spokenWords: text,
        };
      }

      case '5': {
        // Press 5: Complete Attendance & Overtime Summary
        const pWord = speakNaturalNumber(presentDays, currentLang, false);
        const aWord = speakNaturalNumber(absentDays, currentLang, false);
        const otHoursWord = speakNaturalNumber(overtimeHours, currentLang, false);
        const otPayWord = speakNaturalNumber(overtimePay, currentLang, true);
        const effWord = speakNaturalNumber(effectiveDays, currentLang, false);

        const text = isHindi
          ? `पूरी हाजिरी रिपोर्ट: उपस्थित दिन ${pWord}, अनुपस्थित दिन ${aWord}, ओवरटाइम ${otHoursWord} घंटे (कमाई ${otPayWord}), और कुल प्रभावी कार्य दिवस ${effWord} दिन हैं।`
          : `Complete attendance summary: ${pWord} present days, ${aWord} absent days, ${otHoursWord} overtime hours with earnings of ${otPayWord}, and ${effWord} total effective working days.`;
        return {
          action: 'SPEAK',
          tier: 'TIER_3_ATTENDANCE_MENU',
          lang: currentLang,
          topic: 'attendance_summary',
          text,
          spokenWords: text,
        };
      }

      case '0':
      default: {
        // Press 0: Return to Tier 2 Main Menu
        const nextMenu = getMainMenuPrompt(currentLang);
        return {
          action: 'TRANSITION_TIER',
          tier: 'TIER_2_MAIN_MENU',
          lang: currentLang,
          text: isHindi ? 'मुख्य मेनू में वापस आ गए हैं। ' + nextMenu.text : 'Returned to Main Menu. ' + nextMenu.text,
          spokenWords: isHindi ? 'मुख्य मेनू में वापस आ गए हैं। ' + nextMenu.text : 'Returned to Main Menu. ' + nextMenu.text,
        };
      }
    }
  }

  // ════════════════════════════════════════════════════════════════
  // TIER 2: MAIN MENU (Direct Point-to-Point Answers)
  // ════════════════════════════════════════════════════════════════
  switch (cleanKey) {
    case '1': {
      // STRICT POINT-TO-POINT: Salary Query (Net Salary ONLY)
      const spokenNet = speakNaturalNumber(netSalary, currentLang, true);
      const text = isHindi
        ? `आपकी इस महीने की नेट सैलरी ${spokenNet} है।`
        : `Your net salary for this month is ${spokenNet}.`;
      return {
        action: 'SPEAK',
        tier: 'TIER_2_MAIN_MENU',
        lang: currentLang,
        topic: 'salary',
        text,
        spokenWords: text,
        details: { netSalary, punchingId: worker.punchingId },
      };
    }

    case '2': {
      // Key 2 triggers Tier 3 Attendance & Overtime Sub-Menu!
      const subMenu = getAttendanceSubMenuPrompt(currentLang);
      return {
        action: 'TRANSITION_TIER',
        tier: 'TIER_3_ATTENDANCE_MENU',
        lang: currentLang,
        topic: 'attendance_menu',
        text: subMenu.text,
        spokenWords: subMenu.text,
      };
    }

    case '3': {
      // STRICT POINT-TO-POINT: PF / ESIC Query
      const spokenDeduction = speakNaturalNumber(epfDeduction, currentLang, true);
      const spokenBalance = speakNaturalNumber(totalPfBalance, currentLang, true);
      const text = isHindi
        ? `इस महीने आपका PF ${spokenDeduction} कटा है, और आपका टोटल बैलेंस ${spokenBalance} है।`
        : `Your PF deduction for this month is ${spokenDeduction}, and your total balance is ${spokenBalance}.`;
      return {
        action: 'SPEAK',
        tier: 'TIER_2_MAIN_MENU',
        lang: currentLang,
        topic: 'pf',
        text,
        spokenWords: text,
        details: { epfDeduction, totalPfBalance, pfNumber: worker.pfNumber },
      };
    }

    case '4': {
      // EXPLICIT FULL BREAKDOWN: Itemized details
      const bWord = speakNaturalNumber(earnedBasic, currentLang, true);
      const aWord = speakNaturalNumber(totalAllowances, currentLang, true);
      const otWord = speakNaturalNumber(overtimePay, currentLang, true);
      const gWord = speakNaturalNumber(grossSalary, currentLang, true);
      const pfWord = speakNaturalNumber(epfDeduction, currentLang, true);
      const esiWord = speakNaturalNumber(esicDeduction, currentLang, true);
      const netWord = speakNaturalNumber(netSalary, currentLang, true);

      const text = isHindi
        ? `पूरा विवरण: मूल वेतन ${bWord}, कुल भत्ते ${aWord}, ओवरटाइम ${otWord}, ग्रॉस ${gWord} है। PF कटौती ${pfWord}, ESIC कटौती ${esiWord} के बाद आपकी नेट सैलरी ${netWord} है।`
        : `Full breakdown: Basic pay ${bWord}, allowances ${aWord}, overtime ${otWord}, gross ${gWord}. After PF deduction of ${pfWord} and ESIC of ${esiWord}, your net salary is ${netWord}.`;

      return {
        action: 'SPEAK',
        tier: 'TIER_2_MAIN_MENU',
        lang: currentLang,
        topic: 'breakdown',
        text,
        spokenWords: text,
        details: ledger,
      };
    }

    case '9': {
      // ESCALATE TO HR SUPPORT TEAM
      const text = isHindi
        ? 'आपकी कॉल हमारे एचआर सपोर्ट टीम से कनेक्ट की जा रही है। आपकी सहायता टिकट दर्ज कर ली गई है।'
        : 'Connecting your call to our HR Support Team. Your assistance ticket has been recorded.';

      return {
        action: 'ESCALATE',
        tier: 'TIER_2_MAIN_MENU',
        lang: currentLang,
        topic: 'escalate',
        text,
        spokenWords: text,
        shouldCreateTicket: true,
        details: { workerName: worker.name, punchingId: worker.punchingId },
      };
    }

    case '0':
    default: {
      // Repeat Main Menu
      const menu = getMainMenuPrompt(currentLang);
      return {
        action: 'SPEAK',
        tier: 'TIER_2_MAIN_MENU',
        lang: currentLang,
        topic: 'menu',
        text: menu.text,
        spokenWords: menu.text,
      };
    }
  }
}

/**
 * Natural Spoken Voice Query Processor with Conversational Interrupts & Direct Answers
 */
export function processSpokenVoiceQuery(queryText, state, activeWorkerId, session = {}) {
  const q = String(queryText || '').toLowerCase().trim();
  const currentLang = session.lang || (q.includes('english') ? 'en-IN' : 'hi-IN');
  const isHindi = String(currentLang).toLowerCase().startsWith('hi');

  // 1. Instant Stop Command ("Ruko", "Stop", "Chup", "Bas", "रुको", "स्टॉप", "चुप", "बस")
  const stopKeywords = ['ruko', 'stop', 'chup', 'bas', 'रुको', 'स्टॉप', 'चुप', 'बस', 'शांत', 'pause', 'quiet', 'cancel'];
  if (stopKeywords.some((w) => q === w || q.startsWith(w + ' ') || q.endsWith(' ' + w))) {
    return {
      action: 'STOP',
      topic: 'stop',
      lang: currentLang,
      textHi: '',
      textHinglish: '',
      spokenWords: '',
      shouldStopAudio: true,
    };
  }

  // 2. Greeting Intent ("Hi", "Hello", "Namaste", "नमस्ते")
  const greetingKeywords = ['hi', 'hello', 'namaste', 'नमस्ते', 'हेलो', 'हाय', 'pranam', 'प्रणाम'];
  if (greetingKeywords.some((w) => q === w || q.startsWith(w + ' ') || q.startsWith(w + '!'))) {
    const textHi = 'नमस्ते! मैं आपका स्मार्ट लेबर सहायक हूँ। आप बोलकर या नंबर दबाकर अपनी सैलरी या हाजिरी की जानकारी ले सकते हैं।';
    const textEn = 'Hello! I am your Smart Labour Assistant. You can speak or press numbers to check your salary or attendance.';
    return {
      action: 'SPEAK',
      topic: 'greeting',
      lang: currentLang,
      textHi,
      textHinglish: textEn,
      spokenWords: isHindi ? textHi : textEn,
    };
  }

  // 3. Language Switch Explicit Command ("Speak in English", "English me bolo", "Hindi me bolo")
  if (q.includes('speak in english') || q.includes('english me bolo') || q.includes('in english')) {
    const text = 'Switched to English. How can I help you with your salary, attendance, or PF?';
    return {
      action: 'SWITCH_LANG',
      topic: 'lang_switch',
      lang: 'en-IN',
      textHi: text,
      textHinglish: text,
      spokenWords: text,
    };
  }

  if (q.includes('speak in hindi') || q.includes('hindi me bolo') || q.includes('हिन्दी में बोलो') || q.includes('in hindi')) {
    const text = 'भाषा हिन्दी सेट कर दी गई है। आप अपनी सैलरी, हाजिरी, या पीएफ के बारे में पूछ सकते हैं।';
    return {
      action: 'SWITCH_LANG',
      topic: 'lang_switch',
      lang: 'hi-IN',
      textHi: text,
      textHinglish: text,
      spokenWords: text,
    };
  }

  // 4. Time Period Clarification ("Kya yeh 2 mahine ka hai?", "Yeh kab ka hai?")
  if (
    q.includes('2 mahine') ||
    q.includes('do mahine') ||
    q.includes('kab ka hai') ||
    q.includes('kaun se mahine') ||
    q.includes('kis mahine') ||
    q.includes('which month') ||
    q.includes('कब का है') ||
    q.includes('किस महीने')
  ) {
    const textHi = 'यह आपकी इस चल रहे महीने (Current Month) की सटीक जानकारी है।';
    const textEn = 'This information is for the current running month.';
    return {
      action: 'SPEAK',
      topic: 'context_clarification',
      lang: currentLang,
      textHi,
      textHinglish: textEn,
      spokenWords: isHindi ? textHi : textEn,
    };
  }

  const ledger = calculateWorkerLedger(state, activeWorkerId);
  const { netSalary, presentDays, epfDeduction, totalPfBalance, earnedBasic, totalAllowances, overtimePay, grossSalary, esicDeduction } = ledger;

  // 5. Full Breakdown Request ("Pura detail batao", "Breakdown do", "Give full breakdown")
  const breakdownKeywords = ['pura detail', 'breakdown', 'detail me', 'full details', 'pura batao', 'पूरा विवरण', 'विस्तार से', 'give full breakdown'];
  if (breakdownKeywords.some((w) => q.includes(w))) {
    const bWord = speakNaturalNumber(earnedBasic, currentLang, true);
    const aWord = speakNaturalNumber(totalAllowances, currentLang, true);
    const otWord = speakNaturalNumber(overtimePay, currentLang, true);
    const gWord = speakNaturalNumber(grossSalary, currentLang, true);
    const pfWord = speakNaturalNumber(epfDeduction, currentLang, true);
    const esiWord = speakNaturalNumber(esicDeduction, currentLang, true);
    const netWord = speakNaturalNumber(netSalary, currentLang, true);

    const textHi = `पूरा विवरण: मूल वेतन ${bWord}, कुल भत्ते ${aWord}, ओवरटाइम ${otWord}, ग्रॉस ${gWord} है। PF कटौती ${pfWord}, ESIC कटौती ${esiWord} के बाद आपकी नेट सैलरी ${netWord} है।`;
    const textEn = `Full breakdown: Basic pay ${bWord}, allowances ${aWord}, overtime ${otWord}, gross ${gWord}. After PF deduction of ${pfWord} and ESIC of ${esiWord}, your net salary is ${netWord}.`;

    return {
      action: 'SPEAK',
      topic: 'breakdown',
      lang: currentLang,
      textHi,
      textHinglish: textEn,
      spokenWords: isHindi ? textHi : textEn,
    };
  }

  // 6. Direct Salary Query ("Mera salary kitna hai?", "Kitne paise aaye?", "सैलरी", "तनख्वाह")
  const isSalary =
    q.includes('salary') ||
    q.includes('सैलरी') ||
    q.includes('तनख्वाह') ||
    q.includes('paise') ||
    q.includes('पैसे') ||
    q.includes('kamai') ||
    q.includes('कमाई') ||
    q.includes('vetan') ||
    q.includes('वेतन') ||
    q.includes('kitna hai') ||
    q.includes('kitne paise');

  // 7. Direct Attendance Query ("Meri haziri kitni hai?", "हाजिरी", "छुट्टी", "attendance")
  const isAttendance =
    q.includes('haziri') ||
    q.includes('हाजिरी') ||
    q.includes('attendance') ||
    q.includes('present') ||
    q.includes('absent') ||
    q.includes('छुट्टी') ||
    q.includes('chhutti') ||
    q.includes('उपस्थिति');

  // 8. Direct PF Query ("Mera PF kitna kata?", "पीएफ", "PF balance")
  const isPf =
    q.includes('pf') ||
    q.includes('पीएफ') ||
    q.includes('provident') ||
    q.includes('uan') ||
    q.includes('esic') ||
    q.includes('ईएसआईसी') ||
    q.includes('भविष्य निधि');

  if (isSalary) {
    const spokenNet = speakNaturalNumber(netSalary, currentLang, true);
    const textHi = `आपकी इस महीने की नेट सैलरी ${spokenNet} है।`;
    const textEn = `Your net salary for this month is ${spokenNet}.`;
    return {
      action: 'SPEAK',
      topic: 'salary',
      lang: currentLang,
      textHi,
      textHinglish: textEn,
      spokenWords: isHindi ? textHi : textEn,
    };
  }

  if (isAttendance) {
    const spokenDays = speakNaturalNumber(presentDays, currentLang, false);
    const textHi = `आप इस महीने ${spokenDays} दिन प्रेजेंट रहे हैं।`;
    const textEn = `Your total attendance for this month is ${spokenDays} days.`;
    return {
      action: 'SPEAK',
      topic: 'attendance',
      lang: currentLang,
      textHi,
      textHinglish: textEn,
      spokenWords: isHindi ? textHi : textEn,
    };
  }

  if (isPf) {
    const spokenDeduction = speakNaturalNumber(epfDeduction, currentLang, true);
    const spokenBalance = speakNaturalNumber(totalPfBalance, currentLang, true);
    const textHi = `इस महीने आपका PF ${spokenDeduction} कटा है, और आपका टोटल बैलेंस ${spokenBalance} है।`;
    const textEn = `Your PF deduction for this month is ${spokenDeduction}, and your total balance is ${spokenBalance}.`;
    return {
      action: 'SPEAK',
      topic: 'pf',
      lang: currentLang,
      textHi,
      textHinglish: textEn,
      spokenWords: isHindi ? textHi : textEn,
    };
  }

  // 9. Unhandled / Complex Queries -> Escalate to HR
  const textHi = 'आपके इस विशिष्ट सवाल के लिए मैं आपकी बात HR टीम से कनेक्ट कर देता हूँ।';
  const textEn = 'For your specific query, I am connecting you with the HR Support Team.';
  return {
    action: 'ESCALATE',
    topic: 'unmatched',
    lang: currentLang,
    textHi,
    textHinglish: textEn,
    spokenWords: isHindi ? textHi : textEn,
    shouldCreateTicket: true,
    originalQuery: queryText,
  };
}

/**
 * Backward compatibility wrapper for processIvrDtmf
 */
export function processIvrDtmf(key, state, activeWorkerId, session = {}) {
  const result = processMultiTierDtmf(key, state, activeWorkerId, session);
  return {
    ...result,
    textHi: result.text,
    textEn: result.text,
  };
}

export default {
  calculateWorkerLedger,
  getInitialLanguagePrompt,
  getMainMenuPrompt,
  getAttendanceSubMenuPrompt,
  processMultiTierDtmf,
  processIvrDtmf,
  processSpokenVoiceQuery,
};
