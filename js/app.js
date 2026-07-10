// 메인 SPA 컨트롤러
import { TIERS, MODES, getMode } from './modes.js';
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
  const tiers = TIERS.map(t => {
    const cards = MODES.filter(m => m.tier === t.id).map(m => {
      const best = stats[m.id]?.best || 0;
      return `<button class="card" data-mode="${m.id}">
        <span class="card-icon">${m.icon}</span>
        <span class="card-title">${m.title}</span>
        <span class="card-sub">${m.subtitle}</span>
        <span class="card-best">${best ? '최고 연속 ' + best : '&nbsp;'}</span>
      </button>`;
    }).join('');
    return `<section class="tier"><h2 class="tier-name">${t.name}</h2><div class="grid">${cards}</div></section>`;
  }).join('');

  root.innerHTML = `
    <header class="home-head">
      <h1>청음 연습</h1>
      <button class="toggle" id="styleToggle">${settings.style === 'solfege' ? '도레미' : 'ABC'}</button>
    </header>
    ${tiers}
    <footer class="foot">듣고 → 맞히고 → 바로 다음. 매일 조금씩.</footer>`;

  root.querySelectorAll('.card').forEach(b =>
    b.addEventListener('click', () => startMode(b.dataset.mode)));
  document.getElementById('styleToggle').addEventListener('click', () => {
    settings.style = settings.style === 'solfege' ? 'letter' : 'solfege';
    save(); renderHome();
  });
}

// ── 퀴즈 시작 ───────────────────────────────────────────
function startMode(id) {
  unlock(); // 사용자 제스처에서 오디오 활성화
  const mode = getMode(id);
  session = { mode, streak: 0, correct: 0, total: 0 };
  renderQuizShell();
  loadQuestion();
}

const HINTS = {
  choices: '들은 소리를 고르세요',
  note: '들은 음을 건반에서 누르세요',
  chord: '동시에 울린 음을 모두 누르세요',
  sequence: '들은 순서대로 건반을 누르세요',
};

function renderQuizShell() {
  const m = session.mode;
  root.innerHTML = `
    <header class="topbar">
      <button class="back" id="back">←</button>
      <div class="mode-name">${m.icon} ${m.title}</div>
      <div class="scorebox" id="scorebox"></div>
    </header>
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
  const q = session.mode.next();
  session.q = q;
  session.revealed = false;
  session.selected = [];
  session.piano = null;

  document.getElementById('feedback').hidden = true;
  document.getElementById('hint').textContent = HINTS[q.answerType];
  const area = document.getElementById('answer');
  area.innerHTML = '';

  if (q.answerType === 'choices') buildChoices(area, q);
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

  if (q.answerType === 'chord' || q.answerType === 'sequence') {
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
}

function handleKey(m, q) {
  if (session.revealed) return;
  if (q.answerType === 'note') {
    const ok = m === q.correctMidi;
    session.piano.setEnabled(false);
    session.piano.highlight([q.correctMidi], 'correct');
    if (!ok) session.piano.highlight([m], 'wrong');
    reveal(ok, noteName(q.correctMidi, settings.style));
  } else if (q.answerType === 'chord') {
    const i = session.selected.indexOf(m);
    if (i >= 0) session.selected.splice(i, 1);
    else if (session.selected.length < q.count) session.selected.push(m);
    session.piano.setSelected(session.selected);
    refreshSel(q);
  } else if (q.answerType === 'sequence') {
    session.selected.push(m);
    session.piano.setSelected(session.selected);
    refreshSel(q);
  }
}

function refreshSel(q) {
  const sel = document.getElementById('sel');
  const names = session.selected.map(x => noteName(x, settings.style, false));
  if (q.answerType === 'chord') {
    sel.textContent = `선택 ${session.selected.length}/${q.count}` + (names.length ? ` · ${[...names].sort().join(' ')}` : '');
    document.getElementById('submit').disabled = session.selected.length !== q.count;
  } else {
    sel.textContent = `입력 (${q.correctSeq.length}음): ${names.join(' → ') || '—'}`;
    document.getElementById('submit').disabled = session.selected.length !== q.correctSeq.length;
  }
}

function submitPiano(q) {
  let ok, target;
  if (q.answerType === 'chord') {
    const a = [...session.selected].sort((x, y) => x - y);
    ok = a.length === q.correctSet.length && a.every((v, i) => v === q.correctSet[i]);
    target = q.correctSet;
  } else {
    ok = session.selected.length === q.correctSeq.length &&
      session.selected.every((v, i) => v === q.correctSeq[i]);
    target = q.correctSeq;
  }
  session.piano.setEnabled(false);
  session.piano.clear('selected');
  session.piano.highlight(target, 'correct');
  const revealText = target.map(x => noteName(x, settings.style, false)).join(q.answerType === 'sequence' ? ' → ' : ' ');
  reveal(ok, revealText);
}

// ── 채점 & 피드백 ──────────────────────────────────────
function reveal(ok, text) {
  session.revealed = true;
  const s = session;
  s.total++;
  if (ok) { s.correct++; s.streak++; } else { s.streak = 0; }
  const st = stats[s.mode.id] || { best: 0, plays: 0 };
  st.best = Math.max(st.best, s.streak);
  st.plays++;
  stats[s.mode.id] = st;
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
