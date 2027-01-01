// Fence Panda Live AR camera fence view (WebXR on Android Chrome + AR Quick Look USDZ on iOS Safari).
// Zero overhead on initial page load: vendor/model-viewer.min.js and ar/fence-builder.js are lazy-loaded only when opened.
(function () {
  const SCRIPT = document.currentScript;
  const BASE = SCRIPT && SCRIPT.src ? new URL('./', SCRIPT.src).href : './';

  let support = { checked: false, supported: false, mode: 'none', forced: false };
  let supportPromise = null;
  let mvPromise = null;
  let builderPromise = null;
  let activeModal = null;

  function isForced() {
    try {
      if (window.__FORCE_AR) return true;
      const q = new URLSearchParams(location.search);
      return q.get('ar') === '1' || q.get('ar') === 'true';
    } catch (e) {
      return false;
    }
  }

  function supportsQuickLook() {
    try {
      const a = document.createElement('a');
      return !!(a.relList && typeof a.relList.supports === 'function' && a.relList.supports('ar'));
    } catch (e) {
      return false;
    }
  }

  async function checkSupport() {
    if (support.checked && !isForced()) return support;
    if (supportPromise && !isForced()) return supportPromise;

    supportPromise = (async () => {
      let mode = 'none';
      let supported = false;
      const forced = isForced();

      if (supportsQuickLook()) {
        mode = 'quick-look';
        supported = true;
      } else if (navigator.xr && typeof navigator.xr.isSessionSupported === 'function') {
        try {
          if (await navigator.xr.isSessionSupported('immersive-ar')) {
            mode = 'webxr';
            supported = true;
          }
        } catch (e) {
          // WebXR check failed or blocked by permissions policy
        }
      }

      if (forced && !supported) {
        supported = true;
        mode = 'preview';
      }

      support = { checked: true, supported, mode, forced };
      syncButtons();
      try {
        window.dispatchEvent(new CustomEvent('fence-ar-support', { detail: support }));
      } catch (e) {}
      return support;
    })();

    return supportPromise;
  }

  function syncButtons() {
    if (!support.supported) return;
    document.querySelectorAll('[data-ar-btn]').forEach((el) => {
      el.hidden = false;
    });
  }

  function isSupported() {
    return !!(support.supported || isForced());
  }

  function loadModelViewer() {
    if (customElements.get('model-viewer')) return Promise.resolve();
    if (mvPromise) return mvPromise;
    mvPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.type = 'module';
      s.src = BASE + 'vendor/model-viewer.min.js';
      s.onload = () => {
        if (customElements.whenDefined) {
          customElements.whenDefined('model-viewer').then(() => resolve(), reject);
        } else {
          resolve();
        }
      };
      s.onerror = () => {
        mvPromise = null;
        reject(new Error('Could not load 3D AR viewer.'));
      };
      document.head.appendChild(s);
    });
    return mvPromise;
  }

  function loadBuilder() {
    if (builderPromise) return builderPromise;
    builderPromise = import(BASE + 'ar/fence-builder.js').catch((err) => {
      builderPromise = null;
      throw err;
    });
    return builderPromise;
  }

  function injectStyles() {
    if (document.getElementById('fp-ar-css')) return;
    const st = document.createElement('style');
    st.id = 'fp-ar-css';
    st.textContent = `
#fp-ar-modal{position:fixed;inset:0;z-index:10050;background:#111412;color:#f7f8f5;display:flex;flex-direction:column;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;overscroll-behavior:contain}
#fp-ar-modal *{box-sizing:border-box}
.fpar-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:#181d19;border-bottom:1px solid #2b332d;flex:0 0 auto}
.fpar-title{font-size:17px;font-weight:800;line-height:1.2;margin:0}
.fpar-sub{font-size:12px;color:#b8c4ba;margin:2px 0 0;line-height:1.3}
.fpar-close{min-width:44px;min-height:44px;border-radius:10px;border:1.5px solid #3c463f;background:#242b26;color:#fff;font-size:22px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.fpar-stage{position:relative;flex:1 1 auto;min-height:200px;background:radial-gradient(circle at 50% 42%,#2a352c 0%,#151a16 72%);overflow:hidden}
.fpar-stage model-viewer{width:100%;height:100%;display:block;--poster-color:transparent}
.fpar-badge{position:absolute;top:10px;left:10px;z-index:4;padding:6px 10px;border-radius:999px;background:rgba(17,20,18,.82);border:1px solid rgba(255,255,255,.16);color:#fff;font-size:12px;font-weight:700;pointer-events:none;max-width:calc(100% - 20px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpar-loading{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(17,20,18,.72);font-size:14px;font-weight:700}
.fpar-loading[hidden]{display:none}
.fpar-spin{width:30px;height:30px;border-radius:50%;border:3px solid rgba(255,255,255,.2);border-top-color:#40c057;animation:fparspin .8s linear infinite}
@keyframes fparspin{to{transform:rotate(360deg)}}
.fpar-xr-hud{display:none;position:fixed;left:12px;right:12px;bottom:20px;z-index:20;gap:8px;justify-content:center;flex-wrap:wrap}
model-viewer[ar-status="session-started"] .fpar-xr-hud,
model-viewer[ar-status="object-placed"] .fpar-xr-hud{display:flex}
.fpar-xr-hud button{min-height:44px;padding:8px 14px;border-radius:999px;border:1.5px solid rgba(255,255,255,.35);background:rgba(17,20,18,.82);color:#fff;font-size:14px;font-weight:700}
.fpar-dock{flex:0 0 auto;background:#181d19;border-top:1px solid #2b332d;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:8px;max-width:100%}
.fpar-row{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding-bottom:2px}
.fpar-row::-webkit-scrollbar{display:none}
.fpar-chip{flex:0 0 auto;display:flex;align-items:center;gap:6px;min-height:40px;padding:4px 10px 4px 5px;border-radius:10px;border:1.5px solid #343e37;background:#222823;color:#eef2ee;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}
.fpar-chip img{width:38px;height:26px;object-fit:cover;border-radius:6px;background:#111}
.fpar-chip.on{border-color:#40c057;background:#1e3a24;color:#fff}
.fpar-colors{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
.fpar-colors::-webkit-scrollbar{display:none}
.fpar-col{flex:0 0 auto;display:flex;align-items:center;gap:5px;min-height:36px;padding:4px 9px;border-radius:999px;border:1.5px solid #343e37;background:#222823;color:#eef2ee;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}
.fpar-col i{width:14px;height:14px;border-radius:50%;border:1px solid rgba(255,255,255,.45);display:inline-block;flex:0 0 auto}
.fpar-col.on{border-color:#40c057;background:#1e3a24;color:#fff}
.fpar-opts{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.fpar-seg{display:flex;gap:4px}
.fpar-seg button,.fpar-gate{min-height:38px;padding:6px 10px;border-radius:9px;border:1.5px solid #343e37;background:#222823;color:#eef2ee;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}
.fpar-seg button.on,.fpar-gate.on{border-color:#40c057;background:#1e3a24;color:#fff}
.fpar-acts{display:flex;gap:8px;align-items:center}
.fpar-go{flex:1 1 auto;min-height:50px;padding:10px 16px;border-radius:12px;border:0;background:#2b8a3e;color:#fff;font-size:16px;font-weight:800;cursor:pointer}
.fpar-go:disabled{opacity:.55;cursor:not-allowed}
.fpar-alt{flex:0 0 auto;min-height:50px;padding:10px 12px;border-radius:12px;border:1.5px solid #3c463f;background:transparent;color:#d6e0d8;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}
.fpar-msg{font-size:12px;color:#ffd43b;line-height:1.35;margin:0}
.fpar-msg[hidden]{display:none}
@media(min-width:760px){
  .fpar-dock{max-width:760px;width:100%;margin:0 auto;border-left:1px solid #2b332d;border-right:1px solid #2b332d}
}
`;
    document.head.appendChild(st);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function getStyleList() {
    if (!window.YardView) return [];
    const all = YardView.STYLES || YardView.ALL_STYLES || [];
    // Show one representative card per style family (solid vinyl + wood-grain vinyl use color dots below)
    const seen = new Set();
    const out = [];
    for (const s of all) {
      const fam = s.kind === 'vinyl' ? (s.grain ? 'grainvinyl' : 'whitevinyl') : s.id;
      if (seen.has(fam)) continue;
      seen.add(fam);
      out.push(s);
    }
    const pref = ['cedar6', 'whitevinyl', 'grainvinyl', 'aluminum4', 'puppy4', 'chain4', 'blackchain4'];
    out.sort((a, b) => {
      const ia = pref.indexOf(familyOf(a));
      const ib = pref.indexOf(familyOf(b));
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    return out;
  }

  function familyOf(style) {
    if (!style) return 'cedar6';
    if (style.kind === 'vinyl') return style.grain ? 'grainvinyl' : 'whitevinyl';
    return style.id;
  }

  async function open(opts = {}) {
    await checkSupport();
    injectStyles();
    if (activeModal) activeModal.close();

    const YV = window.YardView;
    const initStyle = YV ? YV.styleOf(opts.style || 'cedar6', opts.h) : { id: 'cedar6', name: '6 ft cedar privacy', short: '6 ft cedar', hs: [6], kind: 'board', c: [178, 126, 80], gap: 8 };
    const state = {
      styleId: initStyle.id,
      h: opts.h || (initStyle.hs && initStyle.hs[0]) || 6,
      panels: 2,
      gate: !!opts.hasGate,
      glbUrl: null,
      usdzUrl: null,
      building: false,
      buildSeq: 0,
    };

    const root = document.createElement('div');
    root.id = 'fp-ar-modal';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Live AR fence view');

    root.innerHTML = `
      <div class="fpar-top">
        <div>
          <h2 class="fpar-title">See it live in your yard</h2>
          <p class="fpar-sub">Point your phone at the grass to place this fence at real size.</p>
        </div>
        <button type="button" class="fpar-close" aria-label="Close AR view">&times;</button>
      </div>
      <div class="fpar-stage">
        <div class="fpar-badge" id="fpar-badge"></div>
        <div class="fpar-loading" id="fpar-load"><span class="fpar-spin" aria-hidden="true"></span><span id="fpar-load-txt">Preparing 3D fence…</span></div>
        <model-viewer id="fpar-mv"
          ar
          ar-modes="webxr quick-look scene-viewer"
          ar-scale="fixed"
          ar-placement="floor"
          camera-controls
          touch-action="pan-y"
          shadow-intensity="0.9"
          exposure="1.05"
          environment-image="neutral"
          camera-orbit="22deg 76deg 105%"
          min-camera-orbit="auto 15deg auto"
          max-camera-orbit="auto 88deg auto"
          alt="3D Fence Panda fence section">
          <button slot="ar-button" style="display:none" tabindex="-1" aria-hidden="true"></button>
          <div class="fpar-xr-hud">
            <button type="button" data-xr="next">Next style</button>
            <button type="button" data-xr="gate">Toggle gate</button>
            <button type="button" data-xr="exit">Done</button>
          </div>
        </model-viewer>
      </div>
      <div class="fpar-dock">
        <div class="fpar-row" id="fpar-styles" role="group" aria-label="Fence styles"></div>
        <div class="fpar-colors" id="fpar-colors" role="group" aria-label="Vinyl colors" hidden></div>
        <div class="fpar-opts">
          <div class="fpar-seg" id="fpar-len" role="group" aria-label="Section length"></div>
          <button type="button" class="fpar-gate" id="fpar-gate" aria-pressed="false">+ 4 ft gate</button>
        </div>
        <p class="fpar-msg" id="fpar-msg" hidden></p>
        <div class="fpar-acts">
          <button type="button" class="fpar-go" id="fpar-go">Open AR camera</button>
          ${opts.onFallbackPhoto ? '<button type="button" class="fpar-alt" id="fpar-alt">Use photo</button>' : ''}
        </div>
      </div>
    `;
    document.body.appendChild(root);

    const mv = root.querySelector('#fpar-mv');
    const badge = root.querySelector('#fpar-badge');
    const loadEl = root.querySelector('#fpar-load');
    const loadTxt = root.querySelector('#fpar-load-txt');
    const stylesEl = root.querySelector('#fpar-styles');
    const colorsEl = root.querySelector('#fpar-colors');
    const lenEl = root.querySelector('#fpar-len');
    const gateBtn = root.querySelector('#fpar-gate');
    const goBtn = root.querySelector('#fpar-go');
    const altBtn = root.querySelector('#fpar-alt');
    const msgEl = root.querySelector('#fpar-msg');

    function showMsg(text) {
      msgEl.textContent = text || '';
      msgEl.hidden = !text;
    }

    function revokeUrls() {
      if (state.glbUrl) { URL.revokeObjectURL(state.glbUrl); state.glbUrl = null; }
      if (state.usdzUrl) { URL.revokeObjectURL(state.usdzUrl); state.usdzUrl = null; }
    }

    function currentStyle() {
      return YV ? YV.styleOf(state.styleId, state.h) : initStyle;
    }

    function renderControls() {
      const st = currentStyle();
      const fam = familyOf(st);
      const list = getStyleList();

      stylesEl.innerHTML = list.map((item) => {
        const itemFam = familyOf(item);
        const on = itemFam === fam;
        const label = item.kind === 'vinyl'
          ? (item.grain ? 'Wood-grain vinyl' : 'Solid vinyl')
          : (item.short || item.name);
        const img = YV && YV.thumb ? '<img alt="" src="' + YV.thumb(on ? st.id : item.id) + '">' : '';
        return '<button type="button" class="fpar-chip' + (on ? ' on' : '') + '" data-st="' + esc(item.id) + '" aria-pressed="' + on + '">' + img + '<span>' + esc(label) + '</span></button>';
      }).join('');

      const vCols = YV && YV.vinylColors ? YV.vinylColors(st.id) : [];
      if (vCols.length) {
        colorsEl.hidden = false;
        colorsEl.innerHTML = vCols.map((c) => {
          const on = c.id === st.id;
          const sw = YV.colorSwatch ? YV.colorSwatch(c) : c.swatch;
          return '<button type="button" class="fpar-col' + (on ? ' on' : '') + '" data-col="' + esc(c.id) + '" aria-pressed="' + on + '"><i style="background:' + sw + '"></i>' + esc(c.colorName || c.short) + '</button>';
        }).join('');
      } else {
        colorsEl.hidden = true;
        colorsEl.innerHTML = '';
      }

      const gap = st.gap || 8;
      lenEl.innerHTML = [1, 2, 3].map((p) => {
        const ft = p * gap + (state.gate ? 4 : 0);
        const on = state.panels === p;
        return '<button type="button" class="' + (on ? ' on' : '') + '" data-p="' + p + '" aria-pressed="' + on + '">' + ft + ' ft</button>';
      }).join('');

      gateBtn.classList.toggle('on', state.gate);
      gateBtn.setAttribute('aria-pressed', String(state.gate));
      gateBtn.textContent = state.gate ? '✓ 4 ft gate' : '+ 4 ft gate';

      const totalFt = state.panels * gap + (state.gate ? 4 : 0);
      badge.textContent = (st.short || st.name) + ' · ' + totalFt + ' ft' + (state.gate ? ' (with gate)' : '');

      const actSt = stylesEl.querySelector('.on');
      if (actSt && actSt.scrollIntoView) actSt.scrollIntoView({ inline: 'center', block: 'nearest' });
      const actCol = colorsEl.querySelector('.on');
      if (actCol && actCol.scrollIntoView) actCol.scrollIntoView({ inline: 'center', block: 'nearest' });

      if (support.mode === 'preview') {
        goBtn.textContent = 'Live AR works on iPhone & Android';
      } else {
        goBtn.textContent = 'Open AR camera';
      }
    }

    async function rebuildModel() {
      const seq = ++state.buildSeq;
      state.building = true;
      goBtn.disabled = true;
      loadTxt.textContent = 'Building ' + (currentStyle().short || '3D fence') + '…';
      loadEl.hidden = false;
      showMsg('');

      try {
        const [, builder] = await Promise.all([loadModelViewer(), loadBuilder()]);
        if (seq !== state.buildSeq) return;

        const st = currentStyle();
        const glb = await builder.exportFenceGLB(st, { h: state.h, panels: state.panels, gate: state.gate });
        if (seq !== state.buildSeq) return;

        let usdz = null;
        if (support.mode === 'quick-look' || opts.eagerUSDZ) {
          usdz = await builder.exportFenceUSDZ(st, { h: state.h, panels: state.panels, gate: state.gate });
          if (seq !== state.buildSeq) return;
        }

        revokeUrls();
        state.glbUrl = URL.createObjectURL(glb.blob);
        mv.setAttribute('src', state.glbUrl);

        if (usdz) {
          state.usdzUrl = URL.createObjectURL(usdz.blob);
          mv.setAttribute('ios-src', state.usdzUrl + '#allowsContentScaling=0');
        } else {
          mv.removeAttribute('ios-src');
        }
      } catch (err) {
        showMsg('Could not prepare the 3D fence. Try "Use photo" instead.');
      } finally {
        if (seq === state.buildSeq) {
          state.building = false;
          loadEl.hidden = true;
          goBtn.disabled = false;
        }
      }
    }

    async function launchAR() {
      if (state.building) return;
      if (support.mode === 'preview') {
        showMsg('Open this page on an iPhone (Safari) or Android phone (Chrome) to place the fence live in your yard.');
        return;
      }

      try {
        // On iOS Safari, make sure USDZ blob is ready for AR Quick Look
        if (support.mode === 'quick-look' && !state.usdzUrl) {
          loadTxt.textContent = 'Preparing iPhone AR…';
          loadEl.hidden = false;
          const builder = await loadBuilder();
          const usdz = await builder.exportFenceUSDZ(currentStyle(), { h: state.h, panels: state.panels, gate: state.gate });
          state.usdzUrl = URL.createObjectURL(usdz.blob);
          mv.setAttribute('ios-src', state.usdzUrl + '#allowsContentScaling=0');
          loadEl.hidden = true;
        }

        if (typeof mv.activateAR === 'function' && mv.canActivateAR) {
          await mv.activateAR();
        } else if (support.mode === 'quick-look' && state.usdzUrl) {
          // Direct Apple AR Quick Look fallback
          const a = document.createElement('a');
          a.rel = 'ar';
          a.href = state.usdzUrl + '#allowsContentScaling=0';
          a.download = 'fence-panda-' + state.styleId + '.usdz';
          const img = document.createElement('img');
          a.appendChild(img);
          document.body.appendChild(a);
          a.click();
          a.remove();
        } else {
          showMsg('Your browser could not start live AR. Tap "Use photo" to see it on a yard photo instead.');
        }
      } catch (e) {
        loadEl.hidden = true;
        showMsg('Live AR camera did not open. Tap "Use photo" to see it on a yard photo instead.');
      }
    }

    function selectStyle(id) {
      if (!YV) return;
      const st = YV.styleOf(id);
      state.styleId = st.id;
      state.h = (st.hs && st.hs[0]) || 6;
      renderControls();
      if (typeof opts.onStyleChange === 'function') opts.onStyleChange(state.styleId, state.h);
      rebuildModel();
    }

    stylesEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-st]');
      if (!b) return;
      selectStyle(b.dataset.st);
    });

    colorsEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-col]');
      if (!b) return;
      selectStyle(b.dataset.col);
    });

    lenEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-p]');
      if (!b) return;
      state.panels = +b.dataset.p;
      renderControls();
      rebuildModel();
    });

    gateBtn.addEventListener('click', () => {
      state.gate = !state.gate;
      renderControls();
      rebuildModel();
    });

    goBtn.addEventListener('click', launchAR);

    if (altBtn && opts.onFallbackPhoto) {
      altBtn.addEventListener('click', () => {
        close();
        opts.onFallbackPhoto();
      });
    }

    // WebXR live HUD controls (Android Chrome)
    root.querySelector('.fpar-xr-hud').addEventListener('click', (e) => {
      const b = e.target.closest('[data-xr]');
      if (!b) return;
      const act = b.dataset.xr;
      if (act === 'next') {
        const list = getStyleList();
        const idx = list.findIndex((x) => familyOf(x) === familyOf(currentStyle()));
        const next = list[(idx + 1) % list.length];
        if (next) selectStyle(next.id);
      } else if (act === 'gate') {
        state.gate = !state.gate;
        renderControls();
        rebuildModel();
      } else if (act === 'exit') {
        close();
      }
    });

    function onKey(e) {
      if (e.key === 'Escape') close();
    }
    window.addEventListener('keydown', onKey);

    function close() {
      window.removeEventListener('keydown', onKey);
      revokeUrls();
      root.remove();
      if (activeModal && activeModal.root === root) activeModal = null;
    }

    root.querySelector('.fpar-close').addEventListener('click', close);
    activeModal = { root, close, state, rebuildModel };

    renderControls();
    await rebuildModel();
    return activeModal;
  }

  async function exportGLB(styleId, opts = {}) {
    const builder = await loadBuilder();
    const st = window.YardView ? YardView.styleOf(styleId, opts.h) : styleId;
    return builder.exportFenceGLB(st, opts);
  }

  async function exportUSDZ(styleId, opts = {}) {
    const builder = await loadBuilder();
    const st = window.YardView ? YardView.styleOf(styleId, opts.h) : styleId;
    return builder.exportFenceUSDZ(st, opts);
  }

  window.FenceAR = {
    checkSupport,
    isSupported,
    open,
    exportGLB,
    exportUSDZ,
    getState: () => ({ ...support }),
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => checkSupport(), { once: true });
  } else {
    checkSupport();
  }
})();
