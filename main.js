(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- color utils ----------
  const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const mix = (a, b, t) => rgb(mixRgb(hex(a), hex(b), clamp(t, 0, 1)));

  // ---------- nav + progress ----------
  const nav = $('#nav'), bar = $('#progressBar');
  const onScroll = () => {
    const h = document.documentElement;
    bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
    nav.classList.toggle('scrolled', h.scrollTop > 40);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- reveal ----------
  const revealObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); }
  }), { threshold: 0.15 });
  $$('.reveal').forEach(el => revealObs.observe(el));

  // =========================================================
  // HERO: paintable hair curtain
  // =========================================================
  const canvas = $('#hairCanvas');
  const ctx = canvas.getContext('2d');
  const SEG = 18;
  const PALETTE = ['#342a24', '#3b1d14', '#7a3519', '#b45a22', '#d8963e', '#ecd08a', '#e4e5e4', '#f7f9fd'];
  const LEVELS_N = PALETTE.length - 1;
  const WIDTHS = [1, 1.6, 2.6];
  let W = 0, H = 0, dpr = 1, strands = [], time = 0, running = true;
  let unlocked = false, dyeingBack = false, frame = 0;
  const pointer = { x: -9999, y: -9999, on: false };
  const sparks = [];

  function buildStrands() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w === W && Math.abs(h - H) < 120 && strands.length) return;
    W = w; H = h; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(clamp(W / 3, 110, 440));
    strands = Array.from({ length: count }, (_, i) => {
      const u = (i + Math.random()) / count;
      const edge = Math.abs(u - 0.5) * 2; // longer at sides
      return {
        x0: -W * 0.04 + u * W * 1.08,
        top: -30 - Math.random() * 30,
        len: H * (0.68 + edge * 0.22 + Math.random() * 0.18),
        w: Math.random() < 0.15 ? 2 : Math.random() < 0.5 ? 1 : 0,
        phase: Math.random() * Math.PI * 2,
        amp: 5 + Math.random() * 14,
        curl: (Math.random() - 0.5) * 60,
        s: new Float32Array(SEG + 1),
        ox: new Float32Array(SEG + 1),
      };
    });
    unlocked = false;
  }

  function paintAt(x, y, r, amt) { pointer.x = x; pointer.y = y; pointer.amt = amt; pointer.r = r; }

  function step() {
    if (!reduceMotion) time += 0.016;
    ctx.clearRect(0, 0, W, H);
    const R = pointer.r || (W < 700 ? 60 : 85);
    const amt = pointer.on ? (pointer.amt || 0.09) : 0;
    const buckets = new Map();
    let total = 0;

    for (const st of strands) {
      let px = 0, py = 0;
      for (let k = 0; k <= SEG; k++) {
        const f = k / SEG;
        const y = st.top + f * st.len;
        const bx = st.x0 + Math.sin(time * 0.9 + st.phase + f * 2.4) * st.amp * f + st.curl * f * f;
        const dx = bx - pointer.x, dy = y - pointer.y;
        const d = Math.hypot(dx, dy);
        let target = 0;
        if (d < R * 1.6) {
          const p = 1 - d / (R * 1.6);
          target = (dx >= 0 ? 1 : -1) * p * 34 * (0.3 + f);
          if (amt && d < R) st.s[k] = Math.min(1, st.s[k] + amt * (1 - d / R) * (0.6 + Math.random() * 0.6));
        }
        if (dyeingBack) st.s[k] = Math.max(0, st.s[k] - 0.018);
        st.ox[k] += (target - st.ox[k]) * 0.12;
        const x = bx + st.ox[k];
        total += st.s[k];
        if (k > 0) {
          const lv = Math.round(((st.s[k - 1] + st.s[k]) / 2) * LEVELS_N);
          const key = st.w * 10 + lv;
          let path = buckets.get(key);
          if (!path) { path = new Path2D(); buckets.set(key, path); }
          path.moveTo(px, py); path.lineTo(x, y);
          if (lv === LEVELS_N && amt && Math.random() < 0.004) sparks.push({ x, y, life: 1, r: 1 + Math.random() * 2 });
        }
        px = x; py = y;
      }
    }

    ctx.lineCap = 'round';
    for (const [key, path] of buckets) {
      const lv = key % 10, w = WIDTHS[(key - lv) / 10];
      ctx.strokeStyle = PALETTE[lv];
      ctx.globalAlpha = lv === 0 ? 0.92 : 1;
      ctx.lineWidth = w;
      ctx.stroke(path);
    }
    ctx.globalAlpha = 1;

    // sheen band
    const g = ctx.createLinearGradient(0, H * 0.18, 0, H * 0.34);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.18, W, H * 0.16);

    // sparkles
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= 0.02; s.y -= 0.3;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(255,255,255,${s.life})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * s.life * 1.6, 0, Math.PI * 2); ctx.fill();
    }

    const pct = total / (strands.length * (SEG + 1));
    if (++frame % 6 === 0) updateHud(pct);
    if (dyeingBack && pct < 0.002) dyeingBack = false;
  }

  const fill = $('#bleachFill'), pctEl = $('#bleachPct'), badge = $('#unlockBadge'), dyeBtn = $('#dyeBackBtn');
  function updateHud(p) {
    const v = Math.min(100, Math.round(p / 0.8 * 100));
    fill.style.width = v + '%';
    pctEl.textContent = v + '%';
    if (v >= 100 && !unlocked && !dyeingBack) {
      unlocked = true;
      badge.hidden = false;
      requestAnimationFrame(() => badge.classList.add('show'));
      dyeBtn.hidden = false;
      setTimeout(() => badge.classList.remove('show'), 3800);
    }
    if (v > 25) dyeBtn.hidden = false;
  }
  dyeBtn.addEventListener('click', () => {
    dyeingBack = true; unlocked = false;
    badge.classList.remove('show');
    dyeBtn.hidden = true;
  });

  function loop() {
    if (running) step();
    requestAnimationFrame(loop);
  }

  const rectPos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointermove', e => {
    const [x, y] = rectPos(e);
    pointer.x = x; pointer.y = y; pointer.on = true; pointer.amt = e.pointerType === 'mouse' ? 0.1 : 0.16;
    pointer.r = null;
  });
  canvas.addEventListener('pointerdown', e => { const [x, y] = rectPos(e); paintAt(x, y, null, 0.16); pointer.on = true; });
  const off = () => { pointer.on = false; pointer.x = pointer.y = -9999; };
  canvas.addEventListener('pointerleave', off);
  canvas.addEventListener('pointercancel', off);
  canvas.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') off(); });

  // hint: a ghost brush sweeps once
  function ghostSweep() {
    if (reduceMotion) return;
    const start = performance.now(), dur = 2200;
    const tick = now => {
      const t = (now - start) / dur;
      if (t > 1 || pointer.manual) { off(); return; }
      pointer.on = true; pointer.amt = 0.05; pointer.r = W < 700 ? 50 : 70;
      pointer.x = W * (0.45 + t * 0.5);
      pointer.y = H * (0.3 + Math.sin(t * Math.PI * 2) * 0.08);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  canvas.addEventListener('pointerenter', () => { pointer.manual = true; }, { once: true });

  new IntersectionObserver(es => { running = es[0].isIntersecting; }).observe(canvas);
  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(buildStrands, 150); });
  buildStrands();
  loop();
  setTimeout(ghostSweep, 900);

  // =========================================================
  // LEVELS LAB
  // =========================================================
  const LEVELS = [
    { name: '黑色', raw: '#100c0b', under: '深紅', rounds: '不需漂', damage: 0, fit: '原生黑、深色系', note: '1 度是最深的黑，黑色素最密集。' },
    { name: '自然黑', raw: '#1e1410', under: '深紅', rounds: '不需漂', damage: 0, fit: '原生黑、深色系', note: '亞洲人的原生髮色多在 1～3 度，裡面藏著大量紅、橙色的色素。' },
    { name: '深棕', raw: '#3b1d14', under: '紅', rounds: '約 1 次（或高明度染劑）', damage: 14, fit: '深咖啡、黑茶', note: '剛開始漂，最先露出來的是紅色調。' },
    { name: '中棕', raw: '#5e2716', under: '紅橙', rounds: '約 1 次', damage: 22, fit: '摩卡、暖棕', note: '紅橙色正在冒出來，想要冷色就要用綠色、藍色壓。' },
    { name: '淺棕', raw: '#8a3a1a', under: '橙紅', rounds: '約 1 次', damage: 30, fit: '紅銅、焦糖', note: '這是很多人第一次漂完會看到的顏色，也是「填色」常用的色調。' },
    { name: '深金', raw: '#b45a22', under: '橙', rounds: '1～2 次', damage: 42, fit: '奶茶、蜜糖棕', note: '橙色最頑固，用藍色系可以中和成霧感色。' },
    { name: '中金', raw: '#cf8233', under: '橙黃', rounds: '約 2 次', damage: 52, fit: '亞麻、霧灰棕', note: '已經跨過一半，頭髮開始變得多孔、吸水。' },
    { name: '淺金', raw: '#e0ad55', under: '黃', rounds: '約 2 次', damage: 63, fit: '玫瑰金、奶油金', note: '黃色登場。到這裡才能做出漂亮的粉色、淺金系。' },
    { name: '極淺金', raw: '#ebcf8a', under: '淡黃', rounds: '2～3 次', damage: 75, fit: '冰藍、粉紫、霧銀', note: '接近銀髮的門檻，再上紫色調會偏淺灰。' },
    { name: '白金', raw: '#f2e6c2', under: '極淡黃', rounds: '2～3 次以上', damage: 85, fit: '銀白、白金、珍珠白', note: '像香蕉內側的淡黃色。上紫色調中和後，就是銀白髮。' },
  ];
  const range = $('#levelRange'), swWrap = $('#lvSwatches'), strandG = $('#lockStrands');
  // build lock strands
  const NS = 26, lockPaths = [];
  for (let i = 0; i < NS; i++) {
    const u = i / (NS - 1);
    const x0 = 120 + u * 60, x1 = 60 + u * 180 + (Math.random() - 0.5) * 20;
    const y1 = 330 + Math.random() * 40;
    const cx = x0 + (x1 - x0) * 0.3 + (Math.random() - 0.5) * 50;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', `M${x0} 30 C ${cx} 140, ${x1 + (Math.random() - 0.5) * 40} 220, ${x1} ${y1}`);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke-width', (3 + Math.random() * 5).toFixed(1));
    p.setAttribute('stroke-linecap', 'round');
    p.dataset.v = (Math.random() - 0.5).toFixed(2);
    strandG.appendChild(p); lockPaths.push(p);
  }
  LEVELS.forEach((l, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = i + 1;
    b.style.setProperty('--c', l.raw);
    b.setAttribute('aria-label', `${i + 1} 度 ${l.name}`);
    b.addEventListener('click', () => { range.value = i + 1; setLevel(); });
    swWrap.appendChild(b);
  });
  function setLevel() {
    const lv = +range.value, L = LEVELS[lv - 1];
    $('#lvNum').textContent = lv;
    $('#lvName').textContent = L.name;
    $('#lvUnder').textContent = L.under;
    $('#lvRounds').textContent = L.rounds;
    $('#lvFit').textContent = L.fit;
    $('#lvNote').textContent = L.note;
    $('#lvDamage').style.width = L.damage + '%';
    $('#lvDamageTxt').textContent = L.damage ? L.damage + ' / 100' : '0';
    lockPaths.forEach(p => {
      const v = +p.dataset.v;
      p.setAttribute('stroke', v > 0 ? mix(L.raw, '#ffffff', v * 0.35) : mix(L.raw, '#000000', -v * 0.5));
    });
    $$('button', swWrap).forEach((b, i) => b.setAttribute('aria-pressed', i === lv - 1));
  }
  range.addEventListener('input', setLevel);
  setLevel();

  // =========================================================
  // COLOR WHEEL
  // =========================================================
  const HUES = [
    ['黃', '#f2d43c'], ['黃橙', '#f2b134'], ['橙', '#ec8a2d'], ['紅橙', '#e0592c'], ['紅', '#cf3434'], ['紅紫', '#b0336e'],
    ['紫', '#8a4fc0'], ['藍紫', '#5b54c4'], ['藍', '#3a6fc8'], ['藍綠', '#2f9aa4'], ['綠', '#3ea05a'], ['黃綠', '#9cc23e'],
  ];
  const PAIR_TEXT = {
    0: '漂到 9～10 度殘留的黃色，用紫色調抵銷，就是銀白色的來源。紫色洗髮精也是同一個原理。',
    2: '漂到 6～7 度時的橙色，用藍色系中和，可以得到霧灰、亞麻這類「沒有黃氣」的髮色。',
    4: '黑髮剛漂時會冒出紅色，想做自然冷棕，就用帶綠的色調把紅壓下去。',
    1: '黃橙色底常見於 7～8 度，用藍紫色中和，能做出米灰、奶茶灰。',
    3: '紅橙色多在 4～5 度出現，用藍綠色能讓髮色看起來更沉穩。',
    5: '紅紫與黃綠互補，比較少直接用在漂後中和，但調配流行色時常會用到。',
  };
  const wheel = $('#colorWheel');
  const NS_SVG = 'http://www.w3.org/2000/svg';
  const wedge = (i, r0, r1) => {
    const a0 = (i * 30 - 105) * Math.PI / 180, a1 = ((i + 1) * 30 - 105) * Math.PI / 180;
    const p = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
    return `M${p(r0, a0)} L${p(r1, a0)} A${r1} ${r1} 0 0 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 0 0 ${p(r0, a0)} Z`;
  };
  const wedges = HUES.map(([n, c], i) => {
    const p = document.createElementNS(NS_SVG, 'path');
    p.setAttribute('d', wedge(i, 62, 150));
    p.setAttribute('fill', c);
    p.setAttribute('tabindex', '0');
    p.setAttribute('role', 'button');
    p.setAttribute('aria-label', `${n}，看它的補色`);
    p.style.transformOrigin = '0 0';
    p.addEventListener('click', () => pick(i));
    p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } });
    wheel.appendChild(p);
    return p;
  });
  const axis = document.createElementNS(NS_SVG, 'line');
  axis.setAttribute('class', 'axis');
  axis.setAttribute('x1', 0); axis.setAttribute('y1', -155); axis.setAttribute('x2', 0); axis.setAttribute('y2', 155);
  axis.style.transformOrigin = '0 0';
  wheel.appendChild(axis);
  const core = document.createElementNS(NS_SVG, 'circle');
  core.setAttribute('r', 54); core.setAttribute('fill', '#dfe1e6');
  wheel.appendChild(core);
  const coreTxt = document.createElementNS(NS_SVG, 'text');
  coreTxt.setAttribute('text-anchor', 'middle'); coreTxt.setAttribute('dy', '6');
  coreTxt.setAttribute('font-size', '15'); coreTxt.setAttribute('fill', '#2a2a33');
  coreTxt.setAttribute('font-family', 'Noto Serif TC, serif'); coreTxt.setAttribute('font-weight', '700');
  coreTxt.textContent = '中和';
  wheel.appendChild(coreTxt);
  function pick(i) {
    const j = (i + 6) % 12, base = Math.min(i, j);
    wedges.forEach((w, k) => { w.classList.toggle('on', k === i || k === j); w.classList.toggle('dim', k !== i && k !== j); });
    axis.style.transform = `rotate(${i * 30 + 15}deg)`;
    core.setAttribute('fill', rgb(mixRgb(mixRgb(hex(HUES[i][1]), hex(HUES[j][1]), 0.5), [200, 200, 205], 0.55)));
    $('#wheelPair').textContent = `${HUES[i][0]} ⇄ ${HUES[j][0]}`;
    $('#wheelText').textContent = PAIR_TEXT[base];
  }
  pick(0);

  // =========================================================
  // TONER MIXER
  // =========================================================
  const tRange = $('#tonerRange');
  function setToner() {
    const v = +tRange.value, t = v / 100;
    $('#tonerVal').textContent = v;
    $('#mixToner').style.opacity = 0.15 + t * 0.85;
    const c = t <= 0.6 ? mix('#f0deaa', '#e1e3e8', t / 0.6) : mix('#e1e3e8', '#b2a4e4', (t - 0.6) / 0.4);
    $('#mixResult').style.background = c;
    let label, note;
    if (v < 20) { label = '偏黃'; note = '還看得到明顯黃色，像香蕉內側的顏色。'; }
    else if (v < 48) { label = '米白'; note = '黃色變淡了，但在白光下還有一點暖。'; }
    else if (v <= 70) { label = '銀白 ✓'; note = '剛好中和！黃與紫互相抵銷，變成接近無彩度的銀白色。'; }
    else if (v <= 85) { label = '紫灰'; note = '紫色放太多了，開始變成淡紫灰。調色劑停留太久就會這樣。'; }
    else { label = '薰衣草'; note = '完全過頭，變成薰衣草紫。補色不是越多越好，「剛好」才是技術。'; }
    $('#mixLabel').textContent = label;
    $('#tonerNote').textContent = note;
  }
  tRange.addEventListener('input', setToner);
  setToner();

  // =========================================================
  // TIMELINE
  // =========================================================
  const head = $('.head'), steps = $$('.tl-steps li');
  const tlObs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    steps.forEach(s => s.classList.toggle('active', s === e.target));
    const d = e.target.dataset;
    head.style.setProperty('--hair', d.color);
    head.style.setProperty('--hair2', d.color2);
    head.classList.toggle('shine', !!d.shine);
    $('#tlTime').textContent = d.time;
    $('#tlStep').textContent = d.step;
  }), { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach(s => tlObs.observe(s));
  steps[0].classList.add('active');

  // =========================================================
  // QUIZ
  // =========================================================
  const QS = [
    { q: '你現在的髮色是？', o: [['從沒染過的原生黑髮', '最單純、最好預測的狀態', 3], ['曾經染過深色或黑色', '人工色素比原生黑色素更難漂', 0], ['已經漂過，是淺色', '起點高，但要留意受損程度', 3]] },
    { q: '最近三個月內有燙髮、離子燙或縮毛矯正嗎？', o: [['沒有', '', 3], ['有', '燙和漂都會改變髮絲結構，疊加風險高', 0]] },
    { q: '你的頭皮狀況？', o: [['健康，沒有傷口', '', 3], ['偶爾會癢或敏感', '', 1], ['目前有傷口、濕疹或發炎', '', -99]] },
    { q: '每週願意做紫洗和護髮嗎？', o: [['願意，當作儀式感', '', 3], ['看心情', '', 1], ['不想，越簡單越好', '', 0]] },
    { q: '你想當銀髮多久？', o: [['只要一天，今日限定', '', 'day'], ['一到兩個月', '', 2], ['想長期當銀髮族', '', 3]] },
  ];
  let qi = 0, answers = [];
  const qBody = $('#quizBody'), qBar = $('#quizBar'), qCount = $('#quizCount'), qPrev = $('#quizPrev');
  function renderQ() {
    qBar.style.width = ((qi + 1) / QS.length * 100) + '%';
    qCount.textContent = `${qi + 1} / ${QS.length}`;
    qPrev.style.visibility = qi ? 'visible' : 'hidden';
    const Q = QS[qi];
    qBody.innerHTML = `<div class="q-anim"><p class="q-title">${Q.q}</p><div class="q-opts">${Q.o.map((o, i) =>
      `<button type="button" data-i="${i}">${o[0]}${o[1] ? `<small>${o[1]}</small>` : ''}</button>`).join('')}</div></div>`;
    $$('.q-opts button', qBody).forEach(b => b.addEventListener('click', () => {
      answers[qi] = QS[qi].o[+b.dataset.i][2];
      if (qi < QS.length - 1) { qi++; renderQ(); } else renderResult();
    }));
  }
  function renderResult() {
    qBar.style.width = '100%';
    qCount.textContent = '完成';
    qPrev.style.visibility = 'visible';
    const day = answers[4] === 'day';
    const score = answers.reduce((s, v) => s + (typeof v === 'number' ? v : 2), 0);
    const pct = clamp(Math.round(score / 15 * 100), 0, 100);
    let title, desc, tips;
    if (answers[2] === -99) {
      title = '先暫停，頭皮優先';
      desc = '頭皮有傷口或發炎時，任何染劑和漂粉都可能讓情況更嚴重。';
      tips = ['等頭皮完全恢復再考慮', '有持續症狀請先就醫', '想過過癮可以先戴銀色假髮'];
    } else if (day) {
      title = '一日限定派';
      desc = '只想銀一天？不必真的漂，臨時方案就能有很高的完成度，隔天洗掉就回到日常。';
      tips = ['遮蓋力高的一日染髮噴霧', '銀色假髮效果最完整、零傷害', '真的要漂，記得染回黑髮要先填色'];
    } else if (score >= 11) {
      title = '銀髮預備役';
      desc = '你的條件很適合和設計師討論銀髮計畫，記得預留充足時間與預算。';
      tips = ['48 小時前先做過敏測試', '預留 4～6 小時，分次漂比較安全', '準備紫洗與護鍵護理'];
    } else if (score >= 6) {
      title = '分階段挑戰';
      desc = '可以挑戰，但建議分成兩三次來，先把髮質養好。';
      tips = ['先漂到 7～8 度做奶茶、霧灰', '間隔幾週再往銀白前進', '燙和漂至少間隔兩週'];
    } else {
      title = '先從體驗開始';
      desc = '以你的狀況直接衝銀白，受損和失敗機率都偏高。';
      tips = ['先用噴霧或假髮確認喜不喜歡', '與設計師討論去除人工色素的可能', '把護髮習慣養起來'];
    }
    qBody.innerHTML = `<div class="result q-anim">
      <div class="result-ring"><svg viewBox="0 0 170 170" width="170" height="170"><defs><linearGradient id="ringGrad"><stop offset="0" stop-color="#9a86ff"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs>
      <circle class="bg" cx="85" cy="85" r="72"/><circle class="fg" cx="85" cy="85" r="72" stroke-dasharray="452.4" stroke-dashoffset="452.4"/></svg><b>${answers[2] === -99 ? '—' : pct}</b></div>
      <h3>${title}</h3><p>${desc}</p><ul>${tips.map(t => `<li>${t}</li>`).join('')}</ul>
      <div class="hero-actions">
        <button type="button" class="btn btn-line" id="quizRestart">重新測驗</button>
        <a class="btn btn-ink" href="#card">做我的髮色卡</a></div></div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      $('.result-ring .fg', qBody).style.strokeDashoffset = 452.4 * (1 - (answers[2] === -99 ? 0 : pct) / 100);
    }));
    $('#quizRestart').addEventListener('click', () => { qi = 0; answers = []; renderQ(); });
    qi = QS.length;
  }
  qPrev.addEventListener('click', () => { if (qi > 0) { qi--; renderQ(); } });
  renderQ();

  // =========================================================
  // TOC + CHECKLIST
  // =========================================================
  const tocLinks = $$('.toc a');
  const tocObs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    tocLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '0px 0px -70% 0px' });
  tocLinks.forEach(a => { const t = $(a.getAttribute('href')); if (t) tocObs.observe(t); });
  const checks = $$('#checklist input');
  checks.forEach(c => c.addEventListener('change', () => { $('#checkCount').textContent = checks.filter(x => x.checked).length; }));

  // =========================================================
  // CARD GENERATOR
  // =========================================================
  const COLORS = [
    ['銀白', '#e9ecf2', 'SILVER WHITE'], ['白金', '#f1e4bf', 'PLATINUM'], ['霧灰', '#a9adb6', 'ASH GREY'],
    ['冰藍', '#bcd6ea', 'ICE BLUE'], ['薰衣草', '#c9bde8', 'LAVENDER'], ['原生黑', '#1d1613', 'NATURAL BLACK'],
  ];
  let colorIdx = 0;
  const chips = $('#colorChips'), cv = $('#cardCanvas'), cx = cv.getContext('2d');
  COLORS.forEach(([n, c], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.innerHTML = `<i style="--c:${c}"></i>${n}`;
    b.addEventListener('click', () => { colorIdx = i; drawCard(); });
    chips.appendChild(b);
  });
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  function drawCard() {
    $$('button', chips).forEach((b, i) => b.setAttribute('aria-pressed', i === colorIdx));
    const [cname, chex, en] = COLORS[colorIdx];
    const Wc = 1080, Hc = 1350, INK = '#151311', RED = '#c8361b', PAPER = '#eeeae2';
    cx.fillStyle = PAPER; cx.fillRect(0, 0, Wc, Hc);
    // fine paper grain
    const g = seeded(7);
    for (let i = 0; i < 9000; i++) { cx.fillStyle = `rgba(90,80,70,${g() * 0.06})`; cx.fillRect(g() * Wc, g() * Hc, 1.5, 1.5); }

    // header rule + labels
    cx.fillStyle = INK; cx.fillRect(72, 120, Wc - 144, 3);
    cx.font = '500 26px "IBM Plex Mono", monospace'; cx.textAlign = 'left';
    cx.fillText('HAIR COLOUR SAMPLE / ' + en, 72, 100);
    const d = new Date();
    cx.textAlign = 'right';
    cx.fillText(`${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, Wc - 72, 100);

    // tress hanging from a clip, like a salon swatch ring
    const rnd = seeded(20261129);
    const cxm = 380, top = 200, bottom = 900;
    cx.lineCap = 'round';
    for (let i = 0; i < 700; i++) {
      const u = rnd() * 2 - 1;
      const x0 = cxm + u * 46, x1 = cxm + u * 150 + (rnd() - 0.5) * 30;
      const y1 = bottom - Math.abs(u) * 60 + rnd() * 50;
      const v = rnd() - 0.5;
      cx.strokeStyle = v > 0 ? mix(chex, '#ffffff', v * 0.5) : mix(chex, '#000000', -v * 0.55);
      cx.globalAlpha = 0.6 + rnd() * 0.4;
      cx.lineWidth = 1 + rnd() * 2.6;
      cx.beginPath();
      cx.moveTo(x0, top + 40);
      cx.bezierCurveTo(x0 + (rnd() - 0.5) * 20, 420, x1 + (rnd() - 0.5) * 50, 680, x1, y1);
      cx.stroke();
    }
    cx.globalAlpha = 1;
    cx.fillStyle = INK; cx.fillRect(cxm - 64, top, 128, 52);
    cx.fillStyle = PAPER; cx.beginPath(); cx.arc(cxm, top + 26, 10, 0, Math.PI * 2); cx.fill();

    // right column: specimen data
    const rx = 640, natural = colorIdx === 5;
    cx.textAlign = 'left'; cx.fillStyle = '#7d776c';
    cx.font = '500 24px "IBM Plex Mono", monospace';
    cx.fillText('LEVEL', rx, 250);
    cx.fillStyle = INK; cx.font = '500 120px "IBM Plex Mono", monospace';
    cx.fillText(natural ? '01' : '10', rx, 370);
    cx.fillStyle = '#7d776c'; cx.font = '500 24px "IBM Plex Mono", monospace';
    cx.fillText(natural ? 'NATURAL' : '+ TONER', rx, 410);
    cx.fillStyle = chex; cx.fillRect(rx, 450, 110, 150);
    cx.strokeStyle = 'rgba(21,19,17,.3)'; cx.lineWidth = 2; cx.strokeRect(rx, 450, 110, 150);
    // stamp
    cx.save(); cx.translate(rx + 260, 530); cx.rotate(-0.14);
    cx.strokeStyle = RED; cx.lineWidth = 7; cx.strokeRect(-72, -72, 144, 144);
    cx.fillStyle = RED; cx.font = '900 48px "Noto Serif TC", serif'; cx.textAlign = 'center';
    cx.fillText('今日', 0, -10); cx.fillText('限定', 0, 50);
    cx.restore();

    // bottom text block
    cx.fillStyle = INK; cx.fillRect(72, 980, Wc - 144, 2);
    cx.textAlign = 'left';
    cx.fillStyle = '#3d3933'; cx.font = '500 34px "Noto Serif TC", serif';
    cx.fillText('我的今日限定髮色', 72, 1040);
    cx.fillStyle = INK; cx.font = '900 150px "Noto Serif TC", serif';
    cx.fillText(cname, 64, 1190);
    const name = ($('#cardName').value || '').trim().slice(0, 12);
    cx.font = '500 36px "Noto Sans TC", sans-serif';
    cx.fillText(`「${$('#cardQuote').value}」${name ? '　' + name : ''}`, 72, 1262);
    cx.fillStyle = '#7d776c'; cx.font = '500 24px "IBM Plex Mono", monospace';
    cx.fillText('今日限定銀髮研究所  #今日限定銀髮', 72, 1306);
  }
  $('#cardName').addEventListener('input', drawCard);
  $('#cardQuote').addEventListener('change', drawCard);
  drawCard();
  if (document.fonts) document.fonts.ready.then(drawCard);

  const msg = $('#shareMsg');
  const toBlob = () => new Promise(r => cv.toBlob(r, 'image/png'));
  $('#downloadCard').addEventListener('click', async () => {
    const blob = await toBlob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `今日限定髮色卡-${COLORS[colorIdx][0]}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    msg.textContent = '已下載！分享時加上 #今日限定銀髮 吧。';
  });
  $('#shareCard').addEventListener('click', async () => {
    const text = `我的今日限定髮色是「${COLORS[colorIdx][0]}」！黑髮變銀髮要漂幾次？來玩玩看 #今日限定銀髮`;
    const url = location.href.split('#')[0];
    try {
      const blob = await toBlob();
      const file = new File([blob], 'today-only-hair.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text, url });
        return;
      }
      if (navigator.share) { await navigator.share({ text, url }); return; }
      await navigator.clipboard.writeText(`${text} ${url}`);
      msg.textContent = '分享文字已複製，貼到限動或貼文就可以了。';
    } catch (e) {
      if (e && e.name !== 'AbortError') msg.textContent = '這個瀏覽器不支援直接分享，請先下載圖片再分享。';
    }
  });
})();
