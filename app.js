import { checkAnswer } from './match.js';
import { QUESTIONS } from './questions.js';
import { chooseVoice, sortVoices } from './voices.js';

const $ = (id) => document.getElementById(id);
const el = {
  start: $('screen-start'),
  question: $('screen-question'),
  end: $('screen-end'),
  btnStart: $('btn-start'),
  supportNote: $('support-note'),
  voiceRow: $('voice-row'),
  voiceSelect: $('voice-select'),
  btnPreview: $('btn-preview'),
  voiceTip: $('voice-tip'),
  progress: $('q-progress'),
  score: $('q-score'),
  qText: $('q-text'),
  btnRepeat: $('btn-repeat'),
  mic: $('btn-mic'),
  status: $('mic-status'),
  heard: $('heard'),
  typeForm: $('type-form'),
  typeInput: $('type-input'),
  btnType: $('btn-type'),
  feedback: $('feedback'),
  btnNext: $('btn-next'),
  endTitle: $('end-title'),
  endScore: $('end-score'),
  endList: $('end-list'),
  btnAgain: $('btn-again'),
};

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;

let index = 0;
let score = 0;
let answered = false;
let results = [];
let rec = null;
let listening = false;
let stopTimer = 0;
let voice = null;

const VOICE_KEY = 'quiz.voice';
const PREVIEW_LINE = "Hi! I'll be reading your quiz questions.";

function savedVoiceUri() {
  try {
    return localStorage.getItem(VOICE_KEY);
  } catch {
    return null;
  }
}

function voiceLabel(v) {
  return /\(/.test(v.name) ? v.name : `${v.name} (${v.lang})`;
}

function pickVoice() {
  const voices = synth?.getVoices?.() || [];
  voice = chooseVoice(voices, savedVoiceUri());
  const list = sortVoices(voices);
  el.voiceRow.hidden = list.length === 0;
  el.voiceSelect.replaceChildren(
    ...list.map((v) => {
      const o = document.createElement('option');
      o.value = v.voiceURI;
      o.textContent = voiceLabel(v);
      o.selected = v === voice;
      return o;
    })
  );
  el.voiceTip.hidden = !voice || /premium|enhanced|natural|neural|google/i.test(`${voice.name} ${voice.voiceURI}`);
  return voices.length;
}

if (synth) {
  synth.addEventListener?.('voiceschanged', pickVoice);
  // Safari can return an empty list at first and not always fire voiceschanged.
  let tries = 0;
  (function load() {
    if (!pickVoice() && ++tries < 20) setTimeout(load, 250);
  })();
}

function speak(text) {
  return new Promise((resolve) => {
    if (!synth) return resolve();
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = voice?.lang || 'en-US';
    let done = false;
    // Safari sometimes never fires onend, which would leave the quiz waiting forever.
    const fallback = setTimeout(finish, 2000 + text.length * 110);
    function finish() {
      if (done) return;
      done = true;
      clearTimeout(fallback);
      resolve();
    }
    u.onend = finish;
    u.onerror = finish;
    synth.speak(u);
  });
}

function show(screen) {
  for (const s of [el.start, el.question, el.end]) s.classList.toggle('active', s === screen);
}

function setStatus(text) {
  el.status.textContent = text;
}

function setListening(on) {
  listening = on;
  el.mic.classList.toggle('listening', on);
  el.mic.setAttribute('aria-label', on ? 'Stop listening' : 'Tap to answer');
}

function showTyping(message) {
  if (message) setStatus(message);
  el.typeForm.hidden = false;
  el.btnType.hidden = true;
  el.typeInput.focus();
}

function showQuestion(i) {
  index = i;
  answered = false;
  const q = QUESTIONS[i];
  el.progress.textContent = `Question ${i + 1} of ${QUESTIONS.length}`;
  el.score.textContent = `Score ${score}`;
  el.qText.textContent = q.question;
  el.heard.textContent = '';
  el.feedback.hidden = true;
  el.btnNext.hidden = true;
  el.mic.disabled = false;
  el.btnRepeat.disabled = false;
  el.typeInput.value = '';
  el.typeForm.hidden = true;
  el.btnType.hidden = false;
  if (Recognition) {
    setStatus('Tap the mic and say your answer');
  } else {
    el.mic.disabled = true;
    showTyping('Voice answers are not supported in this browser. Type your answer instead.');
  }
  show(el.question);
  speak(q.question);
}

function errorMessage(code) {
  switch (code) {
    case 'not-allowed':
      return 'Microphone access is blocked. Allow it in your browser settings, or type your answer.';
    case 'service-not-allowed':
      return 'Speech recognition is off. On iPhone, turn on Dictation in Settings → General → Keyboard, or type your answer.';
    case 'audio-capture':
      return 'No microphone found. Type your answer instead.';
    case 'network':
      return 'The speech service could not be reached. Try again or type your answer.';
    default:
      return "Didn't catch that. Tap the mic and try again.";
  }
}

function listen() {
  if (answered) return;
  if (listening) {
    rec?.stop();
    return;
  }
  if (!Recognition) {
    showTyping('Voice answers are not supported in this browser. Type your answer instead.');
    return;
  }
  synth?.cancel();

  rec = new Recognition();
  rec.lang = 'en-US';
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 5;

  let alternatives = [];
  let error = null;

  rec.onresult = (e) => {
    const all = Array.from(e.results);
    const main = all.map((r) => r[0].transcript).join(' ').trim();
    const last = all[all.length - 1];
    alternatives = [main, ...Array.from(last).map((a) => a.transcript)];
    el.heard.textContent = main ? `“${main}”` : '';
    if (last.isFinal) rec.stop();
  };
  rec.onerror = (e) => {
    error = e.error;
  };
  // iOS often ends without a final result, so the last interim transcript is judged here.
  rec.onend = () => {
    clearTimeout(stopTimer);
    setListening(false);
    if (answered) return;
    if (alternatives.some((a) => a.trim())) {
      judge(alternatives);
    } else if (error && error !== 'no-speech' && error !== 'aborted') {
      showTyping(errorMessage(error));
    } else {
      setStatus(errorMessage('no-speech'));
    }
  };

  try {
    rec.start();
    setListening(true);
    setStatus('Listening… say your answer');
    el.heard.textContent = '';
    stopTimer = setTimeout(() => rec?.stop(), 8000);
  } catch {
    setListening(false);
    showTyping('Could not start the microphone. Type your answer instead.');
  }
}

function judge(alternatives) {
  if (answered) return;
  answered = true;
  const q = QUESTIONS[index];
  const { correct, heard } = checkAnswer(alternatives, q.answers);
  if (correct) score++;
  results.push({ question: q.question, heard, correct, display: q.display });

  el.score.textContent = `Score ${score}`;
  el.heard.textContent = heard ? `You said: “${heard}”` : '';
  el.feedback.hidden = false;
  el.feedback.className = `feedback ${correct ? 'good' : 'bad'}`;
  el.feedback.textContent = correct ? 'Correct!' : `Not quite. The answer is ${q.display}.`;
  setStatus('');
  el.mic.disabled = true;
  el.btnRepeat.disabled = true;
  el.typeForm.hidden = true;
  el.btnType.hidden = true;
  el.btnNext.textContent = index === QUESTIONS.length - 1 ? 'See your score' : 'Next question';
  el.btnNext.hidden = false;
  speak(correct ? 'Correct!' : `Not quite. The answer is ${q.say}.`);
}

function showEnd() {
  const total = QUESTIONS.length;
  el.endTitle.textContent = score === total ? 'Perfect!' : score > 0 ? 'Well done' : 'Better luck next time';
  el.endScore.textContent = `${score} / ${total}`;
  el.endList.replaceChildren(
    ...results.map((r) => {
      const li = document.createElement('li');
      const mark = document.createElement('span');
      mark.className = `mark ${r.correct ? 'good' : 'bad'}`;
      mark.textContent = r.correct ? '✓' : '✗';
      const small = document.createElement('small');
      small.textContent = `You said “${r.heard || '…'}” · answer: ${r.display}`;
      li.append(mark, r.question, small);
      return li;
    })
  );
  show(el.end);
  speak(`You scored ${score} out of ${total}.`);
}

function startQuiz() {
  score = 0;
  results = [];
  showQuestion(0);
}

el.voiceSelect.addEventListener('change', () => {
  try {
    localStorage.setItem(VOICE_KEY, el.voiceSelect.value);
  } catch {}
  pickVoice();
  speak(PREVIEW_LINE);
});
el.btnPreview.addEventListener('click', () => speak(PREVIEW_LINE));
el.btnStart.addEventListener('click', startQuiz);
el.btnAgain.addEventListener('click', startQuiz);
el.btnRepeat.addEventListener('click', () => {
  if (listening) rec?.abort();
  speak(QUESTIONS[index].question);
});
el.mic.addEventListener('click', listen);
el.btnType.addEventListener('click', () => {
  if (listening) rec?.abort();
  showTyping();
});
el.typeForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const value = el.typeInput.value.trim();
  if (value) judge([value]);
});
el.btnNext.addEventListener('click', () => {
  if (index < QUESTIONS.length - 1) showQuestion(index + 1);
  else showEnd();
});

if (!Recognition) {
  el.supportNote.textContent = 'This browser has no speech recognition, so you will type your answers. Safari on iPhone and Chrome support voice.';
} else if (!window.isSecureContext) {
  el.supportNote.textContent = 'The microphone needs a secure (https) page.';
}
