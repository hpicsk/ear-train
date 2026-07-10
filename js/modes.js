// 문제 생성기 + 커리큘럼 정의
import {
  INTERVALS, INTERVAL_BY_SEMITONE, CHORDS, SCALES,
  PROGRESSIONS, diatonicTriad,
} from './theory.js';
import { playChord, playSequence, playProgression } from './audio.js';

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

// ── 절대음감: 단음 ──────────────────────────────────────
function noteQ() {
  const midi = randInt(60, 71); // C4 ~ B4
  const play = () => playChord([midi], { dur: 1.6 });
  return {
    answerType: 'note', play, playAnswer: play,
    range: [60, 72], correctMidi: midi, revealMidis: [midi],
  };
}

// ── 동시 4음 (장음계 내 흰건반) ─────────────────────────
function multiQ() {
  const whites = [60, 62, 64, 65, 67, 69, 71, 72]; // C4~C5 흰건반
  const set = [];
  const pool = [...whites];
  for (let i = 0; i < 4; i++) set.push(pool.splice(randInt(0, pool.length - 1), 1)[0]);
  set.sort((a, b) => a - b);
  const play = () => playChord(set, { dur: 2.0 });
  return {
    answerType: 'chord', play, playAnswer: play,
    range: [60, 72], correctSet: set, count: 4, revealMidis: set,
  };
}

// ── 멜로디 받아쓰기 (C장조 흰건반) ──────────────────────
function melodyQ() {
  const whites = [60, 62, 64, 65, 67, 69, 71, 72];
  const len = 4;
  const seq = [60]; // 으뜸음에서 시작
  for (let i = 1; i < len; i++) {
    const cur = seq[i - 1];
    const idx = whites.indexOf(cur);
    // 인접 음정 위주로 자연스러운 선율
    const step = pick([-2, -1, -1, 1, 1, 2]);
    let ni = Math.min(whites.length - 1, Math.max(0, idx + step));
    if (ni === idx) ni = idx + (idx < whites.length - 1 ? 1 : -1);
    seq.push(whites[ni]);
  }
  const play = () => playSequence(seq, { gap: 0.6, dur: 0.85 });
  return {
    answerType: 'sequence', play, playAnswer: play,
    range: [60, 72], correctSeq: seq, revealMidis: seq,
  };
}

// ── 커리큘럼 ────────────────────────────────────────────
export const TIERS = [
  { id: 't1', name: '입문' },
  { id: 't2', name: '초급' },
  { id: 't3', name: '중급' },
  { id: 't4', name: '고급' },
];

export const MODES = [
  { id: 'interval-basic', tier: 't1', icon: '🎵', title: '인터벌 · 기초',
    subtitle: '두 음 사이 · 5개', next: () => intervalQ([3, 4, 5, 7, 12]) },
  { id: 'triad-majmin', tier: 't1', icon: '🎹', title: '3화음 · 장/단',
    subtitle: '메이저 vs 마이너', next: () => chordQ(['major', 'minor']) },

  { id: 'interval-all', tier: 't2', icon: '🎶', title: '인터벌 · 전체',
    subtitle: '단2도~완전8도 · 상하행', next: () => intervalQ(INTERVALS.map(i => i.semitones), { bothDir: true }) },
  { id: 'interval-harmonic', tier: 't2', icon: '🔔', title: '화성 인터벌',
    subtitle: '동시에 울리는 두 음', next: () => intervalQ(INTERVALS.map(i => i.semitones), { harmonic: true }) },
  { id: 'triad-all', tier: 't2', icon: '🎼', title: '3화음 · 4종',
    subtitle: '장·단·감·증', next: () => chordQ(['major', 'minor', 'diminished', 'augmented']) },

  { id: 'seventh', tier: 't3', icon: '7️⃣', title: '7화음',
    subtitle: 'maj7·7·m7·m7♭5·dim7', next: () => chordQ(['maj7', 'dom7', 'min7', 'm7b5', 'dim7']) },
  { id: 'inversion', tier: 't3', icon: '🔄', title: '화음 전위',
    subtitle: '원위치·1전위·2전위', next: () => inversionQ() },
  { id: 'note-single', tier: 't3', icon: '🎯', title: '절대음감 · 단음',
    subtitle: '음 이름 맞히기', next: () => noteQ() },
  { id: 'note-multi', tier: 't3', icon: '🧩', title: '동시 4음',
    subtitle: '울린 4개 음 모두 찾기', next: () => multiQ() },

  { id: 'scale', tier: 't4', icon: '📈', title: '음계 · 선법',
    subtitle: '장·단·선법 구분', next: () => scaleQ(['major', 'minor', 'dorian', 'mixolydian', 'harmonic', 'pentaMin']) },
  { id: 'progression', tier: 't4', icon: '🏛️', title: '화성 진행',
    subtitle: '조성 안 코드 진행', next: () => progressionQ() },
  { id: 'melody', tier: 't4', icon: '✍️', title: '멜로디 받아쓰기',
    subtitle: '4음 선율 그대로 입력', next: () => melodyQ() },
];

export const getMode = id => MODES.find(m => m.id === id);
