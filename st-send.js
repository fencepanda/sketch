// st-send.js — Reliable ServiceTitan send helpers for the rep tool (Layer 1).
// Pure helpers kept separate from index.html to minimize merge conflicts.
(function (root) {
  'use strict';

  const WORDS = {
    avenue: 'ave', av: 'ave', ave: 'ave',
    drive: 'dr', dr: 'dr',
    street: 'st', st: 'st',
    road: 'rd', rd: 'rd',
    court: 'ct', ct: 'ct',
    lane: 'ln', ln: 'ln',
    boulevard: 'blvd', blvd: 'blvd',
    circle: 'cir', cir: 'cir',
    place: 'pl', pl: 'pl',
    parkway: 'pkwy', pkwy: 'pkwy',
    trail: 'trl', trl: 'trl',
    highway: 'hwy', hwy: 'hwy',
    terrace: 'ter', ter: 'ter',
    cove: 'cv', cv: 'cv',
    pike: 'pike', way: 'way', run: 'run',
    pass: 'pass', bend: 'bend', loop: 'loop',
    crossing: 'xing', xing: 'xing',
    point: 'pt', pt: 'pt',
    ridge: 'rdg', rdg: 'rdg',
    trace: 'trce', trce: 'trce',
    north: 'n', n: 'n', south: 's', s: 's', east: 'e', e: 'e', west: 'w', w: 'w',
    northeast: 'ne', ne: 'ne', northwest: 'nw', nw: 'nw',
    southeast: 'se', se: 'se', southwest: 'sw', sw: 'sw',
    'county': 'cr', 'state': 'sr'
  };
  const SUFFIXES = new Set([
    'ave', 'dr', 'st', 'rd', 'ct', 'ln', 'blvd', 'cir', 'pl', 'pkwy',
    'trl', 'hwy', 'ter', 'cv', 'pike', 'way', 'run', 'pass', 'bend',
    'loop', 'xing', 'pt', 'rdg', 'trce'
  ]);

  function stripUnit(street) {
    return String(street || '')
      .replace(/\b(?:apt|apartment|unit|lot|ste|suite|bldg|building|fl|floor)\.?\s*[a-z0-9-]+\b/gi, ' ')
      .replace(/#\s*[a-z0-9-]+/gi, ' ');
  }

  function normStreet(s) {
    const first = stripUnit(String(s || '').split(',')[0]).toLowerCase();
    const collapsed = first
      .replace(/\bcounty\s+(?:road|rd)\b/g, 'cr')
      .replace(/\bstate\s+(?:road|rd|route|rte|highway|hwy)\b/g, 'sr')
      .replace(/[^a-z0-9 ]/g, ' ');
    return collapsed.split(/\s+/).filter(Boolean).map(t => WORDS[t] || t).join(' ');
  }

  function streetCore(norm) {
    return norm.split(' ').filter(t => !SUFFIXES.has(t)).join(' ');
  }

  function sameStreet(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    const ca = streetCore(a), cb = streetCore(b);
    return !!ca && ca === cb;
  }

  function hasHouseNumber(address) {
    return /^\d+[a-zA-Z]?\b/.test(String(address || '').trim());
  }

  function prependHouseNumber(address, rawNum) {
    const num = String(rawNum || '').trim().replace(/^#+/, '').replace(/[^0-9a-zA-Z-]/g, '');
    if (!/^\d+[a-zA-Z-]*$/.test(num)) return null;
    const clean = String(address || '').trim().replace(/^\d+[a-zA-Z-]*\s+/, '');
    return clean ? num + ' ' + clean : num;
  }

  function distanceMeters(lat1, lng1, lat2, lng2) {
    if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return Infinity;
    const R = 6371000;
    const toRad = d => d * Math.PI / 180;
    const dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // Returns the single matching appointment (by normalized street or <= 40m GPS distance),
  // or null if zero or more than one distinct job matches.
  function findMatchingAppt(appts, address, lat, lng, maxMeters) {
    if (!Array.isArray(appts) || !appts.length) return null;
    const limit = maxMeters == null ? 40 : maxMeters;
    const target = hasHouseNumber(address) ? normStreet(address) : '';
    const hits = [];
    for (let i = 0; i < appts.length; i++) {
      const a = appts[i];
      if (!a || !a.job_id || /cancel/i.test(a.status || '')) continue;
      const byAddr = !!target && hasHouseNumber(a.address) && sameStreet(normStreet(a.address), target);
      const dist = (lat != null && lng != null && a.lat != null && a.lng != null)
        ? distanceMeters(Number(lat), Number(lng), Number(a.lat), Number(a.lng))
        : Infinity;
      const byDist = dist <= limit;
      if (byAddr || byDist) hits.push(a);
    }
    const uniqueJobs = new Set(hits.map(a => String(a.job_id)));
    if (uniqueJobs.size !== 1) return null;
    return hits[0];
  }

  // Auto-links job.stJob / job.stAppt / job.customer when exactly one synced appointment matches.
  // Returns the matched appointment or null.
  function autoLink(job, appts, lat, lng) {
    if (!job) return null;
    const match = findMatchingAppt(appts, job.address, lat, lng, 40);
    if (!match) return null;
    job.stJob = String(match.job_id);
    job.stAppt = match.id;
    if (match.customer_name) job.customer = match.customer_name;
    return match;
  }

  root.STSend = {
    normStreet,
    sameStreet,
    hasHouseNumber,
    prependHouseNumber,
    distanceMeters,
    findMatchingAppt,
    autoLink
  };
})(typeof window !== 'undefined' ? window : globalThis);
