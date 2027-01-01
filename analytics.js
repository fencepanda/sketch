// Fence Panda Sketch Tool — step-by-step funnel tracking + Microsoft Clarity loader.
// Privacy: never records names, phones, emails, addresses, parcel IDs, coordinates, or notes.
// Fails silently if offline, ad-blocked, or before the Supabase funnel_events table is created.
(function () {
  'use strict';
  if (window.FPAnalytics) return;

  // ---- Configuration ----
  // Paste your Microsoft Clarity project ID here after creating it at https://clarity.microsoft.com
  // Leave empty ('') to keep Clarity disabled until the account is ready.
  const CLARITY_ID = '';

  // Optional: set to true to skip tracking when the browser sends Do Not Track (DNT: 1).
  const RESPECT_DNT = false;

  // Supabase REST endpoint (same public publishable key already used by the pages; insert-only RLS).
  const SB_URL = 'https://xzkcfxxloyzxpvwepxai.supabase.co/rest/v1/funnel_events';
  const SB_KEY = 'sb_publishable_RyoC2SOM9UWYyRj5phryRg_T3QTZnXv';

  const dntOn = () =>
    RESPECT_DNT &&
    (navigator.doNotTrack === '1' ||
      window.doNotTrack === '1' ||
      navigator.msDoNotTrack === '1');

  // Ephemeral random session ID (tab-scoped, no cookies, no cross-site tracking).
  const SID_KEY = 'fp_funnel_sid_v1';
  const makeSid = () => {
    try {
      const b = new Uint8Array(8);
      crypto.getRandomValues(b);
      return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      return Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);
    }
  };
  let sid = '';
  try {
    sid = sessionStorage.getItem(SID_KEY) || '';
    if (!sid) {
      sid = makeSid();
      sessionStorage.setItem(SID_KEY, sid);
    }
  } catch (e) {
    sid = makeSid();
  }

  // Detect which page this script is running on.
  const me = document.currentScript;
  const detectPage = () => {
    const explicit = me && me.getAttribute('data-fp-page');
    if (explicit) {
      if (explicit === 'draw' && window.parent !== window) return 'draw_embed';
      return explicit;
    }
    const host = (location.hostname || '').toLowerCase();
    const path = (location.pathname || '').toLowerCase();
    if (host.indexOf('fencepanda.com') !== -1) return 'get_my_price';
    if (path.indexOf('/draw') !== -1) return window.parent !== window ? 'draw_embed' : 'draw';
    return 'rep';
  };
  const DEFAULT_PAGE = detectPage();

  // Defense-in-depth PII filter: strip any key or value that could contain contact/location data.
  const BLOCKED_KEY =
    /name|phone|tel|email|mail|address|addr|street|city|zip|parcel|customer|lat|lng|lon|coord|sig|note|pass|token|secret|lead|user|rep|first|last/i;
  const LOOKS_LIKE_PII = /@|\d{7,}|(?:\(\d{3}\)|\b\d{3})[-.\s]{0,2}\d{3}[-.\s]?\d{4}\b/;

  function sanitizeProps(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    let count = 0;
    for (const k of Object.keys(raw)) {
      if (count >= 10) break;
      if (!k || k.length > 32 || BLOCKED_KEY.test(k)) continue;
      const v = raw[k];
      if (v === null || v === undefined) continue;
      if (typeof v === 'boolean') {
        out[k] = v;
        count++;
      } else if (typeof v === 'number' && Number.isFinite(v)) {
        out[k] = Math.round(v * 100) / 100;
        count++;
      } else if (typeof v === 'string') {
        const s = v.trim().slice(0, 60);
        if (s && !LOOKS_LIKE_PII.test(s)) {
          out[k] = s;
          count++;
        }
      }
    }
    return out;
  }

  function deviceKind(w) {
    if (w < 600) return 'phone';
    if (w < 1024) return 'tablet';
    return 'desktop';
  }

  // ---- Privacy masking for Microsoft Clarity ----
  // Marks all form inputs and contact/customer containers with data-clarity-mask="true"
  // even when dynamically inserted (Step 3 form, auth screen, Get My Price form).
  const MASK_SELECTOR =
    'input, textarea, select, [data-pii], #who, #sug, #ok, #lf, #auth, #jobs, #prod, #signArea, #fp-first, #fp-last, #fp-phone, #fp-email, #fp-zip';

  function maskNode(root) {
    try {
      if (!root || root.nodeType !== 1) return;
      if (root.matches && root.matches(MASK_SELECTOR)) {
        root.setAttribute('data-clarity-mask', 'true');
      }
      if (root.querySelectorAll) {
        const nodes = root.querySelectorAll(MASK_SELECTOR);
        for (let i = 0; i < nodes.length; i++) {
          nodes[i].setAttribute('data-clarity-mask', 'true');
        }
      }
    } catch (e) {}
  }

  function startMasking() {
    try {
      maskNode(document.body || document.documentElement);
      if (typeof MutationObserver === 'function' && document.body) {
        new MutationObserver(function (muts) {
          for (let i = 0; i < muts.length; i++) {
            const added = muts[i].addedNodes;
            for (let j = 0; j < added.length; j++) {
              if (added[j] && added[j].nodeType === 1) maskNode(added[j]);
            }
          }
        }).observe(document.body, { childList: true, subtree: true });
      }
    } catch (e) {}
  }

  // ---- Microsoft Clarity loader (async, only when CLARITY_ID is configured) ----
  let clarityActive = false;
  function loadClarity() {
    if (dntOn()) return;
    if (!CLARITY_ID || !/^[a-z0-9]{6,20}$/i.test(CLARITY_ID)) return;
    try {
      if (!window.clarity) {
        window.clarity = function () {
          (window.clarity.q = window.clarity.q || []).push(arguments);
        };
      }
      const s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.clarity.ms/tag/' + encodeURIComponent(CLARITY_ID);
      s.onerror = function () {};
      const first = document.getElementsByTagName('script')[0];
      if (first && first.parentNode) first.parentNode.insertBefore(s, first);
      else (document.head || document.documentElement).appendChild(s);
      clarityActive = true;
    } catch (e) {}
  }

  function tagClarity(page, step, props) {
    if (!clarityActive && typeof window.clarity !== 'function') return;
    try {
      window.clarity('set', 'fp_page', page);
      window.clarity('set', 'fp_step', step);
      if (props && props.style) window.clarity('set', 'fp_style', String(props.style));
      if (props && props.outcome) window.clarity('set', 'fp_send_outcome', String(props.outcome));
      window.clarity('event', page + '_' + step);
    } catch (e) {}
  }

  // ---- Event sender ----
  const onceKeys = new Set();
  let sbDisabled = false;

  function track(step, props, pageOverride) {
    try {
      if (dntOn()) return;
      if (!step || typeof step !== 'string') return;
      const cleanStep = step.trim().slice(0, 64);
      if (!cleanStep) return;
      const page = pageOverride || DEFAULT_PAGE;
      const vw = Math.max(0, Math.round(window.innerWidth || 0));
      const vh = Math.max(0, Math.round(window.innerHeight || 0));
      const cleanProps = sanitizeProps(props);

      tagClarity(page, cleanStep, cleanProps);

      const payload = {
        session_id: sid,
        page: page,
        step: cleanStep,
        ts: new Date().toISOString(),
        props: cleanProps,
        vw: vw,
        vh: vh,
        device: deviceKind(vw),
      };

      if (!sbDisabled && typeof fetch === 'function') {
        fetch(SB_URL, {
          method: 'POST',
          headers: {
            apikey: SB_KEY,
            Authorization: 'Bearer ' + SB_KEY,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify(payload),
          keepalive: true,
        })
          .then(function (r) {
            if (r && r.status === 404) sbDisabled = true;
          })
          .catch(function () {});
      }
    } catch (e) {}
  }

  function trackOnce(key, step, props, pageOverride) {
    if (onceKeys.has(key)) return;
    onceKeys.add(key);
    track(step, props, pageOverride);
  }

  function resetOnce(prefix) {
    for (const k of Array.from(onceKeys)) {
      if (k.indexOf(prefix) === 0) onceKeys.delete(k);
    }
  }

  window.FPAnalytics = {
    track: track,
    trackOnce: trackOnce,
    resetOnce: resetOnce,
    mask: maskNode,
    sessionId: sid,
    page: DEFAULT_PAGE,
    clarityEnabled: Boolean(CLARITY_ID),
  };

  // Init masking, Clarity, flush any pre-queued calls, and record page_open without blocking render.
  function boot() {
    startMasking();
    loadClarity();
    const q = window.__fpq;
    if (Array.isArray(q)) {
      window.__fpq = [];
      for (let i = 0; i < q.length; i++) {
        const item = q[i];
        if (item && item[0]) track(item[0], item[1], item[2]);
      }
    }
    if (!me || me.getAttribute('data-fp-no-auto') !== '1') {
      trackOnce('page_open:' + DEFAULT_PAGE, 'page_open', {
        embedded: window.parent !== window,
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    setTimeout(boot, 0);
  }
})();
