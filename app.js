// ── THEME ──
const html = document.documentElement;
const saved = localStorage.getItem('theme') || 'dark';
html.setAttribute('data-theme', saved);

function toggleTheme() {
  const t = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', t);
  localStorage.setItem('theme', t);
  document.querySelectorAll('.theme-icon').forEach(el => el.textContent = t === 'dark' ? '☀️' : '🌙');
}

// ── SCROLL REVEAL ──
function initReveal() {
  const obs = new IntersectionObserver(
    entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }),
    { threshold: 0.1 }
  );
  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
}

// ── ANIMATED COUNTER ──
function animateCounter(el, target, suffix = '', duration = 1500) {
  const start = performance.now();
  const update = now => {
    const p = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.floor(ease * target) + suffix;
    if (p < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

// ── PROGRESS RING ──
function setRing(ringEl, pct, color) {
  const fill = ringEl.querySelector('.ring-fill');
  const r = 36;
  const circ = 2 * Math.PI * r;
  fill.style.strokeDasharray = circ;
  fill.style.strokeDashoffset = circ * (1 - pct / 100);
  fill.style.stroke = color || 'url(#ringGrad)';
}

// ── RADAR CHART ──
function drawRadar(canvasId, labels, values, color = '#6366f1') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const cx = w / 2, cy = h / 2;
  const r = Math.min(w, h) / 2 - 36;
  const n = labels.length;
  ctx.clearRect(0, 0, w, h);

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const gridColor = isDark ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)';
  const textColor = isDark ? '#64748b' : '#94a3b8';

  // Grid rings
  [.25,.5,.75,1].forEach(scale => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI - Math.PI / 2;
      const x = cx + Math.cos(a) * r * scale;
      const y = cy + Math.sin(a) * r * scale;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // Spokes
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Data polygon
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    const v = (values[i] / 100) * r;
    const x = cx + Math.cos(a) * v;
    const y = cy + Math.sin(a) * v;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color + '28';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Points
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    const v = (values[i] / 100) * r;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * v, cy + Math.sin(a) * v, 4, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Labels
  ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    const lx = cx + Math.cos(a) * (r + 24);
    const ly = cy + Math.sin(a) * (r + 24);
    ctx.fillText(labels[i], lx, ly);
  }
}

// ── BAR CHART ──
function drawBars(containerId, data) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const max = Math.max(...data.map(d => d.value));
  el.innerHTML = data.map(d => `
    <div style="display:flex;align-items:center;gap:.75rem;margin-bottom:.6rem">
      <div style="width:90px;font-size:.8rem;color:var(--muted);text-align:right;flex-shrink:0">${d.label}</div>
      <div style="flex:1;height:10px;background:var(--border);border-radius:100px;overflow:hidden">
        <div style="height:100%;width:0;border-radius:100px;background:${d.color || 'var(--accent)'};transition:width 1s ease"
             data-w="${(d.value / max * 100).toFixed(1)}%"></div>
      </div>
      <div style="font-size:.82rem;font-weight:700;width:36px">${d.value}%</div>
    </div>
  `).join('');
  setTimeout(() => {
    el.querySelectorAll('[data-w]').forEach(b => b.style.width = b.dataset.w);
  }, 100);
}

// ── LINE CHART (SVG) ──
function drawLine(svgId, points, color = '#6366f1') {
  const svg = document.getElementById(svgId);
  if (!svg) return;
  const w = svg.clientWidth || 400;
  const h = svg.clientHeight || 120;
  const pad = 16;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;

  const xs = points.map((_, i) => pad + (i / (points.length - 1)) * (w - pad * 2));
  const ys = points.map(v => pad + (1 - (v - min) / range) * (h - pad * 2));

  const pathD = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x},${ys[i]}`).join(' ');
  const areaD = `${pathD} L${xs[xs.length-1]},${h} L${xs[0]},${h} Z`;

  svg.innerHTML = `
    <defs>
      <linearGradient id="lg${svgId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity=".35"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="${areaD}" fill="url(#lg${svgId})"/>
    <path d="${pathD}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    ${xs.map((x, i) => `<circle cx="${x}" cy="${ys[i]}" r="4" fill="${color}" stroke="var(--card)" stroke-width="2"/>`).join('')}
  `;
}

// ── TOAST ──
function showToast(msg, type = 'info') {
  const colors = { info: '#6366f1', success: '#10b981', warn: '#f59e0b', error: '#ef4444' };
  const t = document.createElement('div');
  t.style.cssText = `position:fixed;bottom:24px;right:24px;z-index:9999;padding:.75rem 1.25rem;
    background:${colors[type]};color:#fff;border-radius:10px;font-size:.9rem;font-weight:600;
    box-shadow:0 8px 24px rgba(0,0,0,.3);animation:fadeIn .3s ease;max-width:320px`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

// ── ACTIVE NAV LINK ──
function setActiveNav() {
  const page = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === page);
  });
}

// ── INIT ──
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.theme-icon').forEach(el => el.textContent = saved === 'dark' ? '☀️' : '🌙');
  document.querySelectorAll('[data-toggle-theme]').forEach(el => el.addEventListener('click', toggleTheme));
  initReveal();
  setActiveNav();
});
