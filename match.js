const NUMBER_WORDS = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7',
  eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12', thirteen: '13',
  fourteen: '14', fifteen: '15', sixteen: '16', seventeen: '17', eighteen: '18',
  nineteen: '19', twenty: '20',
};

export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => NUMBER_WORDS[w] ?? w);
}

function distance(a, b) {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return prev[b.length];
}

// Numbers must match exactly ("18" is not "8"); short words get no slack, longer
// words tolerate the small slips speech recognition makes ("Parijs" for "Paris").
function allowedEdits(target) {
  if (/^\d+$/.test(target)) return 0;
  if (target.length <= 3) return 0;
  if (target.length <= 5) return 1;
  return 2;
}

function matchesAnswer(words, answer) {
  const target = normalize(answer);
  if (!target.length || !words.length) return false;
  const glued = target.join('');
  const limit = allowedEdits(glued);
  for (let size = Math.max(1, target.length - 1); size <= target.length + 1; size++) {
    for (let i = 0; i + size <= words.length; i++) {
      if (distance(words.slice(i, i + size).join(''), glued) <= limit) return true;
    }
  }
  return false;
}

export function checkAnswer(alternatives, accepted) {
  const list = (Array.isArray(alternatives) ? alternatives : [alternatives]).map((a) => String(a ?? '').trim());
  const heard = list.find(Boolean) ?? '';
  for (const alt of list) {
    const words = normalize(alt);
    for (const answer of accepted) {
      if (matchesAnswer(words, answer)) return { correct: true, heard, matched: answer };
    }
  }
  return { correct: false, heard, matched: null };
}
