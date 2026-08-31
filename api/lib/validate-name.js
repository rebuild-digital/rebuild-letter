const NAME_REGEX = /^[\p{L}\s'.-]+$/u;
const REPEAT_REGEX = /(.)\1{3,}/;

const FUNCTION_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'am',
  'i', 'we', 'you', 'they', 'he', 'she', 'it',
  'my', 'your', 'our', 'this', 'that',
  'for', 'and', 'but', 'or', 'not',
  'do', 'does', 'did', 'have', 'has', 'will', 'can',
  'should', 'must', 'would', 'could',
  'please', 'stop', 'help', 'need', 'want',
  'let', 'make', 'take', 'give',
]);

// Common English words that are almost never names
const DICTIONARY_WORDS = new Set([
  'about', 'above', 'across', 'after', 'against', 'ahead', 'along', 'also',
  'always', 'another', 'away', 'back', 'bad', 'been', 'before', 'being',
  'below', 'best', 'better', 'between', 'big', 'both', 'bring', 'build',
  'call', 'came', 'change', 'close', 'come', 'cool', 'could', 'dark',
  'dead', 'deep', 'different', 'down', 'each', 'early', 'east', 'end',
  'enough', 'even', 'every', 'evil', 'face', 'fall', 'far', 'fast',
  'feel', 'few', 'find', 'fine', 'first', 'follow', 'found', 'free',
  'from', 'front', 'full', 'get', 'going', 'gone', 'good', 'got',
  'great', 'green', 'grow', 'had', 'hand', 'hard', 'hear', 'here',
  'high', 'hold', 'home', 'hot', 'how', 'human', 'idea', 'important',
  'into', 'just', 'keep', 'kind', 'know', 'large', 'last', 'late',
  'leave', 'left', 'less', 'life', 'light', 'like', 'line', 'little',
  'live', 'long', 'look', 'lost', 'love', 'low', 'main', 'many',
  'matter', 'may', 'mean', 'might', 'mind', 'miss', 'more', 'most',
  'much', 'never', 'new', 'next', 'nice', 'night', 'now', 'off',
  'old', 'once', 'only', 'open', 'other', 'out', 'over', 'own',
  'part', 'people', 'place', 'play', 'point', 'power', 'pull', 'push',
  'put', 'quite', 'read', 'real', 'really', 'right', 'rise', 'round',
  'run', 'said', 'same', 'say', 'see', 'seem', 'set', 'show',
  'side', 'since', 'small', 'some', 'soon', 'stand', 'start', 'still',
  'such', 'sure', 'tell', 'than', 'then', 'there', 'these', 'thing',
  'think', 'those', 'though', 'three', 'through', 'time', 'today',
  'together', 'told', 'too', 'top', 'true', 'try', 'turn', 'under',
  'until', 'upon', 'use', 'very', 'wait', 'walk', 'way', 'well',
  'went', 'what', 'when', 'where', 'which', 'while', 'white', 'who',
  'whole', 'why', 'wide', 'with', 'without', 'word', 'work', 'world',
  'wrong', 'year', 'yet', 'young',
  'platform', 'platforms', 'social', 'europe', 'european', 'rebuild',
  'sign', 'letter', 'support', 'vote', 'against', 'protest', 'resist',
  'fight', 'join', 'movement', 'cause', 'action', 'demand', 'refuse',
]);

// Words that are both common English words AND common first names — don't penalise these
const NAME_WORDS = new Set([
  'rose', 'grace', 'hunter', 'will', 'faith', 'mark', 'bill', 'bob',
  'carol', 'dawn', 'earl', 'eve', 'flora', 'gene', 'glen', 'grant',
  'guy', 'heath', 'hope', 'iris', 'ivy', 'jack', 'jade', 'jasmine',
  'jean', 'jenny', 'jerry', 'joy', 'june', 'lance', 'lee', 'lily',
  'may', 'melody', 'mercy', 'noble', 'olive', 'pearl', 'penny',
  'peter', 'ray', 'reed', 'rob', 'robin', 'ruby', 'sandy', 'scott',
  'sue', 'terry', 'troy', 'vera', 'wade', 'ward', 'art', 'ash',
  'august', 'autumn', 'bell', 'berry', 'brook', 'chad', 'chance',
  'clay', 'cliff', 'cole', 'dale', 'dean', 'del', 'drew', 'duke',
  'faith', 'fern', 'ford', 'frank', 'gale', 'gary', 'hazel', 'holly',
  'hugo', 'ira', 'jake', 'jay', 'jo', 'kirk', 'lane', 'laurel',
  'leon', 'levi', 'long', 'luc', 'max', 'mercy', 'mike', 'miles',
  'misty', 'moss', 'noel', 'norm', 'nova', 'pat', 'phil', 'pierce',
  'price', 'prince', 'rich', 'rick', 'rocky', 'rod', 'roger', 'skip',
  'star', 'stone', 'storm', 'summer', 'taylor', 'tom', 'vale', 'van',
  'victor', 'violet', 'will', 'winter', 'wolf',
]);

const MAX_LENGTH = 60;
const MAX_WORDS = 8;
const MAX_WORD_LENGTH = 20;
const MIN_LENGTH = 2;
const FUNCTION_WORD_THRESHOLD = 2;
const SUSPICION_THRESHOLD = 4;

function isValidName(name) {
  if (!name || typeof name !== 'string') {
    return { valid: false, reason: 'The name you\'ve entered must be at least 2 characters.' };
  }

  const trimmed = name.trim();

  if (trimmed.length < MIN_LENGTH) {
    return { valid: false, reason: 'The name you\'ve entered must be at least 2 characters.' };
  }

  if (trimmed.length > MAX_LENGTH) {
    return { valid: false, reason: 'The name you\'re using must be 60 characters or fewer. Your first name on its own works too.' };
  }

  if (!NAME_REGEX.test(trimmed)) {
    return { valid: false, reason: 'The name you\'ve entered can only contain letters, spaces, hyphens, apostrophes, and dots.' };
  }

  if (REPEAT_REGEX.test(trimmed)) {
    return { valid: false, reason: 'The name you\'ve entered doesn\'t look quite right. Try using just your first or last name.' };
  }

  const words = trimmed.split(/\s+/);

  if (words.length > MAX_WORDS) {
    return { valid: false, reason: 'The name you\'ve entered has too many words. Your first name on its own works too.' };
  }

  if (words.some(w => w.length > MAX_WORD_LENGTH)) {
    return { valid: false, reason: 'The name you\'ve entered doesn\'t look quite right. Try using just your first or last name.' };
  }

  const functionWordCount = words.filter(w => FUNCTION_WORDS.has(w.toLowerCase())).length;
  if (functionWordCount >= FUNCTION_WORD_THRESHOLD) {
    return { valid: false, reason: 'It looks like you\'ve entered a message rather than a name. Your first name on its own works too.' };
  }

  return { valid: true, reason: null };
}

function getSuspicionScore(name) {
  const trimmed = (name || '').trim();
  if (!trimmed) return { score: 0, signals: [] };

  const words = trimmed.split(/\s+/);
  let score = 0;
  const signals = [];

  // No word starts with uppercase
  const anyWordCapitalised = words.some(w => /^\p{Lu}/u.test(w));
  if (!anyWordCapitalised) {
    score += 3;
    signals.push('no_word_capitalised');
  }

  // No uppercase letters anywhere
  if (trimmed === trimmed.toLowerCase()) {
    score += 2;
    signals.push('all_lowercase');
  }

  // Contains exactly 1 function word (2+ is already hard-rejected)
  // Skip words that are also common names (e.g. "Will")
  const fnCount = words.filter(w => {
    const lower = w.toLowerCase();
    return FUNCTION_WORDS.has(lower) && !NAME_WORDS.has(lower);
  }).length;
  if (fnCount === 1) {
    score += 2;
    signals.push('one_function_word');
  }

  // Dictionary word check (skip words that are also common names)
  let dictWordCount = 0;
  let nonNameDictWords = 0;
  for (const w of words) {
    const lower = w.toLowerCase();
    if (NAME_WORDS.has(lower)) continue;
    if (DICTIONARY_WORDS.has(lower)) {
      dictWordCount++;
      nonNameDictWords++;
      score += 1;
      signals.push('dict_word:' + lower);
    }
  }

  // Bonus: ALL words are dictionary words and none are name-words
  if (nonNameDictWords === words.length && words.length > 1) {
    score += 3;
    signals.push('all_words_dictionary');
  }

  // 4+ words
  if (words.length >= 4) {
    score += 1;
    signals.push('four_plus_words');
  }

  return { score, signals };
}

function getModerationStatus(name) {
  const { score, signals } = getSuspicionScore(name);
  return {
    status: score >= SUSPICION_THRESHOLD ? 'pending_review' : 'auto_approved',
    score,
    signals,
  };
}

module.exports = { isValidName, getSuspicionScore, getModerationStatus, MAX_LENGTH, SUSPICION_THRESHOLD };
