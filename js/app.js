// 메인 SPA 컨트롤러
import { SUBJECTS, findStage } from './modes.js';
import { createPiano } from './piano.js';
import { noteName } from './theory.js';
import { unlock } from './audio.js';

const root = document.getElementById('app');

// ── 저장 상태 ───────────────────────────────────────────
const SKEY = 'earTrain.v1';
const load = () => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch { return {}; } };
const store = load();
const settings = store.settings || { style: 'letter' };
const stats = store.stats || {};
const save = () => localStorage.setItem(SKEY, JSON.stringify({ settings, stats }));

let session = null;

// ── 홈 화면 ─────────────────────────────────────────────
function renderHome() {
  session = null;
  const subjects = SUBJECTS.map((sub, i) => {
    const stages = sub.stages.map(st => {
      const best = stats[st.id]?.best || 0;
      return `<button class="stage-btn" data-stage="${st.id}">
        <span class="stage-name">${st.name}</span>
        <span class="stage-desc">${st.desc}</span>
        <span class="stage-best">${best ? '최고 연속 ' + best : '&nbsp;'}</span>
      </button>`;
    }).join('');
    return `<section class="subject">
      <div class="subj-head">
        <span class="subj-icon">${sub.icon}</span>
        <div>
          <h2 class="subj-title">${i + 1}. ${sub.title}</h2>
          <p class="subj-sub">${sub.subtitle}</p>
        </div>
      </div>
      <div class="stages">${stages}</div>
    </section>`;
  }).join('');

  root.innerHTML = `
    <header class="home-head">
      <h1>청음 연습</h1>
      <button class="toggle" id="styleToggle">${settings.style === 'solfege' ? '도레미' : 'ABC'}</button>
    </header>
    ${subjects}
    <footer class="foot">과목 ${SUBJECTS.length}개 · 위에서부터 순서대로. 듣고 → 맞히고 → 바로 다음.</footer>`;

  root.querySelectorAll('.stage-btn').forEach(b =>
    b.addEventListener('click', () => startStage(b.dataset.stage)));
  document.getElementById('styleToggle').addEventListener('click', () => {
    settings.style = settings.style === 'solfege' ? 'letter' : 'solfege';
    save(); renderHome();
  });
}

// ── 퀴즈 시작 ───────────────────────────────────────────
function startStage(id) {
  unlock(); // 사용자 제스처에서 오디오 활성화
  const { subject, stage } = findStage(id);
  session = { subject, stage, streak: 0, correct: 0, total: 0 };
  renderQuizShell();
  loadQuestion();
}

const HINTS = {
  choices: '들은 소리를 고르세요',
  sequence: '들은 순서대로 건반을 누르세요',
  rhythm: '틱 4번 뒤에 나오는 한 마디에서, 소리 난 칸을 누르세요',
};

function renderQuizShell() {
  const { subject, stage } = session;
  // 단계가 여럿인 과목은 퀴즈 화면에서 바로 단계를 바꿀 수 있다
  const tabs = subject.stages.length > 1
    ? `<nav class="stage-tabs">${subject.stages.map(st =>
        `<button class="stage-tab${st.id === stage.id ? ' active' : ''}" data-stage="${st.id}">${st.name}</button>`
      ).join('')}</nav>`
    : '';
  root.innerHTML = `
    <header class="topbar">
      <button class="back" id="back">←</button>
      <div class="mode-name">${subject.icon} ${subject.title}</div>
      <div class="scorebox" id="scorebox"></div>
    </header>
    ${tabs}
    <main class="stage">
      <div class="prompt">
        <button class="play-btn" id="play">▶</button>
        <button class="ghost" id="replay">다시 듣기</button>
        <div class="hint" id="hint"></div>
      </div>
      <div class="answer" id="answer"></div>
      <div class="feedback" id="feedback" hidden>
        <div class="verdict" id="verdict"></div>
        <div class="reveal" id="reveal"></div>
        <div class="fb-actions">
          <button class="ghost" id="hearAnswer">정답 듣기</button>
          <button class="next-btn" id="next">다음 →</button>
        </div>
      </div>
    </main>`;
  document.getElementById('back').addEventListener('click', renderHome);
  root.querySelectorAll('.stage-tab').forEach(b =>
    b.addEventListener('click', () => { if (b.dataset.stage !== stage.id) startStage(b.dataset.stage); }));
  document.getElementById('play').addEventListener('click', () => session.q?.play());
  document.getElementById('replay').addEventListener('click', () => session.q?.play());
  document.getElementById('next').addEventListener('click', loadQuestion);
  document.getElementById('hearAnswer').addEventListener('click', () => session.q?.playAnswer());
  updateScore();
}

function updateScore() {
  const s = session;
  document.getElementById('scorebox').innerHTML =
    `연속 <b>${s.streak}</b> · ${s.correct}/${s.total}`;
}

// ── 문제 로드 ───────────────────────────────────────────
function loadQuestion() {
  const q = session.stage.next();
  session.q = q;
  session.revealed = false;
  session.selected = [];
  session.piano = null;

  document.getElementById('feedback').hidden = true;
  document.getElementById('hint').textContent = HINTS[q.answerType];
  const area = document.getElementById('answer');
  area.innerHTML = '';

  if (q.answerType === 'choices') buildChoices(area, q);
  else if (q.answerType === 'rhythm') buildRhythm(area, q);
  else buildPiano(area, q);

  setTimeout(() => q.play(), 250);
}

// ── 객관식 ──────────────────────────────────────────────
function buildChoices(area, q) {
  const grid = document.createElement('div');
  grid.className = 'choices';
  q.choices.forEach(c => {
    const b = document.createElement('button');
    b.className = 'choice';
    b.textContent = c.label;
    b.addEventListener('click', () => {
      if (session.revealed) return;
      const ok = String(c.id) === String(q.correctId);
      grid.querySelectorAll('.choice').forEach(x => {
        x.disabled = true;
        if (String(x.textContent) === String(q.choices.find(o => String(o.id) === String(q.correctId)).label))
          x.classList.add('correct');
      });
      if (!ok) b.classList.add('wrong');
      reveal(ok, q.reveal);
    });
    grid.appendChild(b);
  });
  area.appendChild(grid);
}

// ── 건반 기반 ───────────────────────────────────────────
function buildPiano(area, q) {
  const onKey = m => handleKey(m, q);
  const piano = createPiano({ lo: q.range[0], hi: q.range[1], onKey, labelStyle: settings.style });
  session.piano = piano;
  area.appendChild(piano.el);

  const bar = document.createElement('div');
  bar.className = 'piano-bar';
  bar.innerHTML = `<div class="sel" id="sel"></div>
    <div class="pb-btns">
      <button class="ghost" id="clearSel">지우기</button>
      <button class="submit" id="submit" disabled>확인</button>
    </div>`;
  area.appendChild(bar);
  document.getElementById('clearSel').addEventListener('click', () => {
    session.selected = []; piano.setSelected([]); refreshSel(q);
  });
  document.getElementById('submit').addEventListener('click', () => submitPiano(q));
  refreshSel(q);
}

function handleKey(m, q) {
  if (session.revealed) return;
  session.selected.push(m);
  session.piano.setSelected(session.selected);
  refreshSel(q);
}

function refreshSel(q) {
  const names = session.selected.map(x => noteName(x, settings.style, false));
  document.getElementById('sel').textContent =
    `입력 (${q.correctSeq.length}음): ${names.join(' → ') || '—'}`;
  document.getElementById('submit').disabled = session.selected.length !== q.correctSeq.length;
}

function submitPiano(q) {
  const ok = session.selected.length === q.correctSeq.length &&
    session.selected.every((v, i) => v === q.correctSeq[i]);
  session.piano.setEnabled(false);
  session.piano.clear('selected');
  session.piano.highlight(q.correctSeq, 'correct');
  reveal(ok, q.correctSeq.map(x => noteName(x, settings.style, false)).join(' → '));
}

// ── 리듬 칸 ─────────────────────────────────────────────
// 박마다 묶인 칸을 눌러 소리 난 자리를 표시한다 (칸 글자 = 세는 말)
function buildRhythm(area, q) {
  const grid = document.createElement('div');
  grid.className = 'rhythm';
  const cells = [];
  for (let b = 0; b < q.pattern.length / q.perBeat; b++) {
    const beat = document.createElement('div');
    beat.className = 'beat';
    for (let i = 0; i < q.perBeat; i++) {
      const c = document.createElement('button');
      c.className = 'cell' + (i === 0 ? ' down' : '');
      c.textContent = i === 0 ? b + 1 : q.labels[i];
      c.addEventListener('click', () => {
        if (session.revealed) return;
        c.classList.toggle('on');
        refresh();
      });
      beat.appendChild(c);
      cells.push(c);
    }
    grid.appendChild(beat);
  }
  area.appendChild(grid);

  const bar = document.createElement('div');
  bar.className = 'piano-bar';
  bar.innerHTML = `<div class="sel" id="sel"></div>
    <div class="pb-btns">
      <button class="ghost" id="clearSel">지우기</button>
      <button class="submit" id="submit" disabled>확인</button>
    </div>`;
  area.appendChild(bar);

  const picked = () => cells.map(c => c.classList.contains('on'));
  function refresh() {
    const n = picked().filter(Boolean).length;
    document.getElementById('sel').textContent = `선택 ${n}칸`;
    document.getElementById('submit').disabled = n === 0;
  }
  document.getElementById('clearSel').addEventListener('click', () => {
    if (session.revealed) return;
    cells.forEach(c => c.classList.remove('on')); refresh();
  });
  document.getElementById('submit').addEventListener('click', () => {
    if (session.revealed) return;
    const mine = picked();
    const ok = mine.every((on, i) => on === Boolean(q.pattern[i]));
    cells.forEach((c, i) => {
      c.disabled = true;
      if (q.pattern[i]) c.classList.add('correct');      // 실제로 소리 난 칸
      else if (mine[i]) c.classList.add('wrong');        // 잘못 누른 칸
    });
    document.getElementById('submit').disabled = true;
    reveal(ok, q.reveal);
  });
  refresh();
}

// ── 채점 & 피드백 ──────────────────────────────────────
function reveal(ok, text) {
  session.revealed = true;
  const s = session;
  s.total++;
  if (ok) { s.correct++; s.streak++; } else { s.streak = 0; }
  const st = stats[s.stage.id] || { best: 0, plays: 0 };
  st.best = Math.max(st.best, s.streak);
  st.plays++;
  stats[s.stage.id] = st;
  save();
  updateScore();

  document.getElementById('verdict').textContent = ok ? '정답!' : '오답';
  document.getElementById('verdict').className = 'verdict ' + (ok ? 'ok' : 'no');
  document.getElementById('reveal').textContent = '정답: ' + text;
  document.getElementById('feedback').hidden = false;
  document.getElementById('next').focus();
}

// ── 단축키 ──────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (!session || !session.q) return;
  if (e.code === 'Space') { e.preventDefault(); session.q.play(); }
  else if (e.code === 'Enter' && session.revealed) { e.preventDefault(); loadQuestion(); }
});

renderHome();
