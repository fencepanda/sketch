// Fence Panda map tiles. Public browser key, restricted by domain in ArcGIS Location Platform.
// Paste the restricted key below. An empty value or PASTE_KEY uses the previous keyless map.
const MAP_KEY = "AAPTaKoZEFyv7n6dx4u-BHfxiVg..MRRweCiR-YAKqm9VgrM6S62m5P9asiIe2Bg2kDh-sD3awjCixTMM8Qvd4mPeUT3xYoN7EYepVKW5nB6DqxbwV1fO1zLZ9uhLkie5lQHA1Nx3LC9OuQbG-EvUgWwA_Vww63ATDOcrMikRlYRQP0qcDYDsJp6j4KnKbEpzp15Rb9EDx_yuxaBwz2AsmQWEFRM7_eZOXVWIRLC7m9zMs2pk9LlnE91yBC3dAR9UfcIRjk_C-89gnBRkOgTrdeqQ1PilAT1_jqHQop5n";
const KEYLESS_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
let TILES = typeof MAP_KEY === 'string' && MAP_KEY.trim() && MAP_KEY.trim() !== 'PASTE_KEY'
  ? 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=' + encodeURIComponent(MAP_KEY.trim())
  : KEYLESS_TILES;

(() => {
  'use strict';
  const KEYED_PREFIX = 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/';
  const attribution = 'Powered by Esri · Imagery © Esri, Indiana GIO · Property lines © Indiana GIO';
  const authCodes = [401, 403, 498, 499];
  const layers = [];
  const pending = new Set();
  let switched = false;
  let errorCount = 0;
  let probing = false;

  const isKeyed = url => typeof url === 'string' && url.indexOf(KEYED_PREFIX) === 0;
  const fill = (template, z, y, x) => template.replace('{z}', z).replace('{y}', y).replace('{x}', x);
  function keylessFor(url) {
    if (!isKeyed(url)) return url;
    const path = url.slice(KEYED_PREFIX.length).split('?')[0].split('/');
    return fill(KEYLESS_TILES, path[0], path[1], path[2]);
  }

  function switchToKeyless() {
    if (switched || TILES === KEYLESS_TILES) return;
    switched = true;
    TILES = KEYLESS_TILES;
    // Keep tiles that already loaded; replace only those still waiting or failed.
    for (const layer of layers) layer.setUrl(KEYLESS_TILES, true);
    for (const p of [...pending]) p.fallback();
  }

  function failed(url, status, code) {
    if (switched || !isKeyed(url)) return;
    errorCount++;
    if (authCodes.includes(Number(status)) || authCodes.includes(Number(code))) {
      switchToKeyless();
      return;
    }
    if (errorCount >= 2) {
      switchToKeyless();
      return;
    }
    // Image elements don't expose HTTP status. Check the first failed tile once.
    if (!probing) {
      probing = true;
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, 4000);
      fetch(url, { credentials: 'omit', signal: ctrl ? ctrl.signal : undefined })
        .then(async r => {
          if (authCodes.includes(r.status)) { switchToKeyless(); return; }
          const type = r.headers.get('content-type') || '';
          if (type.indexOf('json') !== -1) {
            const j = await r.json();
            const c = j && j.error && Number(j.error.code);
            if (authCodes.includes(c)) switchToKeyless();
          }
        })
        .catch(() => {
          // A CORS or network failure also hides the status; switch on the next error.
        })
        .finally(() => { clearTimeout(timer); });
    }
  }

  function layer(options) {
    const Extension = window.L.TileLayer.extend({
      createTile(coords, done) {
        const img = document.createElement('img');
        if (this.options.crossOrigin) img.crossOrigin = 'anonymous';
        img.alt = '';
        const first = this.getTileUrl(coords);
        let finished = false, retried = false, timer = 0;
        const end = err => {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          pending.delete(rec);
          done(err || null, img);
        };
        const rec = {
          img,
          cancel() {
            finished = true;
            clearTimeout(timer);
            pending.delete(rec);
          },
          fallback() {
            if (finished || retried) return;
            retried = true;
            clearTimeout(timer);
            img.src = keylessFor(first);
            timer = setTimeout(() => end(new Error('Map tile timed out')), 15000);
          }
        };
        img.onload = () => end(null);
        img.onerror = () => {
          if (finished) return;
          if (isKeyed(first) && !retried) {
            // Recover this tile from the previous map even if it is an isolated error.
            rec.fallback();
            failed(first);
          } else {
            end(new Error('Map tile failed'));
          }
        };
        if (isKeyed(first)) {
          pending.add(rec);
          timer = setTimeout(() => {
            if (finished) return;
            rec.fallback();
            failed(first);
          }, 10000);
        }
        img.src = isKeyed(first) && switched ? keylessFor(first) : first;
        return img;
      }
    });
    const l = new Extension(TILES, Object.assign({ maxNativeZoom: 19, maxZoom: 22, attribution: attribution }, options || {}));
    l.on('tileunload', e => {
      for (const p of [...pending]) if (p.img === e.tile && p.cancel) p.cancel();
    });
    l.on('add', () => watch(l));
    l.on('load', () => { if (l._map) decorate(l._map.getContainer()); });
    layers.push(l);
    return l;
  }

  // Shared by the homeowner 3D view and the rep PDF.
  function image(z, y, x, timeout) {
    const first = fill(TILES, z, y, x);
    const load = url => new Promise(resolve => {
      const img = new Image();
      let finished = false;
      const finish = result => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        pending.delete(rec);
        resolve(result);
      };
      const rec = { img, fallback() { finish({ fallback: true }); } };
      const timer = setTimeout(() => finish({ error: true, timeout: true }), timeout || 8000);
      img.crossOrigin = 'anonymous';
      img.onload = () => finish({ img });
      img.onerror = () => finish({ error: true });
      if (isKeyed(url)) pending.add(rec);
      img.src = url;
    });
    return load(first).then(r => {
      if (r.img) return r.img;
      if (!isKeyed(first)) return null;
      if (!r.fallback) failed(first);
      return load(keylessFor(first)).then(k => k.img || null);
    });
  }

  // Fit the full credit on one line, including narrow phones.
  function fit(root) {
    const maps = root ? [root] : [...document.querySelectorAll('.leaflet-container, #fp3dCredit')];
    for (const m of maps) {
      const el = m.id === 'fp3dCredit' ? m : m.querySelector('.leaflet-control-attribution');
      if (!el) continue;
      const width = m.clientWidth;
      if (!width) continue;
      el.style.fontSize = '';
      const base = width < 600 ? 10 : 12;
      el.style.fontSize = base + 'px';
      el.style.whiteSpace = 'nowrap';
      // Measure text ranges without including padding.
      let textWidth = 0;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const range = document.createRange();
        range.selectNodeContents(node);
        textWidth += range.getBoundingClientRect().width;
      }
      for (const icon of el.querySelectorAll('svg')) textWidth += icon.getBoundingClientRect().width;
      const available = width - 16;
      if (textWidth > available && available > 0) {
        el.style.fontSize = Math.max(6, Math.floor(base * available / textWidth * 100) / 100) + 'px';
      }
    }
  }

  const css = [
    '.leaflet-container .leaflet-bottom.leaflet-right{max-width:100%;left:auto}',
    '.leaflet-container.leaflet-container .leaflet-control-attribution{box-sizing:border-box;max-width:100%;white-space:nowrap;overflow-wrap:normal;word-break:normal;padding:2px 5px;line-height:16px;font-family:Arial,Helvetica,sans-serif;letter-spacing:-.01em;background:rgba(255,255,255,.92);color:#333}',
    '#fp3dCredit{flex:none;box-sizing:border-box;width:100%;padding:2px 5px;text-align:right;white-space:nowrap;line-height:16px;font-family:Arial,Helvetica,sans-serif;letter-spacing:-.01em;background:#fff;color:#444}',
    '#fp3dCredit[hidden]{display:none}'
  ].join('\n');

  function decorate(m) { fit(m); }

  const watched = new WeakSet();
  function watch(layer) {
    const m = layer._map && layer._map.getContainer();
    if (!m || watched.has(m)) { if (m) setTimeout(() => decorate(m), 0); return; }
    watched.add(m);
    const el = m.querySelector('.leaflet-control-attribution');
    if (el) {
      const mo = new MutationObserver(() => {
        mo.disconnect();
        decorate(m);
        mo.observe(el, { childList: true, characterData: true, subtree: true });
      });
      decorate(m);
      mo.observe(el, { childList: true, characterData: true, subtree: true });
    }
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => decorate(m)).observe(m);
    setTimeout(() => decorate(m), 0);
  }

  function boot() {
    const style = document.createElement('style');
    style.id = 'fp-maps-style';
    style.textContent = css;
    document.head.appendChild(style);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.FPMaps = { attribution, layer, image, fit, url: fill };
})();
