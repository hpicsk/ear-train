// 음악 이론 데이터 및 유틸

export const LETTER_NAMES  = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const SOLFEGE_NAMES = ['도','도#','레','레#','미','파','파#','솔','솔#','라','라#','시'];

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function noteName(midi, style = 'letter', withOctave = true) {
  const names = style === 'solfege' ? SOLFEGE_NAMES : LETTER_NAMES;
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return withOctave ? `${names[pc]}${oct}` : names[pc];
}

export function isWhiteKey(midi) {
  return ![1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12);
}

// 인터벌: 반음 수 -> 이름
export const INTERVALS = [
  { semitones: 1,  ko: '단2도',        short: 'm2' },
  { semitones: 2,  ko: '장2도',        short: 'M2' },
  { semitones: 3,  ko: '단3도',        short: 'm3' },
  { semitones: 4,  ko: '장3도',        short: 'M3' },
  { semitones: 5,  ko: '완전4도',      short: 'P4' },
  { semitones: 6,  ko: '트라이톤',     short: 'TT' },
  { semitones: 7,  ko: '완전5도',      short: 'P5' },
  { semitones: 8,  ko: '단6도',        short: 'm6' },
  { semitones: 9,  ko: '장6도',        short: 'M6' },
  { semitones: 10, ko: '단7도',        short: 'm7' },
  { semitones: 11, ko: '장7도',        short: 'M7' },
  { semitones: 12, ko: '완전8도',      short: 'P8' },
];
export const INTERVAL_BY_SEMITONE = Object.fromEntries(INTERVALS.map(i => [i.semitones, i]));

// 화음
export const CHORDS = {
  major:      { intervals: [0, 4, 7],     ko: '장3화음',   sym: 'Major' },
  minor:      { intervals: [0, 3, 7],     ko: '단3화음',   sym: 'minor' },
  diminished: { intervals: [0, 3, 6],     ko: '감3화음',   sym: 'dim' },
  augmented:  { intervals: [0, 4, 8],     ko: '증3화음',   sym: 'aug' },
  maj7:       { intervals: [0, 4, 7, 11], ko: '장7화음',   sym: 'maj7' },
  dom7:       { intervals: [0, 4, 7, 10], ko: '딸림7화음', sym: '7' },
  min7:       { intervals: [0, 3, 7, 10], ko: '단7화음',   sym: 'm7' },
  m7b5:       { intervals: [0, 3, 6, 10], ko: '반감7화음', sym: 'm7♭5' },
  dim7:       { intervals: [0, 3, 6, 9],  ko: '감7화음',   sym: 'dim7' },
};

// 음계 / 선법 (상행, 옥타브 포함)
export const SCALES = {
  major:    { intervals: [0, 2, 4, 5, 7, 9, 11, 12],  ko: '장음계' },
  minor:    { intervals: [0, 2, 3, 5, 7, 8, 10, 12],  ko: '자연단음계' },
  harmonic: { intervals: [0, 2, 3, 5, 7, 8, 11, 12],  ko: '화성단음계' },
  melodic:  { intervals: [0, 2, 3, 5, 7, 9, 11, 12],  ko: '가락단음계' },
  dorian:   { intervals: [0, 2, 3, 5, 7, 9, 10, 12],  ko: '도리안' },
  mixolydian:{intervals: [0, 2, 4, 5, 7, 9, 10, 12],  ko: '믹솔리디안' },
  pentaMaj: { intervals: [0, 2, 4, 7, 9, 12],         ko: '장5음음계' },
  pentaMin: { intervals: [0, 3, 5, 7, 10, 12],        ko: '단5음음계' },
  blues:    { intervals: [0, 3, 5, 6, 7, 10, 12],     ko: '블루스' },
};

// 장조 다이어토닉 3화음 (으뜸음 기준 반음 오프셋)
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
export function diatonicTriad(degree) {
  return [0, 2, 4].map(k => {
    const idx = degree + k;
    return MAJOR_SCALE[idx % 7] + 12 * Math.floor(idx / 7);
  });
}

// 화성 진행 (degrees: 장음계 자리표 인덱스 0~6)
export const PROGRESSIONS = [
  { id: '1451', label: 'I – IV – V – I',  degrees: [0, 3, 4, 0] },
  { id: '1564', label: 'I – V – vi – IV', degrees: [0, 4, 5, 3] },
  { id: '251',  label: 'ii – V – I',      degrees: [1, 4, 0] },
  { id: '1645', label: 'I – vi – IV – V', degrees: [0, 5, 3, 4] },
  { id: '6415', label: 'vi – IV – I – V', degrees: [5, 3, 0, 4] },
];
