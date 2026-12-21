// Web Audio 기반 간이 피아노 신스
import { midiToFreq } from './theory.js';

let ctx = null;
let master = null;

function ensure() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.85;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// 오디오 잠금 해제 (사용자 제스처에서 호출)
export function unlock() { ensure(); }

// 배음 합성 + 감쇠 포락선으로 한 음 재생
function voice(midi, start, dur, release = 0.35) {
  const freq = midiToFreq(midi);
  const partials = [[1, 1], [2, 0.5], [3, 0.28], [4, 0.14], [5, 0.07]];
  const attack = 0.008, peak = 0.32;

  const env = ctx.createGain();
  env.connect(master);
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(peak, start + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, start + dur + release);

  partials.forEach(([mult, amp]) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    const g = ctx.createGain();
    g.gain.value = amp;
    osc.connect(g);
    g.connect(env);
    osc.start(start);
    osc.stop(start + dur + release + 0.05);
  });
}

// 동시에 울리는 화음 (arp>0 이면 아르페지오 간격)
export function playChord(midis, { dur = 1.7, when = 0, arp = 0 } = {}) {
  ensure();
  const t0 = ctx.currentTime + 0.06 + when;
  midis.forEach((m, i) => voice(m, t0 + i * arp, dur));
}

// 순차 재생 (선율)
export function playSequence(midis, { gap = 0.55, dur = 0.95, when = 0 } = {}) {
  ensure();
  const t0 = ctx.currentTime + 0.06 + when;
  midis.forEach((m, i) => voice(m, t0 + i * gap, dur));
}

// 화음 진행
export function playProgression(chords, { chordDur = 0.95, gap = 1.0 } = {}) {
  ensure();
  chords.forEach((c, i) => playChord(c, { dur: chordDur, when: i * gap }));
}

// 메트로놈 틱 (리듬 음과 구분되는 짧고 높은 소리, 첫 박은 강세)
function tick(start, accent) {
  const osc = ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.value = accent ? 1760 : 1320;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(accent ? 0.09 : 0.05, start + 0.002);
  env.gain.exponentialRampToValueAtTime(0.0001, start + 0.05);
  osc.connect(env);
  env.connect(master);
  osc.start(start);
  osc.stop(start + 0.07);
}

// 리듬: 예비박(틱) 뒤에, 틱이 계속 울리는 위로 pattern(칸별 0/1)의 소리 나는 칸을 연주
export function playRhythm(pattern, { beatDur = 0.75, perBeat = 2, countIn = 4, midi = 67 } = {}) {
  ensure();
  const t0 = ctx.currentTime + 0.08;
  const beats = pattern.length / perBeat;
  for (let b = 0; b < countIn + beats; b++) tick(t0 + b * beatDur, b % countIn === 0);
  const start = t0 + countIn * beatDur;
  const slot = beatDur / perBeat;
  pattern.forEach((on, i) => { if (on) voice(midi, start + i * slot, 0.09, 0.16); });
}

export function playNote(midi, dur = 1.0) {
  ensure();
  voice(midi, ctx.currentTime + 0.02, dur);
}
