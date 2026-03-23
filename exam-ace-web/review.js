// ═══════════════════════════════════════
//  review.js — Answer review page
// ═══════════════════════════════════════

window.onload = () => {
  requireAuth('student');
  const entry = JSON.parse(sessionStorage.getItem('epReviewEntry') || 'null');
  if (!entry) { window.location.href = 'student.html'; return; }
  renderReview(entry);
};

function renderReview(entry) {
  document.getElementById('rv-name').textContent  = entry.student;
  document.getElementById('rv-quiz').textContent  = entry.quiz;
  document.getElementById('rv-score').textContent = `${entry.score}%`;
  document.getElementById('rv-score').className   = `score-badge ${entry.score>=70?'pass':entry.score>=50?'mid':'fail'}`;

  const c = document.getElementById('review-items'); c.innerHTML = '';
  entry.reviewData.forEach((rd, i) => {
    let optsHtml = '';
    rd.options.forEach((opt, oi) => {
      const l  = String.fromCharCode(65+oi);
      let cls  = 'opt-label';
      if (l === rd.correct) cls += ' review-show-ans';
      else if (l === rd.selected && !rd.isCorrect) cls += ' review-wrong';
      optsHtml += `<div class="${cls}"><span class="opt-letter">${l}</span><span class="opt-text">${opt}</span></div>`;
    });
    c.innerHTML += `<div class="review-item ${rd.isCorrect?'correct':'wrong'}">
      <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:10px">
        <span style="font-size:1.1rem;flex-shrink:0">${rd.isCorrect?'✅':'❌'}</span>
        <span style="font-size:.65rem;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:.5px;flex-shrink:0;padding-top:3px">Q${i+1}</span>
        <span style="font-size:.9rem;font-weight:600;flex:1;line-height:1.55">${rd.q}</span>
      </div>
      ${optsHtml}
      ${!rd.isCorrect&&rd.selected?`<p style="font-size:.75rem;color:var(--text-3);margin-top:8px">Your answer: <strong style="color:var(--rose)">${rd.selected}</strong> · Correct: <strong style="color:var(--emerald)">${rd.correct}</strong></p>`:''}
      ${rd.explanation?`<div class="review-explanation">💡 ${rd.explanation}</div>`:''}
    </div>`;
  });
}
