// U.mine 记一笔 — 키패드 동작과 누름 효과
(function () {
  const exprEl = document.getElementById('expr');
  const totalEl = document.getElementById('total');
  const keypad = document.getElementById('keypad');
  const toast = document.getElementById('toast');

  // 계산식은 숫자와 연산자를 번갈아 담는 목록: ['32', '+', '16']
  let tokens = ['32', '+', '16'];

  const isOp = t => t === '+' || t === '−' || t === '×';
  const last = () => tokens[tokens.length - 1];

  function evaluate() {
    // 곱하기를 먼저 계산하고, 더하기·빼기를 왼쪽부터 계산
    const list = tokens.slice();
    while (list.length && isOp(list[list.length - 1])) list.pop();
    if (!list.length) return 0;
    const nums = [parseFloat(list[0]) || 0];
    const ops = [];
    for (let i = 1; i < list.length; i += 2) {
      const n = parseFloat(list[i + 1]) || 0;
      if (list[i] === '×') nums[nums.length - 1] *= n;
      else { ops.push(list[i]); nums.push(n); }
    }
    let sum = nums[0];
    ops.forEach((op, i) => { sum += op === '+' ? nums[i + 1] : -nums[i + 1]; });
    return Math.round(sum * 100) / 100;
  }

  function format(n) {
    const sign = n < 0 ? '-' : '';
    return sign + '¥ ' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function render(bump) {
    const hasOp = tokens.some(isOp);
    exprEl.textContent = hasOp ? tokens.join(' ') : '';
    totalEl.textContent = format(evaluate());
    if (bump) {
      totalEl.classList.remove('bump');
      void totalEl.offsetWidth;
      totalEl.classList.add('bump');
    }
  }

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add('is-on');
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => toast.classList.remove('is-on'), 1600);
  }

  function press(key) {
    const cur = last();
    if (/^[0-9]$/.test(key)) {
      if (cur === undefined || isOp(cur)) tokens.push(key);
      else {
        const dec = cur.split('.')[1];
        if (dec !== undefined && dec.length >= 2) return;        // 소수 둘째 자리까지
        if (cur.replace('.', '').length >= 9) return;            // 너무 긴 숫자 막기
        tokens[tokens.length - 1] = cur === '0' ? key : cur + key;
      }
    } else if (key === '.') {
      if (cur === undefined || isOp(cur)) tokens.push('0.');
      else if (!cur.includes('.')) tokens[tokens.length - 1] = cur + '.';
    } else if (key === 'back') {
      if (cur === undefined) return;
      if (isOp(cur) || cur.length <= 1) tokens.pop();
      else tokens[tokens.length - 1] = cur.slice(0, -1);
    } else if (key === 'pm') {
      // 한 번 누르면 +, 이어서 누르면 −로 바뀜
      if (cur === undefined) return;
      if (cur === '+') tokens[tokens.length - 1] = '−';
      else if (cur === '−' || cur === '×') tokens[tokens.length - 1] = '+';
      else tokens.push('+');
    } else if (key === 'times') {
      if (cur === undefined) return;
      if (isOp(cur)) tokens[tokens.length - 1] = '×';
      else tokens.push('×');
    } else if (key === 'save' || key === 'again') {
      const value = evaluate();
      if (value === 0) { showToast('请输入金额'); return; }
      showToast(key === 'save' ? '已保存 ' + format(value) : '已保存，再记一笔');
      tokens = [];
    }
    render(true);
  }

  // 누름 효과: 눌린 상태 표시 + 누른 자리에서 물결
  function pressEffect(btn, x, y) {
    btn.classList.add('is-pressed');
    const r = btn.getBoundingClientRect();
    const dot = document.createElement('span');
    dot.className = 'ripple';
    dot.style.left = (x === undefined ? r.width / 2 : x - r.left) + 'px';
    dot.style.top = (y === undefined ? r.height / 2 : y - r.top) + 'px';
    btn.appendChild(dot);
    dot.addEventListener('animationend', () => dot.remove());
    if (navigator.vibrate) navigator.vibrate(8);
  }
  const release = btn => btn.classList.remove('is-pressed');

  keypad.addEventListener('pointerdown', e => {
    const btn = e.target.closest('.key');
    if (!btn) return;
    pressEffect(btn, e.clientX, e.clientY);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(type =>
    keypad.addEventListener(type, e => { const b = e.target.closest('.key'); if (b) release(b); }, true));

  keypad.addEventListener('click', e => {
    const btn = e.target.closest('.key');
    if (btn) press(btn.dataset.key);
  });

  // 컴퓨터 키보드로도 입력
  const keyMap = { Backspace: 'back', '+': 'pm', '-': 'pm', '*': 'times', x: 'times', Enter: 'save' };
  document.addEventListener('keydown', e => {
    const k = /^[0-9.]$/.test(e.key) ? e.key : keyMap[e.key];
    if (!k || e.metaKey || e.ctrlKey || e.altKey) return;
    const btn = keypad.querySelector('[data-key="' + k + '"]');
    if (!btn) return;
    e.preventDefault();
    pressEffect(btn);
    setTimeout(() => release(btn), 110);
    press(k);
  });

  // 종류 탭과 분류 선택
  document.querySelectorAll('.seg').forEach(seg => seg.addEventListener('click', () => {
    document.querySelectorAll('.seg').forEach(s => { s.classList.toggle('is-active', s === seg); s.setAttribute('aria-selected', s === seg); });
  }));
  document.querySelectorAll('.cat[role="radio"]').forEach(cat => cat.addEventListener('click', () => {
    document.querySelectorAll('.cat[role="radio"]').forEach(c => { c.classList.toggle('is-active', c === cat); c.setAttribute('aria-checked', c === cat); });
  }));

  render(false);
})();
