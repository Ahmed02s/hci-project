# EduPulse — Innovative Assessment Platform

---

## Quick Start

1. Download the entire `edupulse/` folder
2. Open **`index.html`** in any modern browser (Chrome, Firefox, Edge)
3. No internet required after first load (fonts load from Google Fonts)
4. No installation, no server, no build step needed

---

## Default Login

| Role          | Email                    | Password   |
|---------------|--------------------------|------------|
| Administrator | admin@gmail.com           | admin123   |
| Lecturer      | *(create via Sign Up)*   | your choice |
| Student       | *(create via Sign Up)*   | your choice |

---

## File Structure

```
edupulse/
│
├── index.html              ← ENTRY POINT — Login / Sign Up
│
├── css/
│   └── style.css           ← Shared design system (all pages)
│
├── js/
│   ├── shared.js           ← Storage API, auth guard, toast,
│   │                          modal, dark mode, file helpers
│   ├── auth.js             ← Login, signup, password reset
│   ├── student.js          ← Dashboard, mood, achievements,
│   │                          leaderboard, feedback widget
│   ├── exam.js             ← Exam engine, countdown, anti-cheat,
│   │                          cognitive load, timer states
│   ├── result.js           ← Score display + emotional feedback
│   ├── review.js           ← Answer-by-answer review
│   ├── lecturer.js         ← Question bank, scheduling,
│   │                          access codes, results, CSV export
│   └── admin.js            ← User management, feedback analytics
│
└── pages/
    ├── student.html        ← Student dashboard
    ├── exam.html           ← Active exam screen
    ├── result.html         ← Result + print slip
    ├── review.html         ← Answer review
    ├── lecturer.html       ← Lecturer portal
    └── admin.html          ← Admin panel
```

---

## Navigation Flow

```
index.html (Login)
    │
    ├── [Student]  ──→  pages/student.html
    │                        │
    │                        ├──→ pages/exam.html
    │                        │         │
    │                        │         └──→ pages/result.html
    │                        │                   │
    │                        │                   └──→ pages/review.html
    │                        │
    │                        └──→ pages/review.html (from history)
    │
    ├── [Lecturer] ──→  pages/lecturer.html
    │                        │
    │                        └──→ pages/review.html (student results)
    │
    └── [Admin]    ──→  pages/admin.html
```

---

## HCI Features by Design Principle

| Feature | HCI Principle | Chapter |
|---|---|---|
| Mood check-in widget | Emotional Interaction | Ch. 6 |
| Cognitive load gauge | Cognitive Load Theory | Ch. 4 |
| Adaptive timer states | Arousal-Performance Theory | Ch. 4, 6 |
| Encouragement messages | Emotional Design (Norman) | Ch. 6 |
| Emotional result feedback | 3 Levels of Emotional Design | Ch. 6 |
| Leaderboard | Social Presence | Ch. 5 |
| Login streak counter | Persuasive Tech (Commitment) | Ch. 5 |
| Achievement badges | Self-Determination Theory | Ch. 5 |
| Pre-exam countdown tip | Persuasive Priming | Ch. 5 |
| Answer review screen | Formative Feedback | Ch. 7 |
| Usability feedback widget | Data Gathering (Questionnaires) | Ch. 8 |
| Anti-cheat tab detection | Behavioural Monitoring | Ch. 8 |
| Dark mode | Accessibility / Inclusive Design | Ch. 7 |
| Difficulty pip indicator | Cognitive Load Awareness | Ch. 4 |
| Pulse monitor metaphor | Interface Metaphors | Ch. 3 |

---

## Data Storage

All data is stored in the browser's `localStorage` under these keys:

| Key | Contents |
|---|---|
| `epUsers` | All registered user accounts |
| `epQuizzes` | All quizzes and questions |
| `epResults` | All student attempt results |
| `epFeedback` | Usability feedback submissions |
| `epSession` | Currently logged-in user |
| `epTheme` | Dark / light mode preference |

`sessionStorage` is used to pass data between pages during an active exam session:

| Key | Contents |
|---|---|
| `epActiveExam` | Quiz title + lecturer for current exam |
| `epResultEntry` | Completed result entry for result page |
| `epReviewEntry` | Result entry for review page |

---

