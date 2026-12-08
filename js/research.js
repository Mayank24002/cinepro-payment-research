/* Lightweight research instrumentation.
   - Logs screen views, taps, form interactions and errors with timestamps (no typed values are stored).
   - Facilitator panel: open with ?facilitator=1 or Alt+Shift+F. Export JSON / CSV, restart, jump between screens. */
window.CP = window.CP || {};

(function (CP) {
  'use strict';

  const KEY = 'cp_research_v1';
  /* Paste the Google Apps Script web-app URL here (see research-collector/README.md) to upload sessions automatically.
     Leave empty to keep data in the browser only. */
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbwQTAPdO4bgDvQ_EdpuQnRZlbAhJJIwrIT4oNdnmE5MkJtJOEkqLuGLT_z27Sy7e1HGcg/exec';
  const params = new URLSearchParams(location.search);

  const store = {
    load() {
      try { return JSON.parse(sessionStorage.getItem(KEY)) || null; } catch (e) { return null; }
    },
    save(data) {
      try { sessionStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage unavailable */ }
    },
  };

  // Without a ?pid= link, each browser gets one random participant code (kept across tabs) so that a person's Flow A/B/C runs can be grouped.
  const anonPid = () => {
    try {
      let p = localStorage.getItem('cp_anon_pid');
      if (!p) { p = 'P' + Math.random().toString(36).slice(2, 7).toUpperCase(); localStorage.setItem('cp_anon_pid', p); }
      return p;
    } catch (e) { return 'P' + Math.random().toString(36).slice(2, 7).toUpperCase(); }
  };
  const session = store.load() || {
    pid: params.get('pid') || anonPid(),
    startedAt: Date.now(),
    flow: null,
    events: [],
  };
  if (params.get('pid')) session.pid = params.get('pid');
  const newSid = () => Math.random().toString(36).slice(2, 10);
  if (!session.sid) session.sid = newSid();
  if (typeof session.sent !== 'number') session.sent = 0;

  /* ---------- automatic upload (batched; no typed values are ever included) ---------- */
  let flushTimer = null;
  function flush() {
    clearTimeout(flushTimer); flushTimer = null;
    if (!ENDPOINT || params.get('noupload') === '1') return;
    const pending = session.events.slice(session.sent);
    const done = session.events.some((e) => e.type === 'task_complete');
    if (!pending.length) return;
    const body = JSON.stringify({ sid: session.sid, pid: session.pid, flow: session.flow, region: R.region || null, from: session.sent, completed: done, events: pending });
    session.sent = session.events.length;
    store.save(session);
    try {
      // text/plain keeps this a "simple" request so Apps Script needs no CORS preflight
      if (!(navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' })))) {
        fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', body, keepalive: true });
      }
    } catch (e) { /* research must never break the prototype */ }
  }
  function queueFlush() { if (ENDPOINT && !flushTimer) flushTimer = setTimeout(flush, 4000); }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);

  const R = (CP.research = {
    session,
    log(type, data) {
      const ev = { t: Date.now() - session.startedAt, type, flow: session.flow, region: R.region || null, screen: R.screen || null, ...(data || {}) };
      session.events.push(ev);
      store.save(session);
      R.refreshPanel();
      if (type === 'task_complete') flush(); else queueFlush();
      return ev;
    },
    setFlow(flow) {
      if (session.flow !== flow) {
        flush();
        session.flow = flow;
        session.startedAt = Date.now();
        session.events = [];
        session.sent = 0;
        session.sid = newSid();
        store.save(session);
      }
    },
    restart() {
      flush();
      session.startedAt = Date.now();
      session.events = [];
      session.sent = 0;
      session.sid = newSid();
      store.save(session);
      R.refreshPanel();
    },
    screen: null,
    region: null,

    /* ---------- export ---------- */
    summary() {
      const views = session.events.filter((e) => e.type === 'screen_view');
      const screens = views.map((v, i) => {
        const next = views[i + 1];
        const end = next ? next.t : session.events.length ? session.events[session.events.length - 1].t : v.t;
        return { screen: v.screen, enteredAtMs: v.t, durationMs: end - v.t };
      });
      const done = session.events.find((e) => e.type === 'task_complete');
      return {
        participant: session.pid,
        flow: session.flow,
        completed: !!done,
        totalTimeMs: done ? done.t : null,
        taps: session.events.filter((e) => e.type === 'tap').length,
        errors: session.events.filter((e) => e.type === 'validation_error').length,
        screens,
      };
    },
    download(name, text, mime) {
      const blob = new Blob([text], { type: mime });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    },
    exportJSON() {
      R.download(`cinepro-${session.pid}-flow-${session.flow || 'none'}.json`,
        JSON.stringify({ summary: R.summary(), events: session.events }, null, 2), 'application/json');
    },
    exportCSV() {
      const cols = ['t', 'type', 'flow', 'region', 'screen', 'label', 'field', 'detail'];
      const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
      const rows = session.events.map((e) => cols.map((c) => esc(e[c])).join(','));
      R.download(`cinepro-${session.pid}-flow-${session.flow || 'none'}.csv`, [cols.join(',')].concat(rows).join('\n'), 'text/csv');
    },

    /* ---------- facilitator panel ---------- */
    panel: null,
    enabled: params.get('facilitator') === '1' || sessionStorage.getItem('cp_fac') === '1',
    togglePanel(force) {
      R.enabled = typeof force === 'boolean' ? force : !R.enabled;
      sessionStorage.setItem('cp_fac', R.enabled ? '1' : '0');
      R.buildPanel();
    },
    fmt(ms) {
      const s = Math.floor(ms / 1000);
      return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    },
    buildPanel() {
      if (R.panel) { R.panel.remove(); R.panel = null; }
      if (!R.enabled) return;
      const p = document.createElement('aside');
      p.className = 'fac';
      p.setAttribute('aria-label', 'Facilitator panel');
      p.innerHTML = `
        <div class="fac__head"><strong>Facilitator</strong><button type="button" data-fac="close" aria-label="Hide facilitator panel">×</button></div>
        <dl class="fac__stats">
          <dt>Participant</dt><dd data-fac-pid></dd>
          <dt>Flow</dt><dd data-fac-flow></dd>
          <dt>Screen</dt><dd data-fac-screen></dd>
          <dt>Elapsed</dt><dd data-fac-time></dd>
          <dt>Taps / errors</dt><dd data-fac-counts></dd>
        </dl>
        <div class="fac__row">
          <button type="button" data-fac="restart">Restart timer</button>
          <button type="button" data-fac="autofill">Autofill</button>
        </div>
        <div class="fac__row">
          <button type="button" data-fac="json">Export JSON</button>
          <button type="button" data-fac="csv">Export CSV</button>
        </div>
        <div class="fac__row">
          <a href="#/menu" data-fac="menu">Menu</a>
          <button type="button" data-fac="hide">Hide (Alt+Shift+F)</button>
        </div>`;
      p.addEventListener('click', (e) => {
        const b = e.target.closest('[data-fac]');
        if (!b) return;
        const a = b.dataset.fac;
        if (a === 'json') R.exportJSON();
        else if (a === 'csv') R.exportCSV();
        else if (a === 'restart') { R.restart(); R.log('screen_view', { detail: 'timer restarted' }); }
        else if (a === 'autofill' && CP.app) CP.app.autofill();
        else if (a === 'close' || a === 'hide') R.togglePanel(false);
      });
      document.body.appendChild(p);
      R.panel = p;
      R.refreshPanel();
      if (!R.timer) R.timer = setInterval(R.refreshPanel, 1000);
    },
    refreshPanel() {
      const p = R.panel;
      if (!p) return;
      const sum = R.summary();
      p.querySelector('[data-fac-pid]').textContent = session.pid;
      p.querySelector('[data-fac-flow]').textContent = session.flow ? session.flow.toUpperCase() : '—';
      p.querySelector('[data-fac-screen]').textContent = CP.SCREEN_LABELS[R.screen] || R.screen || '—';
      p.querySelector('[data-fac-time]').textContent = R.fmt(sum.completed ? sum.totalTimeMs : Date.now() - session.startedAt) + (sum.completed ? ' (done)' : '');
      p.querySelector('[data-fac-counts]').textContent = `${sum.taps} / ${sum.errors}`;
    },
  });

  document.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && e.code === 'KeyF') { e.preventDefault(); R.togglePanel(); }
  });

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', () => R.buildPanel());
  else R.buildPanel();
})(window.CP);
