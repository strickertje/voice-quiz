// Apple ships joke voices (Albert, Bubbles, ...) as regular en-US voices, often listed first.
const NOVELTY = new Set([
  'albert', 'bad news', 'bahh', 'bells', 'boing', 'bubbles', 'cellos', 'deranged', 'good news',
  'hysterical', 'jester', 'organ', 'pipe organ', 'superstar', 'trinoids', 'whisper', 'wobble', 'zarvox',
]);
const DATED = new Set(['fred', 'junior', 'kathy', 'ralph']);
const PREFERRED = [
  'ava', 'zoe', 'samantha', 'allison', 'evan', 'nathan', 'joelle', 'noelle', 'susan', 'tom', 'nicky',
  'aaron', 'serena', 'kate', 'daniel', 'karen', 'moira', 'aria', 'jenny', 'guy', 'google us english',
  'google uk english female',
];

function baseName(voice) {
  return String(voice.name || '').toLowerCase().replace(/\s*\(.*\)\s*/g, ' ').replace(/^microsoft\s+/, '').trim();
}

export function isEnglish(voice) {
  return /^en([-_]|$)/i.test(voice.lang || '');
}

export function isNovelty(voice) {
  return NOVELTY.has(baseName(voice));
}

export function rankVoice(voice) {
  if (!isEnglish(voice) || isNovelty(voice)) return -Infinity;
  const id = `${voice.name} ${voice.voiceURI || ''}`.toLowerCase();
  const name = baseName(voice);
  let score = 0;
  if (/premium/.test(id)) score += 60;
  else if (/enhanced/.test(id)) score += 45;
  if (/natural|neural/.test(id)) score += 45;
  if (/^google /.test(name)) score += 30;
  const pref = PREFERRED.findIndex((p) => name === p || name.startsWith(`${p} `));
  if (pref >= 0) score += 30 - pref * 0.5;
  if (DATED.has(name)) score -= 30;
  if (/eloquence|grandma|grandpa|rocko|sandy|shelley|eddy|flo|reed/.test(id)) score -= 10;
  const lang = (voice.lang || '').replace('_', '-').toLowerCase();
  if (lang === 'en-us') score += 10;
  else if (lang === 'en-gb') score += 8;
  else score += 4;
  if (voice.localService) score += 2;
  return score;
}

export function sortVoices(voices) {
  return voices
    .filter((v) => rankVoice(v) > -Infinity)
    .sort((a, b) => rankVoice(b) - rankVoice(a) || String(a.name).localeCompare(String(b.name)));
}

export function chooseVoice(voices, savedUri) {
  const sorted = sortVoices(voices);
  return sorted.find((v) => savedUri && v.voiceURI === savedUri) || sorted[0] || null;
}
