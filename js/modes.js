// 문제 생성기 + 과목 정의
import {
  INTERVALS, INTERVAL_BY_SEMITONE, CHORDS, SCALES,
  PROGRESSIONS, diatonicTriad,
} from './theory.js';
import { playChord, playSequence, playProgression, playRhythm } from './audio.js';

const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// ── 인터벌 ──────────────────────────────────────────────
function intervalQ(allowed, { harmonic = false, bothDir = false } = {}) {
  const root = randInt(55, 64);
  const semis = pick(allowed);
  const dir = bothDir && Math.random() < 0.5 ? -1 : 1;
  const midis = [root, root + dir * semis];
  const iv = INTERVAL_BY_SEMITONE[semis];
  const play = harmonic
    ? () => playChord(midis, { dur: 1.9 })
    : () => playSequence(midis, { gap: 0.6, dur: 1.0 });
  return {
    answerType: 'choices', play, playAnswer: play,
    choices: allowed.map(s => ({ id: s, label: INTERVAL_BY_SEMITONE[s].ko })),
    correctId: semis,
    reveal: `${iv.ko} (${iv.short})`,
  };
}

// ── 화음 종류 ───────────────────────────────────────────
function chordQ(types) {
  const root = randInt(52, 62);
  const type = pick(types);
  const midis = CHORDS[type].intervals.map(i => root + i);
  const play = () => playChord(midis, { dur: 1.9 });
  return {
    answerType: 'choices', play, playAnswer: play,
    choices: types.map(t => ({ id: t, label: CHORDS[t].ko })),
    correctId: type,
    reveal: `${CHORDS[type].ko} (${CHORDS[type].sym})`,
  };
}

// ── 화음 전위 ───────────────────────────────────────────
const INVERSIONS = {
  root: { offsets: [0, 4, 7],   ko: '원위치' },
  inv1: { offsets: [4, 7, 12],  ko: '1전위' },
  inv2: { offsets: [7, 12, 16], ko: '2전위' },
};
function inversionQ() {
  const root = randInt(50, 58);
  const key = pick(Object.keys(INVERSIONS));
  const midis = INVERSIONS[key].offsets.map(i => root + i);
  const play = () => playChord(midis, { dur: 1.9, arp: 0.14 });
  return {
    answerType: 'choices', play, playAnswer: play,
    choices: Object.entries(INVERSIONS).map(([id, v]) => ({ id, label: v.ko })),
    correctId: key,
    reveal: `장3화음 ${INVERSIONS[key].ko}`,
  };
}

// ── 음계 / 선법 ─────────────────────────────────────────
function scaleQ(types) {
  const root = randInt(55, 62);
  const type = pick(types);
  const midis = SCALES[type].intervals.map(i => root + i);
  const play = () => playSequence(midis, { gap: 0.34, dur: 0.5 });
  return {
    answerType: 'choices', play, playAnswer: play,
    choices: types.map(t => ({ id: t, label: SCALES[t].ko })),
    correctId: type,
    reveal: SCALES[type].ko,
  };
}

// ── 화성 진행 ───────────────────────────────────────────
function progressionQ() {
  const key = randInt(50, 57);
  const prog = pick(PROGRESSIONS);
  const chords = prog.degrees.map(d => diatonicTriad(d).map(n => n + key));
  const play = () => playProgression(chords, { chordDur: 0.9, gap: 1.0 });
  return {
    answerType: 'choices', play, playAnswer: play,
    choices: PROGRESSIONS.map(p => ({ id: p.id, label: p.label })),
    correctId: prog.id,
    reveal: prog.label,
  };
}

// ── 멜로디 받아쓰기 (C장조 흰건반) ──────────────────────
function melodyQ() {
  const whites = [60, 62, 64, 65, 67, 69, 71, 72];
  const len = 4;
  const seq = [pick(whites)]; // 시작음 랜덤
  for (let i = 1; i < len; i++) {
    const idx = whites.indexOf(seq[i - 1]);
    // 현재 음에서 ±1~2도, 범위 안 후보 중 균등 선택 (가장자리 편향 없음)
    const cands = [-2, -1, 1, 2].map(d => idx + d).filter(n => n >= 0 && n < whites.length);
    seq.push(whites[pick(cands)]);
  }
  const play = () => playSequence(seq, { gap: 0.6, dur: 0.85 });
  return {
    answerType: 'sequence', play, playAnswer: play,
    range: [60, 72], correctSeq: seq, revealMidis: seq,
  };
}

// ── 조성 확립용 카덴차 (여러 모드 공용) ─────────────────
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];   // 장음계 음도별 반음
const SOLFA = ['도', '레', '미', '파', '솔', '라', '시'];
const CADENCE = [0, 3, 4, 0];                 // I–IV–V–I 로 조 잡기
const CAD_GAP = 0.5, CAD_DUR = 0.46;
const TARGET_WHEN = CADENCE.length * CAD_GAP + 0.3; // 카덴차 뒤 목표 재생 시점

// ── 상대음감: 계이름(음도) 듣기 ─────────────────────────
function degreeQ() {
  const keyRoot = randInt(50, 57);            // 조 랜덤
  const deg = randInt(0, 6);
  const cadence = CADENCE.map(d => diatonicTriad(d).map(n => n + keyRoot));
  const target = keyRoot + 12 + MAJOR_STEPS[deg];
  const play = () => {
    playProgression(cadence, { chordDur: CAD_DUR, gap: CAD_GAP });
    playChord([target], { dur: 1.5, when: TARGET_WHEN });
  };
  return {
    answerType: 'choices', play, playAnswer: play,
    choices: SOLFA.map((_, i) => ({ id: i, label: `${i + 1}도` })),
    correctId: deg,
    reveal: `${deg + 1}도 (${SOLFA[deg]})`,
  };
}

// ── 화성: 코드 기능 듣기 ────────────────────────────────
const DIATONIC_FUNCS = [
  { deg: 0, roman: 'I' },
  { deg: 1, roman: 'ii' },
  { deg: 3, roman: 'IV' },
  { deg: 4, roman: 'V' },
  { deg: 5, roman: 'vi' },
];
function chordFuncQ() {
  const keyRoot = randInt(48, 55);
  const f = pick(DIATONIC_FUNCS);
  const cadence = CADENCE.map(d => diatonicTriad(d).map(n => n + keyRoot));
  const target = diatonicTriad(f.deg).map(n => n + keyRoot);
  const play = () => {
    playProgression(cadence, { chordDur: CAD_DUR, gap: CAD_GAP });
    playChord(target, { dur: 1.7, when: TARGET_WHEN });
  };
  return {
    answerType: 'choices', play, playAnswer: play,
    choices: DIATONIC_FUNCS.map(x => ({ id: x.deg, label: x.roman })),
    correctId: f.deg,
    reveal: `${f.roman} · ${f.deg + 1}도 화음`,
  };
}

// ── 리듬 받아쓰기 (4/4 한 마디, 소리 나는 칸 찾기) ──────
// 한 박을 칸(perBeat)으로 쪼개고, 박마다 "셀"(칸별 0/1)을 뽑아 이어 붙인다.
// cells: 그 단계에서 쓸 수 있는 기본 셀, focus: 그 단계가 새로 가르치는 셀(문제마다 1개 이상).
const RHYTHM_LEVELS = {
  basic: {            // 4분·8분 (8분음표 칸)
    perBeat: 2, bpm: 84,
    cells: [[1, 0], [0, 0]],
    focus: [[1, 1]],
  },
  sixteenth: {        // 16분 (모든 박이 정박에서 시작)
    perBeat: 4, bpm: 72,
    cells: [[1, 0, 0, 0], [1, 0, 1, 0], [0, 0, 0, 0]],
    focus: [[1, 1, 1, 1], [1, 0, 1, 1], [1, 1, 1, 0], [1, 1, 0, 0]],
  },
  syncop: {           // 당김음 (정박이 비거나 엇박에 걸리는 셀)
    perBeat: 4, bpm: 72,
    cells: [[1, 0, 0, 0], [1, 0, 1, 0], [0, 0, 0, 0]],
    focus: [[1, 0, 0, 1], [0, 0, 1, 0], [0, 0, 1, 1], [1, 1, 0, 1]],
  },
};
const COUNT_LABELS = { 2: ['', '&'], 4: ['', 'e', '&', 'a'] };
const BEATS = 4;

function rhythmQ(level) {
  const { perBeat, bpm, cells, focus } = RHYTHM_LEVELS[level];
  const pool = [...cells, ...focus];
  let beats;
  do {
    beats = Array.from({ length: BEATS }, () => pick(pool));
  } while (
    !beats[0][0] ||                                   // 첫 박 정박은 항상 소리 (시작 기준)
    !beats.some(b => focus.includes(b)) ||            // 이 단계의 핵심 셀 1개 이상
    beats.flat().filter(Boolean).length < 3           // 너무 빈 리듬 제외
  );
  const pattern = beats.flat();
  const play = () => playRhythm(pattern, { beatDur: 60 / bpm, perBeat, countIn: BEATS });
  // 정답 표기: 세는 말(1 e & a), 소리 없는 칸은 ·
  const reveal = beats.map((b, bi) =>
    b.map((on, i) => on ? (i === 0 ? String(bi + 1) : COUNT_LABELS[perBeat][i]) : '·').join(' ')
  ).join('  |  ');
  return {
    answerType: 'rhythm', play, playAnswer: play,
    pattern, perBeat, labels: COUNT_LABELS[perBeat], reveal,
  };
}

// ── 과목 ────────────────────────────────────────────────
// 과목 하나 = 듣기 능력 하나. 난이도는 과목 안의 "단계"로만 나눈다.
// (같은 능력을 묻는 연습을 카드로 따로 두지 않는다.)
// 단계 id 는 기록(localStorage) 키이므로 바꾸지 않는다.
const ALL_INTERVALS = INTERVALS.map(i => i.semitones);

export const SUBJECTS = [
  { id: 'interval', icon: '🎵', title: '음정', subtitle: '두 음 사이의 거리',
    stages: [
      { id: 'interval-basic', name: '기초', desc: '5개 · 상행',
        next: () => intervalQ([3, 4, 5, 7, 12]) },
      { id: 'interval-all', name: '전체', desc: '단2도~완전8도 · 상하행',
        next: () => intervalQ(ALL_INTERVALS, { bothDir: true }) },
      { id: 'interval-harmonic', name: '화성', desc: '동시에 울리는 두 음',
        next: () => intervalQ(ALL_INTERVALS, { harmonic: true }) },
    ] },

  { id: 'chord', icon: '🎹', title: '화음', subtitle: '화음의 성질과 자리',
    stages: [
      { id: 'triad-majmin', name: '장/단', desc: '메이저 vs 마이너',
        next: () => chordQ(['major', 'minor']) },
      { id: 'triad-all', name: '3화음', desc: '장·단·감·증',
        next: () => chordQ(['major', 'minor', 'diminished', 'augmented']) },
      { id: 'seventh', name: '7화음', desc: 'maj7·7·m7·m7♭5·dim7',
        next: () => chordQ(['maj7', 'dom7', 'min7', 'm7b5', 'dim7']) },
      { id: 'inversion', name: '전위', desc: '원위치·1전위·2전위',
        next: () => inversionQ() },
    ] },

  { id: 'degree', icon: '🧭', title: '계이름', subtitle: '조 안에서 음의 자리',
    stages: [
      { id: 'degree', name: '장조', desc: '카덴차 뒤 한 음 · 1~7도',
        next: () => degreeQ() },
    ] },

  { id: 'scale', icon: '📈', title: '음계 · 선법', subtitle: '음계의 색깔',
    stages: [
      { id: 'scale', name: '6종', desc: '장·단·화성단·도리안·믹솔리디안·단5음',
        next: () => scaleQ(['major', 'minor', 'dorian', 'mixolydian', 'harmonic', 'pentaMin']) },
    ] },

  { id: 'harmony', icon: '🏛️', title: '화성 진행', subtitle: '조 안에서 화음의 흐름',
    stages: [
      { id: 'chord-func', name: '기능', desc: 'I·ii·IV·V·vi 중 하나',
        next: () => chordFuncQ() },
      { id: 'progression', name: '진행', desc: '화음 3~4개의 흐름',
        next: () => progressionQ() },
    ] },

  { id: 'rhythm', icon: '🥁', title: '리듬', subtitle: '한 마디 리듬 받아쓰기',
    stages: [
      { id: 'rhythm-basic', name: '기초', desc: '4분·8분음표',
        next: () => rhythmQ('basic') },
      { id: 'rhythm-16', name: '16분', desc: '16분음표가 섞인 리듬',
        next: () => rhythmQ('sixteenth') },
      { id: 'rhythm-syncop', name: '당김음', desc: '엇박·점리듬',
        next: () => rhythmQ('syncop') },
    ] },

  { id: 'melody', icon: '✍️', title: '멜로디 받아쓰기', subtitle: '들은 선율을 건반으로',
    stages: [
      { id: 'melody', name: '4음', desc: 'C장조 선율 그대로 입력',
        next: () => melodyQ() },
    ] },
];

// 단계 id -> { subject, stage }
export function findStage(id) {
  for (const subject of SUBJECTS) {
    const stage = subject.stages.find(s => s.id === id);
    if (stage) return { subject, stage };
  }
  return null;
}
