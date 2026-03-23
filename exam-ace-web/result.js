// ═══════════════════════════════════════
//  result.js — Result page logic
// ═══════════════════════════════════════

const RESULT_EMOTIONS = {
  high: { emoji:'🎉', msg:"Outstanding work! You really know your stuff." },
  mid:  { emoji:'👍', msg:"Good effort! A bit more practice and you'll ace it." },
  pass: { emoji:'✅', msg:"You passed! Keep building on this foundation." },
  fail: { emoji:'💪', msg:"Don't give up — every attempt makes you stronger." },
};

window.onload = () => {
  requireAuth('student');
  const entry = JSON.parse(sessionStorage.getItem('epResultEntry') || 'null');
  if (!entry) { window.location.href = 'student.html'; return; }
  renderResult(entry);
};

function renderResult(entry) {
  document.getElementById('slip-name').textContent    = entry.student;
  document.getElementById('slip-quiz').textContent    = entry.quiz;
  document.getElementById('slip-date').textContent    = entry.date;
  document.getElementById('slip-correct').textContent = `${entry.correct} / ${entry.total}`;
  document.getElementById('slip-score').textContent   = `${entry.score}%`;

  const grade = entry.score>=80?'Distinction':entry.score>=70?'Credit':entry.score>=50?'Pass':'Fail';
  const gradeEl = document.getElementById('slip-grade');
  gradeEl.textContent  = grade;
  gradeEl.style.color  = entry.score>=70?'var(--emerald)':entry.score>=50?'var(--amber)':'var(--rose)';

  const emo = entry.score>=80?RESULT_EMOTIONS.high:entry.score>=70?RESULT_EMOTIONS.mid:entry.score>=50?RESULT_EMOTIONS.pass:RESULT_EMOTIONS.fail;
  document.getElementById('result-emoji').textContent = emo.emoji;
  document.getElementById('result-msg').textContent   = emo.msg;

  document.getElementById('review-btn').onclick = () => {
    sessionStorage.setItem('epReviewEntry', JSON.stringify(entry));
    window.location.href = 'review.html';
  };
}
