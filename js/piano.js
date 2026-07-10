// 피아노 건반 컴포넌트 (렌더 + 입력)
import { isWhiteKey, noteName } from './theory.js';

// { lo, hi, onKey, labelStyle } -> { el, flash, highlight, clear, setSelected, setEnabled }
export function createPiano({ lo, hi, onKey, labelStyle = 'letter', showLabels = true }) {
  const el = document.createElement('div');
  el.className = 'piano';

  const whites = [];
  for (let m = lo; m <= hi; m++) if (isWhiteKey(m)) whites.push(m);
  const whiteW = 100 / whites.length;
  const blackW = whiteW * 0.62;
  const keyEls = {};

  const makeKey = (m, cls, left, width) => {
    const k = document.createElement('button');
    k.className = `key ${cls}`;
    k.style.left = left + '%';
    k.style.width = width + '%';
    k.dataset.midi = m;
    if (showLabels) {
      const lab = document.createElement('span');
      lab.className = 'key-label';
      lab.textContent = noteName(m, labelStyle, false);
      k.appendChild(lab);
    }
    k.addEventListener('click', () => {
      if (k.disabled) return;
      flash(m);
      onKey && onKey(m);
    });
    el.appendChild(k);
    keyEls[m] = k;
  };

  whites.forEach((m, i) => makeKey(m, 'white', i * whiteW, whiteW));
  for (let m = lo; m <= hi; m++) {
    if (isWhiteKey(m)) continue;
    const boundary = whites.filter(w => w < m).length * whiteW;
    makeKey(m, 'black', boundary - blackW / 2, blackW);
  }

  function flash(m) {
    const k = keyEls[m];
    if (!k) return;
    k.classList.add('flash');
    setTimeout(() => k.classList.remove('flash'), 180);
  }
  function highlight(midis, cls) {
    midis.forEach(m => keyEls[m] && keyEls[m].classList.add(cls));
  }
  function clear(cls) {
    Object.values(keyEls).forEach(k => cls ? k.classList.remove(cls)
      : k.classList.remove('correct', 'wrong', 'selected'));
  }
  function setSelected(midis) {
    Object.values(keyEls).forEach(k => k.classList.remove('selected'));
    highlight(midis, 'selected');
  }
  function setEnabled(on) {
    Object.values(keyEls).forEach(k => { k.disabled = !on; });
  }

  return { el, flash, highlight, clear, setSelected, setEnabled };
}
