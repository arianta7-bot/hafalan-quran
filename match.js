// Pencocokan bacaan: teks hasil pengenal suara dibandingkan dengan teks ayat.
// Harakat, tanda waqaf dan tanda kecil rasm Utsmani dibuang, varian alif/hamzah disamakan.
(function (root) {
  const DROP = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF\u0654\u0655]/g;
  function norm(s) {
    return (s || '')
      .replace(DROP, '')
      .replace(/[\u0671\u0622\u0623\u0625\u0672\u0673]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648')
      .replace(/\u0626/g, '\u064A')
      .replace(/\u0621/g, '')
      .replace(/[^\u0621-\u064A\s]/g, ' ');
  }
  // Kerangka kata: alif dibuang, karena rasm Utsmani sering menulisnya sebagai alif kecil.
  function skel(w) { return norm(w).replace(/\s+/g, '').replace(/\u0627/g, ''); }
  function words(s) { return norm(s).split(/\s+/).filter(Boolean); }
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const c = [i];
      for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = c;
    }
    return p[n];
  }
  function sim(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    if (Math.max(a.length, b.length) <= 2) return 0;
    return 1 - lev(a, b) / Math.max(a.length, b.length);
  }
  function ok2(w, r) {
    if (!w || !r) return false;
    if (w === r) return true;
    const L = Math.max(w.length, r.length);
    if (L <= 2) return false;
    return sim(w, r) >= (L >= 6 ? 0.55 : 0.6);
  }
  // Penjajaran urutan (seperti LCS): kata ayat dipasangkan dengan kata yang terdengar
  // sebanyak mungkin, tanpa terganggu kata lain di depan, di tengah atau di belakangnya.
  // Dua kata terdengar boleh digabung menjadi satu kata ayat, dan sebaliknya.
  function match(ayah, heard) {
    const W = ayah.split(/\s+/).filter(Boolean).map(skel);
    const R = words(heard).map(w => w.replace(/\u0627/g, '')).filter(Boolean);
    const n = W.length, m = R.length;
    const dp = Array.from({ length: n + 1 }, () => new Int16Array(m + 1));
    const bt = Array.from({ length: n + 1 }, () => new Int8Array(m + 1));
    for (let i = 1; i <= n; i++) {
      for (let k = 1; k <= m; k++) {
        let best = dp[i - 1][k], how = 1;
        if (dp[i][k - 1] > best) { best = dp[i][k - 1]; how = 2; }
        if (!W[i - 1] && dp[i - 1][k] + 1 > best) { best = dp[i - 1][k] + 1; how = 6; }
        if (ok2(W[i - 1], R[k - 1]) && dp[i - 1][k - 1] + 1 > best) { best = dp[i - 1][k - 1] + 1; how = 3; }
        if (k > 1 && ok2(W[i - 1], R[k - 2] + R[k - 1]) && dp[i - 1][k - 2] + 1 > best) { best = dp[i - 1][k - 2] + 1; how = 4; }
        if (i > 1 && ok2(W[i - 2] + W[i - 1], R[k - 1]) && dp[i - 2][k - 1] + 2 > best) { best = dp[i - 2][k - 1] + 2; how = 5; }
        dp[i][k] = best; bt[i][k] = how;
      }
    }
    const ok = W.map(w => !w);
    let i = n, k = m;
    while (i > 0 && k > 0) {
      const h = bt[i][k];
      if (h === 1) i--;
      else if (h === 2) k--;
      else if (h === 3) { ok[i - 1] = true; i--; k--; }
      else if (h === 4) { ok[i - 1] = true; i--; k -= 2; }
      else if (h === 5) { ok[i - 1] = ok[i - 2] = true; i -= 2; k--; }
      else if (h === 6) { i--; }
      else break;
    }
    const score = n ? ok.filter(Boolean).length / n : 0;
    return { ok, score };
  }
  // Pencocokan lewat transliterasi Latin, dipakai bila pengenal suara hanya menulis huruf Latin.
  function lskel(w) {
    return (w || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z]/g, '')
      .replace(/kh/g, 'h').replace(/gh/g, 'g')
      .replace(/(th|dh|dz|ts|sy|sh|zh|z)/g, 's')
      .replace(/[qc]/g, 'k').replace(/[pv]/g, 'f')
      .replace(/[aeiou]/g, '')
      .replace(/(.)\1+/g, '$1');
  }
  function matchLatin(ayah, translit, heard) {
    const T = translit.split(/\s+/).filter(Boolean).map(lskel);
    const H = (heard || '').split(/\s+/).map(lskel).join('');
    const okT = T.map(() => false);
    let p = 0;
    for (let i = 0; i < T.length; i++) {
      const w = T[i], L = w.length;
      if (!L) { okT[i] = true; continue; }
      if (L <= 2 && i > 0 && !okT[i - 1]) continue;
      let best = 0, end = -1;
      for (let st = p; st <= Math.min(H.length - 1, p + (L <= 2 ? 2 : L + 6)); st++) {
        for (let len = Math.max(1, L - 1); len <= L + 1; len++) {
          if (st + len > H.length) break;
          const sub = H.substr(st, len);
          const sc = L <= 2 ? (sub === w ? 1 : 0) : sim(w, sub);
          if (sc > best || (sc === best && sc > 0 && st + len < end)) { best = sc; end = st + len; }
        }
      }
      if (best >= 0.65) { okT[i] = true; p = end; }
    }
    const nA = ayah.split(/\s+/).filter(Boolean).length, nT = T.length;
    const ok = Array.from({ length: nA }, () => null);
    okT.forEach((v, i) => { const j = nA === nT ? i : Math.min(nA - 1, Math.floor((i + 0.5) * nA / nT)); ok[j] = (ok[j] || false) || v; });
    for (let j = 0; j < nA; j++) if (ok[j] === null) ok[j] = !!(ok[j - 1] && ok[j + 1]);
    const score = nA ? ok.filter(Boolean).length / nA : 0;
    return { ok, score };
  }

  // Kata hanya dimunculkan berurutan dari awal ayat. Satu kata yang tidak terdengar
  // boleh dilompati bila kata sesudahnya cocok (paling banyak sekitar 1 dari 8 kata).
  function progress(hit, forced) {
    const n = hit.length, vis = hit.map(() => false);
    const on = i => !!hit[i] || (forced && forced.has(i));
    const maxGap = Math.max(1, Math.floor(n / 8));
    let gaps = 0, i = 0;
    for (; i < n; i++) {
      if (on(i)) { vis[i] = true; continue; }
      if (i + 1 < n && on(i + 1) && gaps < maxGap) { gaps++; continue; }
      break;
    }
    return { vis, done: n > 0 && i >= n && vis[n - 1], front: i };
  }
  function hasArabic(s) { return /[\u0621-\u064A]/.test(s || ''); }
  const api = { norm, skel, words, sim, match, matchLatin, lskel, progress, hasArabic };
  if (typeof module !== 'undefined') module.exports = api; else root.Cocok = api;
})(this);
