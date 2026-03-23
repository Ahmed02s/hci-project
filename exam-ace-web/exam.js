// ═══════════════════════════════════════════════
//  exam.js — Exam engine
// ═══════════════════════════════════════════════

const ENCOURAGEMENTS = [
  "You're doing great, keep going! 💪",
  "Stay focused — one question at a time 🎯",
  "Trust your preparation. You've got this! ✨",
  "Take a breath. Read carefully. 🌿",
  "Every question is a chance to shine! ⭐",
  "Halfway there — you're on a roll! 🚀",
  "Almost done — finish strong! 🏁",
];
const PRE_EXAM_TIPS = [
  'Tip: Read each question fully before answering.',
  'Tip: Flag questions you\'re unsure about and revisit them.',
  'Tip: Your first instinct is usually right.',
  'Tip: Eliminate obviously wrong answers first.',
  'Tip: Manage your time — don\'t dwell too long on one question.',
];

let currentUser = null;
let activeQuiz = null, shuffledQs = [], currentIdx = 0;
let timerInt = null, timeLeft = 0, examStartTime = null;
let userSelections = {}, flags = {};
let tabSwitches = 0;
const MAX_TABS = 3;

window.onload = () => {
  currentUser = requireAuth('student');
  if (!currentUser) return;

  const examInfo = JSON.parse(sessionStorage.getItem('epActiveExam') || 'null');
  if (!examInfo) { window.location.href = 'student.html'; return; }

  const q = getQuizzes().find(x => x.title === examInfo.title && x.lecturer === examInfo.lecturer);
  if (!q || !q.questions.length) { toast('Quiz not found or has no questions.', 'error'); setTimeout(()=>window.location.href='student.html',2000); return; }
  activeQuiz = q;

  showCountdown();
};

// ── Countdown ──
function showCountdown() {
  const tip = PRE_EXAM_TIPS[Math.floor(Math.random() * PRE_EXAM_TIPS.length)];
  const ov  = document.createElement('div');
  ov.className = 'countdown-overlay'; ov.id = 'cdn-ov';
  ov.innerHTML = `<div class="countdown-quiz">${activeQuiz.title}</div>
    <div class="countdown-label">Starting in</div>
    <div class="countdown-num" id="cdn">3</div>
    <div class="countdown-tip">${tip}</div>`;
  document.body.appendChild(ov);
  let n = 3;
  const iv = setInterval(() => {
    n--;
    const el = document.getElementById('cdn');
    if (el) { el.style.animation='none'; el.offsetHeight; el.style.animation=''; el.textContent = n > 0 ? n : 'GO!'; }
    if (n <= 0) { clearInterval(iv); setTimeout(() => { ov.remove(); startExam(); }, 700); }
  }, 1000);
}

// ── Start ──
function startExam() {
  shuffledQs = activeQuiz.shuffle
    ? shuffle(activeQuiz.questions).map(q => activeQuiz.shuffleOptions ? shuffleOptions(q) : q)
    : activeQuiz.questions.map(q => activeQuiz.shuffleOptions ? shuffleOptions(q) : q);

  currentIdx = 0; userSelections = {}; flags = {}; tabSwitches = 0;
  examStartTime = Date.now();
  document.getElementById('exam-quiz-name').textContent = activeQuiz.title;
  timeLeft = shuffledQs.length * parseInt(activeQuiz.pace);

  clearInterval(timerInt);
  timerInt = setInterval(() => {
    timeLeft--;
    const m = Math.floor(timeLeft/60), s = timeLeft%60;
    const el = document.getElementById('timer');
    el.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    el.className = timeLeft<=0?'':timeLeft<=60?'timer-stress':timeLeft<=120?'timer-warn':'timer-focus';
    updateCogLoad();
    if (timeLeft <= 0) { clearInterval(timerInt); finishExam(); }
  }, 1000);

  document.addEventListener('visibilitychange', handleVisibility);
  showQuestion();
}

function shuffleOptions(q) {
  const ls = ['A','B','C','D'];
  const cTxt = q.options[ls.indexOf(q.a)];
  const nOpts = shuffle(q.options);
  return { ...q, options:nOpts, a:ls[nOpts.indexOf(cTxt)] };
}

// ── Anti-cheat ──
function handleVisibility() {
  if (!document.hidden || !activeQuiz) return;
  tabSwitches++;
  const b = document.getElementById('cheat-banner');
  const rem = MAX_TABS - tabSwitches;
  if (tabSwitches >= MAX_TABS) {
    b.innerHTML = '⚠ Tab switching limit reached! Auto-submitting…'; b.classList.add('show');
    toast('Auto-submitting due to repeated tab switching.', 'error', 5000);
    setTimeout(() => finishExam(), 2000);
  } else {
    b.innerHTML = `⚠ Tab switch #${tabSwitches} detected. ${rem} warning${rem!==1?'s':''} left.`;
    b.classList.add('show');
    toast(`Warning: tab switch ${tabSwitches}/${MAX_TABS}.`, 'warn');
  }
}

// ── Encouragement ──
function updateEncouragement() {
  const el = document.getElementById('exam-encouragement'); if (!el) return;
  const pct = Object.keys(userSelections).length / Math.max(shuffledQs.length, 1);
  el.textContent = ENCOURAGEMENTS[Math.floor(pct * (ENCOURAGEMENTS.length - 1))];
}

// ── Cognitive load ──
function updateCogLoad() {
  const el = document.getElementById('cog-fill'); if (!el) return;
  const total    = shuffledQs.length;
  const timePct  = 1 - (timeLeft / (total * parseInt(activeQuiz.pace)));
  const answerPct= Object.keys(userSelections).length / total;
  const load     = Math.round(((timePct * 0.6) + (1 - answerPct) * 0.4) * 100);
  el.style.width    = `${Math.min(load,100)}%`;
  el.style.background = load<40?'var(--emerald)':load<70?'var(--amber)':'var(--rose)';
  const note = document.getElementById('cog-note');
  if (note) note.textContent = load<40?"Low — you're in control":load<70?'Moderate — stay focused':'High — breathe & pace yourself';
}

// ── Question rendering ──
function showQuestion() {
  const q = shuffledQs[currentIdx];
  const total = shuffledQs.length;
  document.getElementById('q-num').textContent = `Question ${currentIdx+1} of ${total}`;
  document.getElementById('question-text').textContent = q.q;
  const media = document.getElementById('media-area'); media.innerHTML = '';
  if (q.image) media.innerHTML += `<img src="${q.image}" alt="">`;
  if (q.pdf)   media.innerHTML += `<a href="${q.pdf}" target="_blank" class="btn secondary" style="font-size:.8rem;margin-bottom:10px">📄 Reference PDF</a>`;
  const form = document.getElementById('options-form'); form.innerHTML = '';
  q.options.forEach((opt, i) => {
    const l = String.fromCharCode(65+i);
    const checked = userSelections[currentIdx] === l;
    form.innerHTML += `<label class="opt-label ${checked?'selected':''}" onclick="selectOpt(this,'${l}')">
      <input type="radio" name="ans" value="${l}" ${checked?'checked':''}><span class="opt-letter">${l}</span><span class="opt-text">${opt}</span>
    </label>`;
  });
  document.getElementById('pb-fill').style.width  = `${(currentIdx/total)*100}%`;
  document.getElementById('pb-label').textContent = `${currentIdx+1} / ${total}`;
  updateEncouragement(); renderGrid();
}

function selectOpt(label, val) {
  document.querySelectorAll('.opt-label').forEach(l => l.classList.remove('selected'));
  label.classList.add('selected');
  userSelections[currentIdx] = val;
  renderGrid(); updateEncouragement();
}
function nextQuestion() {
  const sel = document.querySelector('input[name="ans"]:checked');
  if (sel) userSelections[currentIdx] = sel.value;
  if (currentIdx < shuffledQs.length - 1) { currentIdx++; showQuestion(); return; }
  const un = shuffledQs.length - Object.keys(userSelections).length;
  showModal({
    title: '📋 Submit Assessment',
    desc:  un>0 ? `⚠ You have ${un} unanswered question${un>1?'s':''}. Submit anyway?` : 'All questions answered. Ready to submit?',
    confirmText: 'Submit Now', confirmClass: un>0?'danger':'success',
    onConfirm: () => { removeModal(); finishExam(); }
  });
}
function prevQuestion() { if (currentIdx > 0) { currentIdx--; showQuestion(); } }
function toggleFlag() {
  flags[currentIdx] = !flags[currentIdx]; renderGrid();
  toast(flags[currentIdx]?'Question flagged.':'Flag removed.', flags[currentIdx]?'warn':'info', 1600);
}
function renderGrid() {
  const g = document.getElementById('question-grid'); g.innerHTML = '';
  shuffledQs.forEach((_,i) => {
    const b = document.createElement('div');
    b.className = ['grid-box',i===currentIdx?'current':'',userSelections[i]?'answered':'',flags[i]?'flagged':''].join(' ').trim();
    b.textContent = i+1;
    b.onclick = () => { const s=document.querySelector('input[name="ans"]:checked'); if(s)userSelections[currentIdx]=s.value; currentIdx=i; showQuestion(); };
    g.appendChild(b);
  });
}

// ── Finish ──
function finishExam() {
  clearInterval(timerInt);
  document.removeEventListener('visibilitychange', handleVisibility);
  const timeTaken = Math.round((Date.now() - examStartTime) / 1000);
  let correct = 0;
  const reviewData = shuffledQs.map((q,i) => {
    const ok = userSelections[i] === q.a; if (ok) correct++;
    return { q:q.q, options:q.options, correct:q.a, selected:userSelections[i]||null, explanation:q.explanation||null, isCorrect:ok };
  });
  const score = Math.round((correct / shuffledQs.length) * 100);
  const entry = {
    student: currentUser.name, quiz: activeQuiz.title, lecturer: activeQuiz.lecturer,
    score, correct, total: shuffledQs.length, timeTaken,
    date: new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}),
    reviewData
  };
  const all = getResults(); all.push(entry); saveResults(all);
  sessionStorage.removeItem('epActiveExam');
  sessionStorage.setItem('epResultEntry', JSON.stringify(entry));
  window.location.href = 'result.html';
}
