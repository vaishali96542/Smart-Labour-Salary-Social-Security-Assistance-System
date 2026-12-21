/* ────────────────────────────────────────────────────────────
   NATURAL NUMBER-TO-WORDS SPEECH PRONUNCIATION MODULE
   ────────────────────────────────────────────────────────────
   Provides authentic spoken word representation for numbers in
   both Hindi (hi-IN) and Indian English (en-IN).
   Prevents synthetic speech engines from pronouncing numbers
   as individual digits (e.g., "one nine zero zero zero").
   ──────────────────────────────────────────────────────────── */

const HINDI_ONES = [
  'शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ',
  'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस',
  'बीस', 'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस',
  'तीस', 'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस',
  'चालीस', 'इकतालीस', 'बयालीस', 'तैंतालीस', 'चवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास',
  'पचास', 'इक्यावन', 'बावन', 'तिरेपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ',
  'साठ', 'इकसठ', 'बासठ', 'तिरेसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सरसठ', 'अड़सठ', 'उनहत्तर',
  'सत्तर', 'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उन्नासी',
  'अस्सी', 'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सतासी', 'अट्ठासी', 'नवासी',
  'नब्बे', 'इक्यानवे', 'बानवे', 'तिरानवे', 'चौरानवे', 'पंचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे', 'निन्यानवे',
];

const ENGLISH_ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];

const ENGLISH_TENS = [
  '', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
];

/**
 * Converts integers up to 99,99,999 to natural Hindi words
 */
export function numberToWordsHindi(num) {
  const n = Math.round(Number(num));
  if (isNaN(n) || n === 0) return 'शून्य';
  if (n < 0) return 'ऋण ' + numberToWordsHindi(-n);

  if (n < 100) {
    return HINDI_ONES[n] || String(n);
  }

  // Hundreds: 100 - 999
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rem = n % 100;
    const remStr = rem > 0 ? ' ' + numberToWordsHindi(rem) : '';
    return HINDI_ONES[hundreds] + ' सौ' + remStr;
  }

  // Thousands: 1,000 - 99,999
  if (n < 100000) {
    const thousands = Math.floor(n / 1000);
    const rem = n % 1000;
    const remStr = rem > 0 ? ' ' + numberToWordsHindi(rem) : '';
    return HINDI_ONES[thousands] + ' हज़ार' + remStr;
  }

  // Lakhs: 1,00,000 - 99,99,999
  if (n < 10000000) {
    const lakhs = Math.floor(n / 100000);
    const rem = n % 100000;
    const remStr = rem > 0 ? ' ' + numberToWordsHindi(rem) : '';
    return HINDI_ONES[lakhs] + ' लाख' + remStr;
  }

  // Crores: 1,00,00,000+
  const crores = Math.floor(n / 10000000);
  const rem = n % 10000000;
  const remStr = rem > 0 ? ' ' + numberToWordsHindi(rem) : '';
  return HINDI_ONES[crores] + ' करोड़' + remStr;
}

/**
 * Converts integers to natural English words
 */
export function numberToWordsEnglish(num) {
  const n = Math.round(Number(num));
  if (isNaN(n) || n === 0) return 'zero';
  if (n < 0) return 'minus ' + numberToWordsEnglish(-n);

  if (n < 20) {
    return ENGLISH_ONES[n];
  }

  if (n < 100) {
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return ENGLISH_TENS[tens] + (ones > 0 ? '-' + ENGLISH_ONES[ones] : '');
  }

  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rem = n % 100;
    return (
      ENGLISH_ONES[hundreds] +
      ' hundred' +
      (rem > 0 ? ' and ' + numberToWordsEnglish(rem) : '')
    );
  }

  if (n < 100000) {
    const thousands = Math.floor(n / 1000);
    const rem = n % 1000;
    return (
      numberToWordsEnglish(thousands) +
      ' thousand' +
      (rem > 0 ? ' ' + numberToWordsEnglish(rem) : '')
    );
  }

  if (n < 10000000) {
    const lakhs = Math.floor(n / 100000);
    const rem = n % 100000;
    return (
      numberToWordsEnglish(lakhs) +
      ' lakh' +
      (rem > 0 ? ' ' + numberToWordsEnglish(rem) : '')
    );
  }

  const millions = Math.floor(n / 1000000);
  const rem = n % 1000000;
  return (
    numberToWordsEnglish(millions) +
    ' million' +
    (rem > 0 ? ' ' + numberToWordsEnglish(rem) : '')
  );
}

/**
 * Natural Currency or Quantity Formatter
 * Formats values with natural language pronunciation for TTS engines
 *
 * @param {number} value - Numerical value (e.g. 19000, 5)
 * @param {'hi'|'en'|'hi-IN'|'en-IN'} lang - Language code
 * @param {boolean} isCurrency - Whether to append rupees
 * @returns {string} Natural spoken string
 */
export function speakNaturalNumber(value, lang = 'hi', isCurrency = false) {
  const num = Math.round(Number(value) || 0);
  const isHindi = String(lang).toLowerCase().startsWith('hi');

  if (isHindi) {
    const words = numberToWordsHindi(num);
    return isCurrency ? `${words} रुपये` : words;
  } else {
    const words = numberToWordsEnglish(num);
    return isCurrency ? `Rupees ${words}` : words;
  }
}

