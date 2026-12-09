'use strict';

const letters = 'ABCD';
const ids = name => document.getElementById(name);
const storageKeys = ['iks-unit-one-answers-v1', 'iks-unit-two-answers-v1', 'iks-unit-three-answers-v1'];
const maxScore = questionBanks.reduce((total, bank) => total + bank.length, 0);
const unitLinks = [...document.querySelectorAll('.units a')];
const groupSize = 10;
const unitNotes = [{
  18: { text: 'The file marks “Ritual practice.” Darshana means a way of seeing, which is another choice here.', label: 'CBSE module', url: 'https://cbseacademic.nic.in/web_material/Circulars/2012/68_KTPI/Module_4.pdf#page=15' },
  66: { text: 'The file marks “Jainism.” The Tripitaka is a collection of Buddhist texts, so “Buddhism” appears to be the intended choice.', label: 'CBSE module', url: 'https://cbseacademic.nic.in/web_material/Circulars/2012/68_KTPI/Module_4.pdf#page=15' },
  73: { text: 'The file marks “Yamuna” and lists it twice. Either copy earns the point. “Ghaggar-Hakra” is the channel often linked with the Saraswati and may be the intended choice.', label: 'Indian National Science Academy review', url: 'https://insa.nic.in/writereaddata/UpLoadedFiles/PINSA/PINSA_2019_Art54.pdf' },
  100: { text: 'The file marks “Cultural discontinuity.” Given the earlier questions on duty, study and the stages of life, “Ethical integration and knowledge preservation” appears to fit better.' }
}, {
  55: { text: 'The answer key uses a shortened expansion of AYUSH. The official expansion includes Yoga and Naturopathy together.', label: 'Ministry of Ayush', url: 'https://namaste.ayush.gov.in/ayushknowledge' }
}, {
  44: { text: 'The answer key gives “Humped bull.” The most frequent motif is usually identified as the “unicorn,” which is missing from these options.', label: 'Indira Gandhi National Centre for the Arts', url: 'https://ignca.gov.in/Asi_data/85282.pdf#page=249' }
}];

const soundPreference = 'iks-sound-enabled';
const streakKey = 'iks-current-streak';
function readSetting(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function writeSetting(key, value) {
  try { localStorage.setItem(key, String(value)); } catch { /* Keep session state in memory. */ }
}
let soundEnabled = readSetting(soundPreference, 'true') !== 'false';
let streak = Number(readSetting(streakKey, 0)) || 0;
let playingClip;

function updateSoundToggle() {
  const toggle = ids('sound-toggle');
  toggle.textContent = soundEnabled ? 'Sound on' : 'Sound off';
  toggle.setAttribute('aria-pressed', String(soundEnabled));
  if (!soundEnabled && playingClip) playingClip.pause();
}
ids('restart-quiz').onclick = () => {
  for (let i = 0; i < attempts.length; i++) {
    attempts[i] = newAttempt(questionBanks[i]);
    try { localStorage.setItem(storageKeys[i], JSON.stringify(attempts[i])); } catch { /* Restart still works in memory. */ }
  }
  streak = 0;
  writeSetting(streakKey, streak);
  if (playingClip) playingClip.pause();
  attempt = attempts[unit];
  openUnit();
  ids('question').focus({ preventScroll: true });
};
ids('sound-toggle').onclick = () => {
  soundEnabled = !soundEnabled;
  writeSetting(soundPreference, soundEnabled);
  updateSoundToggle();
};
updateSoundToggle();

function playAnswerSound(correct) {
  streak = correct ? (Number(readSetting(streakKey, streak)) || 0) + 1 : 0;
  writeSetting(streakKey, streak);
  if (!soundEnabled || (correct && streak % 5 !== 0)) return;
  if (playingClip) playingClip.pause();
  playingClip = ids(correct ? 'streak-sound' : 'wrong-sound');
  playingClip.currentTime = 0;
  playingClip.play().catch(() => { /* The quiz remains usable if the device blocks audio. */ });
}

function unitFromURL() {
  const match = /^#unit-([1-3])$/.exec(location.hash);
  return match ? Number(match[1]) - 1 : 0;
}

function shuffledOptions(question) {
  const indices = [0, 1, 2, 3];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  if (indices.every((value, i) => question.options[value] === question.options[i])) {
    const different = indices.findIndex(value => question.options[value] !== question.options[indices[0]]);
    if (different !== -1) [indices[0], indices[different]] = [indices[different], indices[0]];
  }
  return indices;
}

function newAttempt(questions) {
  return { orders: questions.map(shuffledOptions), answers: questions.map(() => null), current: 0, finished: false };
}

function loadAttempt(questions, unit) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKeys[unit]));
    if (saved && Number.isInteger(saved.current) && saved.current >= 0 && saved.current < questions.length &&
      Array.isArray(saved.orders) && saved.orders.length === questions.length &&
      saved.orders.every(order => Array.isArray(order) && order.length === 4 && [...order].sort().join('') === '0123') &&
      Array.isArray(saved.answers) && saved.answers.length === questions.length &&
      saved.answers.every(answer => answer === null || [0, 1, 2, 3].includes(answer)) &&
      typeof saved.finished === 'boolean' && (!saved.finished || saved.answers.every(answer => answer !== null))) return saved;
  } catch { /* The quiz also runs without browser storage. */ }
  return newAttempt(questions);
}

const attempts = questionBanks.map(loadAttempt);
let unit = unitFromURL();
let questions = questionBanks[unit];
let attempt = attempts[unit];
let group = Math.floor(attempt.current / groupSize);
function save() {
  try { localStorage.setItem(storageKeys[unit], JSON.stringify(attempt)); } catch { /* Keep the current attempt in memory. */ }
}
function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}
function isCorrect(index, choice, bank = questions) {
  return choice !== null && bank[index].options[choice] === bank[index].options[bank[index].key];
}
function totals(forUnit = unit) {
  const answers = attempts[forUnit].answers;
  const answered = answers.filter(answer => answer !== null).length;
  const correct = answers.filter((choice, index) => isCorrect(index, choice, questionBanks[forUnit])).length;
  return { answered, correct };
}
function renderProgress() {
  const { answered, correct } = totals();
  const allCorrect = attempts.reduce((sum, _, i) => sum + totals(i).correct, 0);
  ids('progress-title').textContent = 'Unit ' + (unit + 1) + ' score';
  ids('possible').textContent = '/ ' + questions.length + ' points';
  ids('overall-score').textContent = allCorrect + ' / ' + maxScore;
  ids('completion').textContent = answered + ' of ' + questions.length + ' answered';
  ids('correct-count').textContent = correct;
  ids('meter').max = questions.length;
  ids('correct').textContent = correct;
  ids('wrong').textContent = answered - correct;
  ids('meter').value = answered;
  ids('show-results').hidden = answered < questions.length || attempt.finished;
}

function renderGrid() {
  ids('range').value = String(group);
  const grid = ids('grid');
  grid.replaceChildren();
  for (let i = group * groupSize; i < Math.min((group + 1) * groupSize, questions.length); i++) {
    const choice = attempt.answers[i];
    const button = element('button', i + 1, 'jump');
    const status = choice === null ? 'unanswered' : isCorrect(i, choice) ? 'correct' : 'wrong';
    button.setAttribute('aria-label', 'Question ' + (i + 1) + ', ' + status);
    if (choice !== null) button.classList.add(isCorrect(i, choice) ? 'solved' : 'error');
    if (i === attempt.current && !attempt.finished) {
      button.classList.add('current');
      button.setAttribute('aria-current', 'step');
    }
    button.onclick = () => goTo(i);
    grid.append(button);
  }
}
function renderFeedback() {
  const index = attempt.current;
  const { options, key } = questions[index];
  const choice = attempt.answers[index];
  const panel = ids('feedback');
  panel.replaceChildren();
  panel.className = '';
  if (choice === null) return;
  const right = isCorrect(index, choice);
  const note = unitNotes[unit][index + 1];
  const correctLabel = letters[attempt.orders[index].indexOf(right ? choice : key)];
  const shownAnswer = correctLabel + '. ' + options[key];
  panel.classList.toggle('incorrect', !right);
  panel.append(element('strong', right ? (note ? 'Correct according to your file.' : 'Correct!') : (note ? 'Wrong according to your file.' : 'Wrong answer.')));
  panel.append(element('p', (note ? 'File answer — ' : 'Correct answer — ') + shownAnswer));
  if (note) {
    const explanation = element('p', '', 'note');
    explanation.append(element('strong', '⚑ Check key. '), document.createTextNode(note.text));
    if (note.url) {
      const source = element('a', note.label);
      source.href = note.url;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      explanation.append(' ', source);
    }
    panel.append(explanation);
  }
}
function renderOptions() {
  const index = attempt.current;
  const selected = attempt.answers[index];
  const container = ids('options');
  container.replaceChildren();
  attempt.orders[index].forEach((optionIndex, slot) => {
    const button = element('button', '', 'choice');
    button.append(element('span', letters[slot], 'letter'), element('span', questions[index].options[optionIndex]));
    button.setAttribute('aria-pressed', String(selected === optionIndex));
    if (selected !== null) {
      button.setAttribute('aria-disabled', 'true');
      const right = isCorrect(index, optionIndex);
      if (right || selected === optionIndex) {
        button.classList.add(right ? 'right' : 'missed');
        const mark = element('span', right ? '✓' : '×', 'mark');
        mark.setAttribute('aria-hidden', 'true');
        button.append(mark);
        button.setAttribute('aria-label', letters[slot] + '. ' + questions[index].options[optionIndex] +
          (selected === optionIndex ? ', your choice' : '') + (right ? ', file answer' : ', wrong'));
      }
    }
    button.onclick = () => {
      if (attempt.answers[index] !== null) return;
      attempt.answers[index] = optionIndex;
      playAnswerSound(isCorrect(index, optionIndex));
      save();
      render();
      container.children[slot].focus({ preventScroll: true });
    };
    container.append(button);
  });
}
function render() {
  renderProgress();
  renderGrid();
  ids('exercise').hidden = attempt.finished;
  ids('results').hidden = !attempt.finished;
  if (attempt.finished) {
    const correct = totals().correct;
    ids('result-title').textContent = 'Unit ' + (unit + 1) + ' complete';
    ids('score').textContent = 'You scored ' + correct + ' out of ' + questions.length + ' (' + Math.round(100 * correct / questions.length) + '%).';
    return;
  }
  const index = attempt.current;
  const position = ids('position');
  position.textContent = 'Unit ' + (unit + 1) + ' · Question ' + (index + 1) + ' of ' + questions.length;
  if (unitNotes[unit][index + 1]) position.append(element('span', '⚑ Check key', 'flag'));
  ids('question').textContent = questions[index].question;
  renderOptions();
  renderFeedback();
  ids('back').disabled = index === 0;
  ids('next').textContent = index < questions.length - 1 ? 'Next question' :
    attempt.answers.includes(null) ? 'Next unanswered' : 'View results';
  ids('next').disabled = index === questions.length - 1 && attempt.answers.indexOf(null) === index;
}
function goTo(index) {
  attempt.current = index;
  attempt.finished = false;
  group = Math.floor(index / groupSize);
  save();
  render();
  ids('question').focus({ preventScroll: true });
  if (ids('exercise').getBoundingClientRect().top < 0) ids('exercise').scrollIntoView({block:'start'});
}

function openUnit() {
  unit = unitFromURL();
  questions = questionBanks[unit];
  attempt = attempts[unit];
  group = Math.floor(attempt.current / groupSize);
  unitLinks.forEach((link, i) => {
    if (i === unit) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.title = 'Unit ' + (unit + 1) + ' · IKS Practice';
  ids('range').replaceChildren();
  for (let start = 0; start < questions.length; start += groupSize) {
    const option = element('option', (start + 1) + '–' + Math.min(questions.length, start + groupSize));
    option.value = String(start / groupSize);
    ids('range').append(option);
  }
  render();
}
window.addEventListener('hashchange', openUnit);
window.addEventListener('storage', event => {
  if (event.key === soundPreference) {
    soundEnabled = event.newValue !== 'false';
    updateSoundToggle();
    return;
  }
  const changed = storageKeys.indexOf(event.key);
  if (changed === -1) return;
  attempts[changed] = loadAttempt(questionBanks[changed], changed);
  if (changed === unit) openUnit();
  else renderProgress();
});
ids('range').onchange = event => { group = Number(event.target.value); renderGrid(); };
ids('back').onclick = () => goTo(attempt.current - 1);
ids('next').onclick = () => {
  if (attempt.current < questions.length - 1) return goTo(attempt.current + 1);
  const firstUnanswered = attempt.answers.indexOf(null);
  if (firstUnanswered !== -1) return goTo(firstUnanswered);
  showResults();
};
function showResults() {
  attempt.finished = true;
  save();
  render();
  ids('result-title').focus();
}
ids('show-results').onclick = showResults;
ids('review').onclick = () => goTo(0);
ids('restart').onclick = () => {
  streak = 0;
  writeSetting(streakKey, streak);
  attempt = newAttempt(questions);
  attempts[unit] = attempt;
  goTo(0);
};
openUnit();
