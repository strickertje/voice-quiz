import assert from 'node:assert/strict';
import { chooseVoice, sortVoices } from '../voices.js';

const v = (name, lang, voiceURI = `com.apple.voice.compact.${lang}.${name}`, localService = true) => ({ name, lang, voiceURI, localService });

const iphone = [
  v('Albert', 'en-US'), v('Bad News', 'en-US'), v('Bubbles', 'en-US'), v('Fred', 'en-US'),
  v('Eddy (English (US))', 'en-US', 'com.apple.eloquence.en-US.Eddy'), v('Daniel', 'en-GB'),
  v('Samantha', 'en-US'), v('Amélie', 'fr-CA'), v('Xander', 'nl-NL'),
];

let n = 0;
const check = (label, fn) => { fn(); n++; console.log(`ok   ${label}`); };

check('stock iPhone picks Samantha, never a joke voice', () => {
  assert.equal(chooseVoice(iphone).name, 'Samantha');
});
check('novelty and non-English voices are not offered', () => {
  const names = sortVoices(iphone).map((x) => x.name);
  for (const bad of ['Albert', 'Bad News', 'Bubbles', 'Amélie', 'Xander']) assert.ok(!names.includes(bad), bad);
  assert.equal(names.at(-1), 'Fred');
});
check('downloaded premium voice wins', () => {
  const list = [...iphone, v('Ava (Premium)', 'en-US', 'com.apple.voice.premium.en-US.Ava')];
  assert.equal(chooseVoice(list).name, 'Ava (Premium)');
});
check('enhanced beats compact', () => {
  const list = [v('Zoe', 'en-US', 'com.apple.voice.compact.en-US.Zoe'), v('Zoe (Enhanced)', 'en-US', 'com.apple.voice.enhanced.en-US.Zoe')];
  assert.equal(chooseVoice(list).name, 'Zoe (Enhanced)');
});
check('Edge natural voice and Chrome Google voice', () => {
  const edge = [v('Microsoft David - English (United States)', 'en-US'), v('Microsoft Aria Online (Natural) - English (United States)', 'en-US', 'aria', false)];
  assert.match(chooseVoice(edge).name, /Aria/);
  const chrome = [v('Fred', 'en-US'), v('Google US English', 'en-US', 'Google US English', false)];
  assert.equal(chooseVoice(chrome).name, 'Google US English');
});
check('saved choice is respected, unknown saved choice falls back', () => {
  assert.equal(chooseVoice(iphone, 'com.apple.voice.compact.en-GB.Daniel').name, 'Daniel');
  assert.equal(chooseVoice(iphone, 'gone').name, 'Samantha');
});
check('no voices at all', () => {
  assert.equal(chooseVoice([]), null);
});
console.log(`${n}/${n} passed`);
