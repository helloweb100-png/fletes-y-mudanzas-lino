/* ==========================================================
   FLETES Y MUDANZAS LINO — script.js
   Única fuente de los números de WhatsApp (con lada 52, sin signos).
   Cada visitante queda asignado a uno de ellos (al azar, 50/50) y todos
   los botones de la página usan ese mismo.
   ========================================================== */
const WHATSAPP_NUMBERS = ["527775943908", "527772740619"];

(function () {
  'use strict';

  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const html = document.documentElement;
  const body = document.body;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v));
  const pad = (n) => String(n).padStart(2, '0');
  /* Reparto entre las dos líneas: el visitante queda con un número y lo conserva en su navegador,
     así todos los botones (y sus próximas visitas) lo llevan con la misma persona. */
  function pickWhatsApp() {
    const list = WHATSAPP_NUMBERS.map((n) => String(n || '').replace(/\D/g, '')).filter(Boolean);
    if (list.length < 2) return list[0] || '';
    let i = NaN;
    try { i = parseInt(localStorage.getItem('lino-wa'), 10); } catch (e) { /* sin storage */ }
    if (!(i >= 0 && i < list.length)) {
      i = Math.floor(Math.random() * list.length);
      try { localStorage.setItem('lino-wa', String(i)); } catch (e) { /* sin storage */ }
    }
    return list[i];
  }
  const NUM = pickWhatsApp();
  const safe = (fn) => { try { fn(); } catch (e) { if (window.console) console.warn('[lino]', e); } };

  let vh = window.innerHeight;
  let vw = window.innerWidth;

  /* ---------- WhatsApp ---------- */
  function waURL(msg) { return 'https://wa.me/' + NUM + '?text=' + encodeURIComponent(msg); }
  function linkWA(el, msg) {
    if (!NUM) return;
    el.setAttribute('href', waURL(msg || el.getAttribute('data-wa-msg') || 'Hola, quiero cotizar un servicio.'));
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener');
  }
  safe(function () {
    if (!NUM) {
      $$('[data-wa]').forEach((a) => { a.hidden = true; a.style.display = 'none'; });
      const f = $('#waFloat'); if (f) f.style.display = 'none';
      return;
    }
    $$('[data-wa]').forEach((a) => linkWA(a));
  });

  /* ---------- Marquesinas (bucle sin saltos) ---------- */
  safe(function () {
    $$('[data-marquee]').forEach((m) => {
      const track = $('.mq-track', m), set = $('.mq-set', m);
      if (!track || !set) return;
      const orig = set.innerHTML;
      let guard = 0;
      while (set.scrollWidth < window.innerWidth * 1.15 && guard++ < 14) set.insertAdjacentHTML('beforeend', orig);
      const clone = set.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
      m.style.setProperty('--dur', Math.max(18, set.scrollWidth / 70).toFixed(1) + 's');
    });
  });

  /* ---------- Titulares por palabras ---------- */
  safe(function () {
    $$('[data-split]').forEach((el) => {
      let i = 0;
      el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
      const walk = (node) => {
        Array.from(node.childNodes).forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((p) => {
              if (!p) return;
              if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
              const m = document.createElement('span'); m.className = 'mask'; m.setAttribute('aria-hidden', 'true');
              const w = document.createElement('span'); w.className = 'w'; w.style.setProperty('--i', i++); w.textContent = p;
              m.appendChild(w); frag.appendChild(m);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1 && n.tagName.toLowerCase() !== 'svg') walk(n);
        });
      };
      walk(el);
    });
  });

  /* ---------- Contadores ---------- */
  function countUp(el) {
    const to = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(to)) return;
    if (reduce) { el.textContent = to; return; }
    const t0 = performance.now();
    (function step(now) {
      const p = clamp((now - t0) / 1300);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step); else el.textContent = to;
    })(t0);
  }

  /* ---------- Revelados: IntersectionObserver + respaldo por geometría ---------- */
  const revealSel = '[data-reveal], [data-split]:not([data-hero-split]), [data-curtain]';
  let pending = $$(revealSel);
  function markIn(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    if (el.classList.contains('price')) $$('[data-count]', el).forEach(countUp);
  }
  safe(function () {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { markIn(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    pending.forEach((el) => io.observe(el));
  });
  function geoReveal() {
    pending = pending.filter((el) => {
      if (el.classList.contains('is-in')) return false;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) { markIn(el); return false; }
      return true;
    });
  }

  /* ---------- Cargador ---------- */
  const loader = $('#loader');
  const ldCount = $('#ldCount');
  let finished = false;
  function heroIn() {
    const h1 = $('#h1'); if (h1) h1.classList.add('is-in');
    safe(function () {
      if (reduce || !window.anime) return;
      const p = $('.hero-arc path'); if (!p) return;
      p.style.strokeDashoffset = 1;
      window.anime({ targets: p, strokeDashoffset: [1, 0], duration: 1400, delay: 1100, easing: 'easeInOutCubic' });
    });
  }
  function finishLoader() {
    if (finished) return; finished = true;
    if (loader) { loader.classList.add('out'); setTimeout(() => loader.classList.add('done'), 650); }
    body.classList.add('is-ready');
    html.classList.add('ready');
    heroIn();
    setTimeout(() => { const f = $('#waFloat'); if (f) f.classList.add('show'); }, 500);
    setTimeout(geoReveal, 700);
  }
  (function runLoader() {
    const dur = reduce ? 500 : 1500;
    const t0 = performance.now();
    (function tick(now) {
      const p = clamp((now - t0) / dur);
      if (ldCount) ldCount.textContent = pad(Math.round(p * 100)) + '%';
      if (p < 1 && !finished) requestAnimationFrame(tick); else finishLoader();
    })(t0);
    setTimeout(finishLoader, reduce ? 800 : 2300); // tope duro
  })();

  /* ---------- Cabecera, menú, subrayado de navegación ---------- */
  const hdr = $('#hdr');
  const menu = $('#menu');
  const menuBtn = $('#menuBtn');
  function setMenu(open) {
    html.classList.toggle('menu-open', open);
    if (menu) { menu.classList.toggle('open', open); menu.setAttribute('aria-hidden', String(!open)); }
    if (menuBtn) { menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); }
    body.style.overflow = open ? 'hidden' : '';
  }
  safe(function () {
    if (menuBtn) menuBtn.addEventListener('click', () => setMenu(!html.classList.contains('menu-open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    const nav = $('.hdr-nav'), line = $('.nav-line');
    if (nav && line) {
      $$('a', nav).forEach((a) => {
        a.addEventListener('mouseenter', () => { line.style.opacity = 1; line.style.left = a.offsetLeft + 'px'; line.style.width = a.offsetWidth + 'px'; });
      });
      nav.addEventListener('mouseleave', () => { line.style.opacity = 0; });
    }
    const top = $('#toTop'); if (top) top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  });

  /* ---------- HUD de ruta (≥1100 px) ---------- */
  const hud = $('#hud');
  const stops = $$('[data-stop]');
  let hudDots = [], hudTruck = null, hudKm = null, hudTotal = 1, hudActive = -1;
  safe(function () {
    if (!hud || !stops.length) return;
    hud.innerHTML = '<span class="hud-line"></span>';
    stops.forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'hud-dot';
      b.setAttribute('aria-label', 'Ir a ' + s.getAttribute('data-stop'));
      b.innerHTML = '<span>' + pad(i + 1) + ' · ' + s.getAttribute('data-stop') + '</span>';
      b.addEventListener('click', () => s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }));
      hud.appendChild(b); hudDots.push(b);
    });
    hudTruck = document.createElement('span');
    hudTruck.className = 'hud-truck';
    hudTruck.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-truck"/></svg>';
    hud.appendChild(hudTruck);
    hudKm = document.createElement('span'); hudKm.className = 'hud-km'; hudKm.setAttribute('aria-hidden', 'true');
    hud.appendChild(hudKm);
    hud.hidden = false;
  });
  function layoutHud() {
    if (!hudDots.length) return;
    hudTotal = Math.max(1, document.documentElement.scrollHeight - vh);
    stops.forEach((s, i) => {
      const t = s.getBoundingClientRect().top + window.scrollY;
      hudDots[i].style.top = (clamp(t / hudTotal) * 100).toFixed(2) + '%';
    });
  }

  /* ---------- Elementos de escena ---------- */
  const prog = $('#progress');
  const heroEl = $('#inicio');
  const heroCopy = $('#heroCopy');
  const roads = $$('.road');
  const bands = $$('.band');
  const speedEls = $$('[data-speed]');
  const darkEls = $$('[data-dark]');
  const cards = $$('.stack-card');
  const met = $('#met'), metStage = $('#metStage'), metSteps = $$('.step'), ring = $('#ring'), metNum = $('#metNum');
  const cov = $('#cobertura');
  let sk = 0, lastY = window.scrollY, lastDir = 0, roadFast = false, active = true, idleTimer = 0, lastHdrY = window.scrollY;
  let curStep = 0;

  function themeAt(y) {
    for (let i = 0; i < darkEls.length; i++) {
      const r = darkEls[i].getBoundingClientRect();
      if (r.top <= y && r.bottom > y) return true;
    }
    return false;
  }

  function updMet() {
    if (!met) return;
    const r = met.getBoundingClientRect();
    if (r.bottom < -300 || r.top > vh + 300) return;
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    const desktop = vw >= 900;
    const thr = desktop ? vh * 0.55 : (metStage.getBoundingClientRect().bottom + vh * 0.18);
    let act = 1;
    metSteps.forEach((s, i) => { if (s.getBoundingClientRect().top < thr) act = i + 1; });
    if (act !== curStep) {
      curStep = act;
      metStage.setAttribute('data-step', act);
      for (let k = 1; k <= 5; k++) metStage.classList.toggle('s' + k, k <= act);
      metSteps.forEach((s, i) => s.classList.toggle('on', i + 1 === act));
      if (metNum) metNum.textContent = pad(act);
    }
    if (ring) ring.style.strokeDashoffset = (100 - clamp(p) * 100).toFixed(1);
  }

  function updCov() {
    if (!cov) return;
    const r = cov.getBoundingClientRect();
    if (r.bottom < -200 || r.top > vh + 200) return;
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    const t = clamp(p / 0.3);
    const e = 1 - Math.pow(1 - t, 3);
    cov.style.setProperty('--e', e.toFixed(3));
    cov.style.setProperty('--p', p.toFixed(3));
    const ph = p < 0.3 ? 1 : (p < 0.65 ? 2 : 3);
    if (cov.getAttribute('data-phase') !== String(ph)) cov.setAttribute('data-phase', ph);
    if (ph === 3 && !cov.classList.contains('drawn')) cov.classList.add('drawn');
  }

  function updStack() {
    cards.forEach((c, i) => {
      const inn = c.firstElementChild;
      const nx = cards[i + 1];
      let p = 0;
      if (nx) {
        const nt = nx.getBoundingClientRect().top;
        const st = 84 + i * 18;
        p = clamp(1 - (nt - (st + 18)) / (c.offsetHeight * 0.85));
      }
      inn.style.transform = p > 0.001 ? 'scale(' + (1 - 0.06 * p).toFixed(4) + ')' : '';
      inn.style.setProperty('--dk', (p * 0.08).toFixed(3));
    });
  }

  function frame() {
    const y = window.scrollY;
    const dy = y - lastY;
    lastY = y;
    const total = Math.max(1, document.documentElement.scrollHeight - vh);

    if (prog) prog.style.transform = 'scaleX(' + clamp(y / total).toFixed(4) + ')';

    // velocidad → skew de las cintas y velocidad de la carretera
    const target = clamp(dy * 0.14, -4, 4);
    sk += (target - sk) * 0.18;
    if (Math.abs(sk) < 0.02) sk = 0;
    if (!reduce) {
      bands.forEach((b) => b.style.setProperty('--sk', sk.toFixed(2) + 'deg'));
      const fast = Math.abs(dy) > 22;
      if (fast !== roadFast && (fast || Math.abs(dy) < 6)) {
        roadFast = fast;
        roads.forEach((r) => r.style.setProperty('--speed', fast ? '2.2' : '1'));
      }
      const rate = 1 + Math.min(2.5, Math.abs(dy) / 18);
      bands.forEach((b) => { const tr = $('.mq-track', b); if (tr && tr.getAnimations) tr.getAnimations().forEach((a) => { a.playbackRate = rate; }); });
    }

    // hero: parallax y desvanecimiento
    if (heroCopy && y < vh * 1.3) {
      heroCopy.style.transform = 'translate3d(0,' + (y * 0.22).toFixed(1) + 'px,0)';
      heroCopy.style.opacity = (1 - clamp((y / vh - 0.3) / 0.45)).toFixed(3);
    }

    // parallax de fotos
    speedEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const sp = parseFloat(el.getAttribute('data-speed')) || 0;
      el.style.translate = '0 ' + (((r.top + r.height / 2 - vh / 2) * -sp).toFixed(1)) + 'px';
    });

    updStack();
    updMet();
    updCov();

    // cabecera: esconder/mostrar y tema
    if (hdr) {
      const open = html.classList.contains('menu-open');
      const d = y - lastHdrY;
      if (!open) {
        if (y > 220 && d > 6) { hdr.classList.add('hide'); lastHdrY = y; }
        else if (d < -6 || y < 120) { hdr.classList.remove('hide'); lastHdrY = y; }
        else if (Math.abs(d) > 40) lastHdrY = y;
      }
      hdr.classList.toggle('dark', themeAt(34));
    }
    body.classList.toggle('on-dark', themeAt(vh * 0.5));

    // HUD
    if (hudTruck) {
      hudTruck.style.top = (clamp(y / hudTotal) * 100).toFixed(2) + '%';
      let a = 0;
      stops.forEach((s, i) => { if (s.getBoundingClientRect().top < vh * 0.45) a = i; });
      if (y < vh * 0.4) a = -1;
      if (a !== hudActive) {
        hudActive = a;
        hudDots.forEach((d, i) => d.classList.toggle('act', i <= a));
      }
      if (hudKm) hudKm.textContent = a >= 0 ? 'KM ' + pad(a + 1) + ' · ' + stops[a].getAttribute('data-stop') : 'KM 00 · SALIDA';
    }

    geoReveal();
    if (Math.abs(dy) > 0.5 || Math.abs(sk) > 0.02) { wake(); }
  }

  let raf = 0;
  function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; safe(frame); }); }
  function wake() {
    active = true;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { active = false; }, 900);
    schedule();
  }
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', () => {
    vh = window.innerHeight; vw = window.innerWidth;
    safe(layoutHud); sizeCanvas(); curStep = 0; wake();
  });
  window.addEventListener('load', () => { safe(layoutHud); wake(); });
  setTimeout(() => { safe(layoutHud); geoReveal(); wake(); }, 2000);
  setTimeout(() => { safe(layoutHud); geoReveal(); }, 5000);
  safe(layoutHud);
  wake();

  /* ---------- Hero: constelación de rutas ---------- */
  const cv = $('#net');
  const ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  let nodes = [], cw = 0, ch = 0, heroVisible = true, netRunning = false;
  const mouse = { x: -999, y: -999 };
  function sizeCanvas() {
    if (!cv || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = cv.clientWidth; ch = cv.clientHeight;
    cv.width = cw * dpr; cv.height = ch * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = cw < 700 ? 28 : 70;
    nodes = [];
    for (let i = 0; i < n; i++) {
      nodes.push({ x: Math.random() * cw, y: Math.random() * ch, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4, g: Math.random() < .22, r: 1.4 + Math.random() * 1.8 });
    }
    if (reduce) drawNet(true);
  }
  function drawNet(still) {
    ctx.clearRect(0, 0, cw, ch);
    const L = 120;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      if (!still) {
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > cw) a.vx *= -1;
        if (a.y < 0 || a.y > ch) a.vy *= -1;
        const dx = a.x - mouse.x, dy = a.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 130 * 130 && d2 > 1) { const d = Math.sqrt(d2); a.x += dx / d * .8; a.y += dy / d * .8; }
      }
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < L) {
          ctx.strokeStyle = (a.g || b.g ? 'rgba(91,217,75,' : 'rgba(150,185,255,') + (0.32 * (1 - d / L)).toFixed(3) + ')';
          ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (md < 150) { ctx.strokeStyle = 'rgba(91,217,75,' + (0.5 * (1 - md / 150)).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
      ctx.fillStyle = a.g ? '#5BD94B' : 'rgba(255,255,255,.75)';
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.2832); ctx.fill();
    }
  }
  function netLoop() {
    if (!heroVisible || reduce) { netRunning = false; return; }
    drawNet(false);
    requestAnimationFrame(netLoop);
  }
  function startNet() { if (!netRunning && !reduce && ctx) { netRunning = true; requestAnimationFrame(netLoop); } }
  safe(function () {
    if (!cv || !ctx) return;
    sizeCanvas();
    if (heroEl) {
      heroEl.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; }, { passive: true });
      heroEl.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((es) => { heroVisible = es[0].isIntersecting; if (heroVisible) startNet(); }).observe(heroEl);
      }
    }
    startNet();
  });

  /* ---------- Tilt 3D, botones magnéticos, spotlight ---------- */
  safe(function () {
    if (!fine || reduce) return;
    $$('[data-tilt]').forEach((el) => {
      const t = el.classList.contains('hv') ? $('.hv-frame', el) : (el.classList.contains('pv-poster') ? $('.poster', el) : el);
      if (!t) return;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        t.style.transform = 'perspective(900px) rotateY(' + (x * 10).toFixed(2) + 'deg) rotateX(' + (-y * 10).toFixed(2) + 'deg)';
      });
      el.addEventListener('pointerleave', () => { t.style.transform = ''; });
    });
    $$('[data-magnetic]:not([data-reveal])').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) * .18, -6, 6);
        const dy = clamp((e.clientY - (r.top + r.height / 2)) * .25, -6, 6);
        el.style.translate = dx.toFixed(1) + 'px ' + dy.toFixed(1) + 'px';
      });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
    $$('[data-spot]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  });

  /* ---------- Hotspots ---------- */
  safe(function () {
    $$('.hs').forEach((h) => h.addEventListener('click', () => {
      const on = h.classList.contains('on');
      $$('.hs').forEach((x) => x.classList.remove('on'));
      if (!on) h.classList.add('on');
    }));
  });

  /* ---------- Fachada de bodegas ---------- */
  safe(function () {
    const fac = $('#facade'); if (!fac) return;
    const doors = $$('.door', fac);
    const cta = $('#doorCta'), ctaTxt = $('#doorCtaTxt');
    let visible = false, played = false, selected = null;
    function updateCta() {
      if (!cta) return;
      if (selected) {
        const n = selected.getAttribute('data-n');
        ctaTxt.textContent = 'Quiero preguntar por la bodega ' + n;
        cta.setAttribute('data-wa-msg', 'Hola, me interesa rentar una bodega (me llamó la atención la número ' + n + '). ¿Qué disponibilidad tienen?');
      } else {
        ctaTxt.textContent = 'Quiero apartar mi bodega';
        cta.setAttribute('data-wa-msg', 'Hola, me interesa rentar una bodega. ¿Qué disponibilidad tienen?');
      }
      linkWA(cta);
    }
    doors.forEach((d) => d.addEventListener('click', () => {
      const same = selected === d;
      doors.forEach((x) => x.classList.remove('sel', 'open'));
      selected = same ? null : d;
      if (selected) selected.classList.add('sel', 'open');
      updateCta();
    }));
    function intro() {
      if (played) return; played = true;
      if (reduce) return;
      doors.forEach((d, i) => setTimeout(() => d.classList.add('open'), i * 120));
      setTimeout(() => doors.forEach((d) => { if (d !== selected) d.classList.remove('open'); }), doors.length * 120 + 1500);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) intro(); }, { threshold: .3 }).observe(fac);
    } else { visible = true; }
    setInterval(() => {
      if (!visible || reduce || !played) return;
      const free = doors.filter((d) => !d.classList.contains('open'));
      if (!free.length) return;
      const d = free[Math.floor(Math.random() * free.length)];
      d.classList.add('auto');
      setTimeout(() => d.classList.remove('auto'), 1800);
    }, 3000);
  });

  /* ---------- FAQ con apertura suave ---------- */
  safe(function () {
    $$('.faq-i').forEach((d) => {
      const s = $('summary', d);
      s.addEventListener('click', (e) => {
        e.preventDefault();
        if (d.open) {
          d.classList.remove('is-open');
          setTimeout(() => { if (!d.classList.contains('is-open')) d.open = false; }, 460);
        } else {
          d.open = true;
          requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
        }
      });
    });
  });

  /* ---------- Lightbox ---------- */
  safe(function () {
    const lb = $('#lb'), img = $('#lbImg'), x = $('#lbX');
    let last = null;
    function close() { lb.hidden = true; img.src = ''; body.style.overflow = ''; if (last) last.focus(); }
    $$('[data-lightbox]').forEach((b) => b.addEventListener('click', () => {
      last = b;
      img.src = b.getAttribute('data-lightbox');
      img.alt = b.getAttribute('data-alt') || '';
      lb.hidden = false; body.style.overflow = 'hidden'; x.focus();
    }));
    lb.addEventListener('click', close);
    x.addEventListener('click', (e) => { e.stopPropagation(); close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lb.hidden) close(); });
  });

  /* ---------- Cotizador (asistente de 3 pasos) ---------- */
  safe(function () {
    const form = $('#wz'); if (!form) return;
    const steps = $$('.wz-step', form);
    const back = $('#wzBack'), next = $('#wzNext'), send = $('#wzSend');
    const bar = $('#wzBar'), cnt = $('#wzCount'), prev = $('#prev'), ok = $('#wzOk');
    const errServ = $('#errServ'), errNom = $('#errNom');
    let cur = 1;
    const val = (n) => (form.elements[n] && form.elements[n].value || '').trim();
    function servicio() { const r = form.querySelector('input[name="servicio"]:checked'); return r ? r.value : ''; }
    function message(preview) {
      const nombre = val('nombre') || (preview ? '[tu nombre]' : '');
      const srv = servicio() || (preview ? '[servicio]' : '');
      const f = (k) => val(k) || (preview ? '…' : 'por definir');
      return 'Hola, soy ' + nombre + '. Quiero cotizar: ' + srv + '. Origen: ' + f('origen') + '. Destino: ' + f('destino') +
        '. Fecha: ' + f('fecha') + '. Detalles: ' + f('detalles') + '. Mi teléfono: ' + f('telefono') + '.';
    }
    function updatePreview() { if (prev) prev.textContent = message(true); }
    function show(n, dir) {
      cur = n;
      steps.forEach((s) => {
        const on = parseInt(s.getAttribute('data-s'), 10) === n;
        s.classList.toggle('is-cur', on);
        s.classList.toggle('back', on && dir < 0);
      });
      bar.style.width = (n / 3 * 100) + '%';
      cnt.textContent = 'Paso ' + n + ' de 3';
      back.hidden = n === 1;
      next.hidden = n === 3;
      send.hidden = n !== 3 || !NUM;
    }
    function valid(n) {
      if (n === 1) { const okS = !!servicio(); errServ.hidden = okS; return okS; }
      if (n === 3) { const okN = !!val('nombre'); errNom.hidden = okN; form.elements.nombre.closest('.fld').classList.toggle('bad', !okN); return okN; }
      return true;
    }
    next.addEventListener('click', () => { if (valid(cur)) show(cur + 1, 1); });
    back.addEventListener('click', () => show(cur - 1, -1));
    form.addEventListener('input', () => { updatePreview(); if (servicio()) errServ.hidden = true; if (val('nombre')) { errNom.hidden = true; form.elements.nombre.closest('.fld').classList.remove('bad'); } });
    form.addEventListener('change', updatePreview);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!NUM) return;
      if (!valid(1)) { show(1, -1); return; }
      if (!valid(3)) return;
      const url = waURL(message(false));
      const w = window.open(url, '_blank', 'noopener');
      if (!w) window.location.href = url;
      form.hidden = true;
      ok.hidden = false; ok.classList.add('show');
      bar.style.width = '100%'; cnt.textContent = 'Listo';
    });
    form.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && cur < 3) { e.preventDefault(); next.click(); }
    });
    updatePreview();
    show(1, 1);
    if (!NUM && send) send.hidden = true;
    // el botón flotante sube cuando el teclado/campos están activos (móvil)
    const wf = $('#waFloat');
    const qc = $('.quote-card');
    if (wf && qc) {
      qc.addEventListener('focusin', () => { if (window.innerWidth < 900) wf.classList.add('lift'); });
      qc.addEventListener('focusout', () => wf.classList.remove('lift'));
    }
  });

  /* ---------- Globo del botón flotante ---------- */
  safe(function () {
    const bub = $('#waBubble'), close = $('#waClose');
    if (!bub || !NUM) return;
    let seen = false;
    try { seen = sessionStorage.getItem('lino-wa-bubble') === '1'; } catch (e) { /* sin storage */ }
    if (!seen) setTimeout(() => { bub.hidden = false; }, 7000);
    close.addEventListener('click', () => {
      bub.hidden = true;
      try { sessionStorage.setItem('lino-wa-bubble', '1'); } catch (e) { /* sin storage */ }
    });
  });
})();
