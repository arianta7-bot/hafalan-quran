{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
let DATA = [];
let S = { n: 67, from: 1, to: 5, tab: 'ulang', idx: 0, hide: 0, goal: 10, k: 1, rep: 3, rate: 1, qari: 'Alafasy_128kbps', gn: 3, gsc: 'surah' };
const counts = {};
let LS = {};
try { LS = JSON.parse(localStorage.getItem('hafalan.v1') || '{}'); } catch (e) { LS = {}; }
LS.ok = LS.ok || {};
const save = () => { try { localStorage.setItem('hafalan.v1', JSON.stringify({ ok: LS.ok, last: { n: S.n, from: S.from, to: S.to } })); } catch (e) {} };
const hot = window.claude && window.claude.hot;

const sur = () => DATA.find(s => s.n === S.n);
const range = () => { const s = sur(); const out = []; for (let a = S.from; a <= S.to; a++) out.push({ a, t: s.v[a - 1][0], tr: s.v[a - 1][1], tl: s.v[a - 1][2] }); return out; };
const cur = () => range()[S.idx];
const key = a => S.n + ':' + a;

function clampRange() {
  const max = sur().v.length;
  S.from = Math.min(Math.max(1, S.from | 0 || 1), max);
  S.to = Math.min(Math.max(S.from, S.to | 0 || S.from), max);
  S.idx = Math.min(Math.max(0, S.idx), S.to - S.from);
  $('from').max = max; $('to').max = max;
  $('from').value = S.from; $('to').value = S.to;
}

function fillSurah() {
  const g = j => DATA.filter(s => s.juz === j).map(s => `<option value="${s.n}">${s.n}. ${esc(s.la)} (${esc(s.ar)}), ${s.v.length} ayat</option>`).join('');
  $('surah').innerHTML = `<optgroup label="Juz 29">${g(29)}</optgroup><optgroup label="Juz 30">${g(30)}</optgroup>`;
  $('surah').value = S.n;
}

function pos(el) {
  const r = range(), s = sur();
  $(el).textContent = `${s.la} ayat ${r[S.idx].a} · ${S.idx + 1} dari ${r.length}`;
}

/* ---------- Baca berulang ---------- */
let peek = 0;
function drawUlang() {
  const c = cur(); pos('u-pos');
  const w = c.t.split(' ');
  const shown = i => peek || S.hide === 0 || (S.hide === 1 && i < Math.ceil(w.length / 2)) || (S.hide === 2 && i === 0);
  $('u-ar').innerHTML = w.map((x, i) => `<span class="w${shown(i) ? '' : ' h'}">${esc(x)}</span>`).join(' ') + `<span class="num">﴿${AR(c.a)}﴾</span>`;
  $('u-tr').textContent = c.tr;
  for (let i = 0; i < 4; i++) $('u-h' + i).setAttribute('aria-pressed', S.hide === i);
  for (const g of [5, 10, 20]) $('g' + g).setAttribute('aria-pressed', S.goal === g);
  const n = counts[key(c.a)] || 0;
  $('u-count').textContent = n; $('u-goal').textContent = S.goal;
  $('u-plus').textContent = n >= S.goal ? 'Target tercapai, lanjut ayat' : 'Sudah baca 1 kali';
  drawAudio();
  $('u-prev').disabled = S.idx === 0; $('u-next').disabled = S.idx === range().length - 1;
}

/* ---------- Susun kata ---------- */
let Q = null, score = 0;
function newQuiz() {
  const r = range().slice(S.idx, S.idx + S.k);
  const toks = r.flatMap(x => x.t.split(' '));
  let order = toks.map((_, i) => i);
  for (let t = 0; t < 8; t++) {
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (order.length < 2 || order.some((v, i) => toks[v] !== toks[i])) break;
  }
  Q = { toks, pool: order, ans: [], hint: false, done: false, ayat: r };
  $('s-msg').textContent = ''; $('s-msg').className = 'msg';
  drawSusun();
}
function drawSusun() {
  const r = range(); const last = Math.min(S.idx + S.k, r.length) - 1;
  $('s-pos').textContent = `${sur().la} ayat ${r[S.idx].a}${last > S.idx ? '–' + r[last].a : ''} · soal ${Math.floor(S.idx / S.k) + 1} dari ${Math.ceil(r.length / S.k)}`;
  $('s-tr').textContent = Q.ayat.map(x => x.tr).join(' ');
  const checked = Q.ans.length === Q.toks.length;
  $('s-ans').innerHTML = Q.ans.map((t, i) => `<button class="cw${checked || Q.done ? (Q.toks[t] === Q.toks[i] ? ' g' : ' x') : ''}" data-i="${i}">${esc(Q.toks[t])}</button>`).join('') || '<span style="direction:ltr;color:var(--soft);font-size:14px;align-self:center">Ketuk kata di bawah sesuai urutan ayat</span>';
  $('s-pool').innerHTML = Q.pool.map((t, i) => `<button class="cw" data-i="${i}">${esc(Q.toks[t])}</button>`).join('');
  for (const k of [1, 2, 3]) $('s-n' + k).setAttribute('aria-pressed', S.k === k);
  $('s-score').textContent = score;
  $('s-undo').disabled = !Q.ans.length || Q.done;
  $('s-hint').disabled = Q.done;
}
function check() {
  const right = Q.ans.filter((t, i) => Q.toks[t] === Q.toks[i]).length;
  const m = $('s-msg');
  if (Q.ans.length === Q.toks.length && right === Q.toks.length) {
    Q.done = true; if (!Q.hint) { score++; if (SES) SES.kuis++; drawReport(); }
    m.textContent = Q.hint ? 'Urutannya benar (dengan petunjuk).' : 'Urutannya benar!'; m.className = 'msg g';
  } else {
    m.textContent = `${right} dari ${Q.toks.length} kata sudah di tempat yang benar.`; m.className = 'msg x';
  }
  drawSusun();
}
function hint() {
  let p = 0; while (p < Q.ans.length && Q.toks[Q.ans[p]] === Q.toks[p]) p++;
  Q.pool.push(...Q.ans.splice(p));
  const need = Q.toks[p]; const j = Q.pool.findIndex(t => Q.toks[t] === need);
  if (j >= 0) Q.ans.push(Q.pool.splice(j, 1)[0]);
  Q.hint = true; $('s-msg').textContent = ''; $('s-msg').className = 'msg';
  if (Q.ans.length === Q.toks.length) check(); else drawSusun();
}

/* ---------- Setor bacaan ---------- */
let listening = false, finals = '', partial = '', lastPiece = '', base = 0, R = null, advanceT = 0, muteUntil = 0;
const newR = t => ({ hit: t.split(' ').map(() => false), vis: t.split(' ').map(() => false), forced: new Set(), all: false, done: false });
function freshListen() { base = finals.length; partial = ''; lastPiece = ''; }
function resetSetor() {
  R = newR(cur().t); freshListen();
  $('r-heard').textContent = ''; $('r-msg').textContent = ''; $('r-msg').className = 'msg';
  drawSetor();
}
function wordsHtml(t, st, a) {
  return t.split(' ').map((x, i) => {
    const f = st.forced.has(i), g = st.done || st.vis[i];
    const cls = f ? '' : g ? ' g' : st.all ? ' x' : ' h';
    return `<span class="w${cls}">${esc(x)}</span>`;
  }).join(' ') + `<span class="num">﴿${AR(a)}﴾</span>`;
}
// Cocokkan teks yang terdengar dengan satu ayat; hasilnya hanya menambah kata yang cocok.
function judge(st, ay, h) {
  const m = Cocok.hasArabic(lastPiece || h) ? Cocok.match(ay.t, h) : Cocok.matchLatin(ay.t, ay.tl || '', h);
  m.ok.forEach((v, i) => { if (v) st.hit[i] = true; });
  const p = Cocok.progress(st.hit, st.forced);
  st.vis = p.vis;
  if (p.done) st.done = true;
  return st.vis.filter(Boolean).length;
}
function drawSetor() {
  const c = cur(); pos('r-pos');
  $('r-ar').innerHTML = wordsHtml(c.t, R, c.a);
  const r = range(); const done = r.filter(x => LS.ok[key(x.a)]).length;
  $('r-bar').style.width = (100 * done / r.length) + '%';
  $('r-prog').textContent = `${done}/${r.length} lancar`;
  $('r-prev').disabled = S.idx === 0; $('r-next').disabled = S.idx === r.length - 1;
  $('r-good').textContent = LS.ok[key(c.a)] ? 'Sudah ditandai lancar' : 'Saya lancar';
}
function heard() {
  if (S.tab === 'sambung') return heardG();
  const h = (finals.slice(base) + ' ' + partial).trim();
  $('r-heard').textContent = h;
  if (!h || R.done) return;
  const c = cur();
  const got = judge(R, c, h), n = R.hit.length;
  if (R.done) {
    if (!R.forced.size && !R.all) { LS.ok[key(c.a)] = true; save(); }
    mark(c.a, R.forced.size || R.all ? 'dibantu' : 'lancar', R.forced.size);
    $('r-msg').textContent = R.forced.size ? 'Bacaan cocok, dengan bisikan.' : 'Bacaan cocok. Lanjutkan ayat berikutnya.'; $('r-msg').className = 'msg g';
    drawSetor();
    if (S.idx === range().length - 1) $('l-msg').textContent = 'Rentang ayat selesai. Tekan Kirim laporan.';
    if (listening && S.idx < range().length - 1) { clearTimeout(advanceT); advanceT = setTimeout(() => { S.idx++; resetSetor(); flushMic(); snap(); }, 900); }
  } else {
    $('r-msg').textContent = `${got} dari ${n} kata sudah muncul`; $('r-msg').className = 'msg';
    drawSetor();
  }
}
function micState(t) { $('r-mstate').textContent = t; $('g-mstate').textContent = t; }
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
// keep = peserta ingin mikrofon menyala. Tombol mengikuti keep, bukan kabar dari browser,
// karena sebagian browser (misalnya browser TV) tidak selalu mengirim kabar "selesai".
let rec = null, keep = false, restartT = 0;
function setListening(on) {
  listening = on;
  for (const id of ['r-mic', 'g-mic']) { $(id).classList.toggle('on', on); $(id).setAttribute('aria-label', on ? 'Berhenti' : 'Mulai mikrofon'); }
}
function kill() { const r = rec; rec = null; clearTimeout(restartT); if (r) { try { r.abort(); } catch (e) { try { r.stop(); } catch (e2) {} } } }
function failMic(t) { keep = false; kill(); setListening(false); micState(t); }
function begin() {
  const r = new SR();
  r.lang = 'ar-SA'; r.continuous = true; r.interimResults = true;
  r.onresult = e => {
    if (r !== rec || Date.now() < muteUntil) return;
    let int = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) { finals += ' ' + t; lastPiece = t; } else int += t;
    }
    partial = int; if (int) lastPiece = int;
    heard();
  };
  r.onstart = () => { if (r === rec) micState('Mendengarkan… bacalah ayat yang tersembunyi.'); };
  r.onerror = e => {
    if (r !== rec) return;
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') failMic('Izin mikrofon ditolak. Izinkan mikrofon untuk situs ini di pengaturan peramban.');
    else if (e.error === 'language-not-supported') failMic('Pengenal suara bahasa Arab tidak tersedia di peramban ini.');
    else if (e.error === 'network') failMic('Pengenal suara butuh internet. Periksa koneksi lalu coba lagi.');
  };
  r.onend = () => { if (r === rec && keep) restartSoon(); };
  rec = r;
  try { r.start(); } catch (e) { restartSoon(800); }
}
function restartSoon(ms) { clearTimeout(restartT); restartT = setTimeout(() => { if (keep) { kill(); begin(); } }, ms || 250); }
function stopMic() { keep = false; kill(); setListening(false); }
// Mulai sesi pengenal suara yang baru, supaya sisa bacaan ayat sebelumnya tidak ikut dicocokkan.
function flushMic() { muteUntil = Date.now() + 400; freshListen(); if (keep) { kill(); restartSoon(150); } }
function ensureMic() { if (!keep) startMic(); }
function startMic() {
  if (!SR) { micState(noMicText()); return; }
  if (keep) { stopMic(); micState('Mikrofon berhenti. Tekan lagi untuk lanjut.'); return; }
  keep = true; setListening(true); micState('Menyalakan mikrofon…');
  begin();
}
const isTV = /\btv\b/.test(document.documentElement.className);
function noMicText() {
  return isTV ? 'Browser TV ini tidak punya pengenal suara. Untuk setor dan sambung ayat, buka halaman di Chrome HP atau laptop, lalu tampilkan layarnya ke TV.'
    : 'Peramban ini belum punya pengenal suara. Buka halaman ini di Chrome, atau nilai bacaanmu sendiri dengan tombol di bawah.';
}
function initDict() {
  micState(SR ? 'Tekan tombol mikrofon, lalu baca ayat dari hafalan.' : noMicText());
}

/* ---------- audio qari ---------- */
const player = new Audio();
let played = 0, playing = false, gapT = 0, audioMode = 'ulang';
const pad = n => String(n).padStart(3, '0');
function aMsg(t) { $('a-msg').textContent = t; }
function drawAudio() {
  for (const r of [1, 3, 5]) $('a-r' + r).setAttribute('aria-pressed', S.rep === r);
  $('a-s75').setAttribute('aria-pressed', S.rate === 0.75); $('a-s100').setAttribute('aria-pressed', S.rate === 1);
  $('a-qari').value = S.qari;
  $('a-play').textContent = playing ? '❚❚ Jeda' : '▶ Putar ayat';
}
function playCur() {
  clearTimeout(gapT); audioMode = 'ulang';
  const c = cur();
  player.src = `https://everyayah.com/data/${S.qari}/${pad(S.n)}${pad(c.a)}.mp3`;
  player.playbackRate = S.rate;
  playing = true; drawAudio();
  aMsg(`Memutar ayat ${c.a}, ulangan ${played + 1} dari ${S.rep}`);
  player.play().catch(() => { playing = false; drawAudio(); aMsg('Audio tidak bisa diputar. Periksa koneksi internet lalu tekan Putar lagi.'); });
}
function stopAudio(msg) { clearTimeout(gapT); player.pause(); playing = false; played = 0; drawAudio(); aMsg(msg || ''); }
player.onended = () => {
  if (audioMode === 'sambung') return afterCue();
  if (!playing) return;
  played++;
  const gap = $('a-gap').checked ? Math.max(1500, (player.duration || 3) * 1000 / S.rate + 500) : 300;
  if (played < S.rep) { aMsg('Giliranmu menirukan…'); gapT = setTimeout(playCur, gap); return; }
  played = 0;
  if ($('a-auto').checked && S.idx < range().length - 1) {
    aMsg('Giliranmu menirukan…');
    gapT = setTimeout(() => { S.idx++; peek = 0; drawUlang(); snap(); playCur(); }, gap);
  } else { playing = false; drawAudio(); aMsg('Selesai. Tekan Putar untuk mendengar lagi.'); }
};
player.onerror = () => { if (audioMode === 'sambung') { gMsg('Audio qari gagal dimuat. Periksa koneksi internet lalu tekan Dengar lagi.'); return; } if (playing) stopAudio('Audio ayat ini gagal dimuat. Periksa koneksi internet.'); };

/* ---------- laporan ---------- */
let SES = null;
function newSession() { SES = { start: Date.now(), n: S.n, from: S.from, to: S.to, res: {}, kuis: 0, kuisN: 0, sambung: [], sent: false }; drawReport(); }
function mark(a, st, hints) {
  const old = SES.res[a];
  if (old && old.st === 'lancar' && st !== 'belum') return;
  SES.res[a] = { st, h: hints || 0 }; SES.sent = false; drawReport();
}
function summary() {
  const r = range(); const list = r.map(x => ({ a: x.a, ...(SES.res[x.a] || { st: 'belum', h: 0 }) }));
  const c = k => list.filter(x => x.st === k).length;
  const lancar = c('lancar');
  return { list, lancar, dibantu: c('dibantu'), mandiri: c('mandiri'), belum: c('belum'), n: list.length, persen: Math.round(100 * lancar / list.length) };
}
function drawReport() {
  if (!SES || !$('l-sum')) return;
  const m = summary();
  $('l-sum').textContent = `${sur().la} ayat ${S.from}–${S.to}: ${m.lancar} lancar sendiri, ${m.dibantu} dibantu, ${m.mandiri} dinilai sendiri, ${m.belum} belum. Kuis benar tanpa petunjuk: ${SES.kuis}.` + (SES.sambung.length ? ` Sambung ayat: ${SES.sambung.length} permainan, ${SES.sambung.reduce((a, x) => a + x.lancar, 0)} dari ${SES.sambung.reduce((a, x) => a + x.n, 0)} ayat lancar.` : '');
  const url = (window.HAFALAN_CONFIG || {}).laporanUrl;
  $('l-send').disabled = !url;
  if (!url) $('l-msg').textContent = 'Alamat laporan belum diatur.';
}
function sendReport() {
  const url = (window.HAFALAN_CONFIG || {}).laporanUrl; if (!url) return;
  const name = $('r-name').value.trim();
  if (!name) { $('l-msg').textContent = 'Isi nama dulu.'; $('r-name').focus(); return; }
  let m = summary();
  const lbl = { lancar: 'lancar', dibantu: 'dibantu', mandiri: 'dinilai sendiri', belum: 'belum' };
  const onlyGame = !Object.keys(SES.res).length && SES.sambung.length;
  const sum = k => SES.sambung.reduce((a, x) => a + x[k], 0);
  if (onlyGame) m = { ...m, n: sum('n'), lancar: sum('lancar'), dibantu: sum('dibantu'), mandiri: 0, belum: sum('belum'), list: [] };
  if (onlyGame) m.persen = Math.round(100 * m.lancar / m.n);
  const body = {
    nama: name, surah: onlyGame ? [...new Set(SES.sambung.map(x => x.la))].join(', ') : `${S.n}. ${sur().la}`, ayat: onlyGame ? 'sambung ayat' : `${S.from}-${S.to}`, jumlah: m.n,
    lancar: m.lancar, dibantu: m.dibantu, mandiri: m.mandiri, belum: m.belum, persen: m.persen,
    status: m.lancar === m.n ? '100% lancar' : 'Ada yang belum lancar',
    kuis: SES.kuis, menit: Math.max(1, Math.round((Date.now() - SES.start) / 60000)),
    rincian: m.list.map(x => `${x.a}: ${lbl[x.st]}${x.h ? ' (' + x.h + ' bisikan)' : ''}`).join('; ') +
      (SES.sambung.length ? ' | Sambung ayat: ' + SES.sambung.map(x => `${x.la} ${x.k}→${x.n} ayat: ${x.lancar} lancar, ${x.dibantu} dibantu, ${x.belum} terlewat${x.early ? ' (berhenti di tengah)' : ''}`).join('; ') : '')
  };
  $('l-send').disabled = true; $('l-msg').textContent = 'Mengirim…';
  fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
    .then(() => { SES.sent = true; $('l-msg').textContent = 'Laporan terkirim ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + '.'; })
    .catch(() => { $('l-msg').textContent = 'Gagal mengirim. Periksa internet lalu coba lagi.'; })
    .finally(() => { $('l-send').disabled = false; });
}

/* ---------- Sambung ayat ---------- */
let G = null, points = 0;
function gMsg(t, cls) { $('g-msg').textContent = t; $('g-msg').className = 'msg' + (cls ? ' ' + cls : ''); }
function pickGame() {
  let pool = S.gsc === 'surah' ? [sur()] : DATA.filter(x => x.juz === (S.gsc === 'juz29' ? 29 : 30));
  pool = pool.filter(x => x.v.length > 1);
  const total = pool.reduce((a, x) => a + x.v.length - 1, 0);
  let r = Math.floor(Math.random() * total), s = pool[0];
  for (const x of pool) { if (r < x.v.length - 1) { s = x; break; } r -= x.v.length - 1; }
  const k = 1 + Math.floor(Math.random() * (s.v.length - 1));
  const last = S.gn ? Math.min(s.v.length, k + S.gn) : s.v.length;
  const targets = []; for (let a = k + 1; a <= last; a++) targets.push(a);
  return { s, k, targets, ti: 0, res: [], R: newR(s.v[k][0]), phase: 'listen', t0: Date.now() };
}
const gAyah = (a) => ({ a, t: G.s.v[a - 1][0], tl: G.s.v[a - 1][2] });
function drawGame() {
  for (const v of [1, 3, 0]) $('g-n' + v).setAttribute('aria-pressed', S.gn === v);
  for (const v of ['surah', 'juz29', 'juz30']) $('g-' + v).setAttribute('aria-pressed', S.gsc === v);
  $('g-surah').textContent = sur().la;
  $('g-points').textContent = points;
  const live = G && G.phase !== 'end';
  $('g-play').hidden = !G; $('g-hint').disabled = !live || G.phase !== 'recite'; $('g-skip').disabled = !live || G.phase !== 'recite'; $('g-stop').disabled = !live;
  if (!G) {
    $('g-pos').textContent = 'Tekan Mulai, dengarkan qari, lalu sambung ayat berikutnya dari hafalan.';
    $('g-cue').innerHTML = ''; $('g-ar').innerHTML = ''; $('g-done').innerHTML = ''; $('g-tlabel').textContent = '';
    return;
  }
  const n = G.targets.length;
  $('g-pos').textContent = `${G.s.la}: qari membaca ayat ${G.k}, kamu sambung ${n === 1 ? 'ayat ' + G.targets[0] : 'ayat ' + G.targets[0] + '–' + G.targets[n - 1]}`;
  $('g-cue').innerHTML = esc(G.s.v[G.k - 1][0]) + `<span class="num">﴿${AR(G.k)}﴾</span>`;
  const lbl = { lancar: 'lancar', dibantu: 'dibantu', belum: 'terlewat' };
  $('g-done').innerHTML = G.res.map(x => `<li class="${x.st === 'lancar' ? 'g' : x.st === 'belum' ? 'x' : ''}">Ayat ${x.a}: ${lbl[x.st]}${x.h ? ' (' + x.h + ' bisikan)' : ''}</li>`).join('');
  if (G.phase === 'end') { $('g-ar').innerHTML = ''; $('g-tlabel').textContent = ''; return; }
  const a = G.targets[G.ti];
  $('g-tlabel').textContent = G.phase === 'listen' ? 'Dengarkan qari…' : `Giliranmu: ayat ${a} (${G.ti + 1} dari ${n})`;
  $('g-ar').innerHTML = G.phase === 'listen' ? '' : wordsHtml(gAyah(a).t, G.R, a);
}
function playCue() {
  if (!G) return;
  stopMic(); clearTimeout(advanceT);
  audioMode = 'sambung'; G.phase = 'listen'; drawGame();
  player.src = `https://everyayah.com/data/${S.qari}/${pad(G.s.n)}${pad(G.k)}.mp3`;
  player.playbackRate = 1;
  gMsg('Qari membaca ayat ' + G.k + '…');
  player.play().catch(() => gMsg('Audio tidak bisa diputar. Tekan Dengar lagi.'));
}
function afterCue() {
  if (!G || G.phase === 'end') return;
  G.phase = 'recite'; G.R = newR(gAyah(G.targets[G.ti]).t); freshListen();
  gMsg('Giliranmu. Sambung dengan ayat ' + G.targets[G.ti] + '.');
  drawGame(); ensureMic(); setTimeout(flushMic, 50);
}
function startGame() { clearTimeout(advanceT); G = pickGame(); $('g-heard').textContent = ''; playCue(); }
function nextTarget(st, hints) {
  const a = G.targets[G.ti];
  G.res.push({ a, st, h: hints || 0 });
  points += st === 'lancar' ? 10 : st === 'dibantu' ? 5 : 0;
  if (G.ti < G.targets.length - 1) {
    G.R.done = true; G.R.all = st === 'belum'; drawGame();
    clearTimeout(advanceT);
    advanceT = setTimeout(() => { G.ti++; G.R = newR(gAyah(G.targets[G.ti]).t); $('g-heard').textContent = ''; flushMic(); drawGame(); gMsg('Lanjutkan ayat ' + G.targets[G.ti] + '.'); }, 900);
  } else endGame(false);
}
function endGame(early) {
  if (!G) return;
  clearTimeout(advanceT); stopMic();
  if (early && G.phase === 'recite') { for (let i = G.ti; i < G.targets.length; i++) if (!G.res.find(x => x.a === G.targets[i])) G.res.push({ a: G.targets[i], st: 'belum', h: 0, stop: true }); }
  G.phase = 'end';
  const c = k => G.res.filter(x => x.st === k).length;
  const lancar = c('lancar'), n = G.targets.length;
  gMsg(lancar === n ? `MasyaAllah, ${n} ayat tersambung lancar!` : `${lancar} dari ${n} ayat lancar, ${c('dibantu')} dibantu, ${c('belum')} terlewat.`, lancar === n ? 'g' : '');
  if (SES) { SES.sambung.push({ s: G.s.n, la: G.s.la, k: G.k, n, lancar, dibantu: c('dibantu'), belum: c('belum'), early: !!early }); drawReport(); }
  drawGame();
}
function heardG() {
  const h = (finals.slice(base) + ' ' + partial).trim();
  $('g-heard').textContent = h;
  if (!G || G.phase !== 'recite' || !h || G.R.done) return;
  const ay = gAyah(G.targets[G.ti]);
  judge(G.R, ay, h);
  if (G.R.done) { gMsg(G.R.forced.size ? 'Cocok, dengan bisikan.' : 'Benar!', 'g'); nextTarget(G.R.forced.size ? 'dibantu' : 'lancar', G.R.forced.size); }
  else drawGame();
}

/* ---------- umum ---------- */
function tab(t) {
  S.tab = t; clearTimeout(advanceT);
  for (const x of ['ulang', 'susun', 'setor', 'sambung']) { $('tab-' + x).setAttribute('aria-selected', x === t); $('p-' + x).hidden = x !== t; }
  if (t !== 'setor' && t !== 'sambung') stopMic();
  stopAudio(); audioMode = 'ulang';
  draw(); snap();
}
function draw() {
  if (S.tab === 'ulang') drawUlang();
  if (S.tab === 'susun') newQuiz();
  if (S.tab === 'setor') resetSetor();
  if (S.tab === 'sambung') drawGame();
}
function move(d) { if (S.tab === 'ulang' && playing) stopAudio(); if (S.tab === 'setor') setTimeout(flushMic, 0); const n = range().length; S.idx = Math.min(Math.max(0, S.idx + d), n - 1); peek = 0; draw(); snap(); }
function snap() { hot && hot.snapshot && hot.snapshot(() => S); }
function onRange() { clampRange(); S.idx = 0; save(); newSession(); draw(); snap(); }

$('surah').onchange = () => { S.n = +$('surah').value; S.from = 1; S.to = Math.min(sur().v.length, 5); onRange(); };
$('from').onchange = () => { S.from = +$('from').value; if (S.to < S.from) S.to = S.from; onRange(); };
$('to').onchange = () => { S.to = +$('to').value; onRange(); };
for (const x of ['ulang', 'susun', 'setor', 'sambung']) $('tab-' + x).onclick = () => tab(x);
$('u-prev').onclick = () => move(-1); $('u-next').onclick = () => move(1);
for (let i = 0; i < 4; i++) $('u-h' + i).onclick = () => { S.hide = i; drawUlang(); snap(); };
for (const g of [5, 10, 20]) $('g' + g).onclick = () => { S.goal = g; drawUlang(); snap(); };
$('u-peek').onclick = () => { peek = 1; drawUlang(); setTimeout(() => { peek = 0; if (S.tab === 'ulang') drawUlang(); }, 3000); };
$('u-plus').onclick = () => {
  const k = key(cur().a); const n = counts[k] || 0;
  if (n >= S.goal) { if (S.idx < range().length - 1) move(1); return; }
  counts[k] = n + 1; drawUlang();
};
$('u-reset').onclick = () => { counts[key(cur().a)] = 0; drawUlang(); };

$('s-pool').onclick = e => { const b = e.target.closest('.cw'); if (!b || Q.done) return; Q.ans.push(Q.pool.splice(+b.dataset.i, 1)[0]); $('s-msg').textContent = ''; $('s-msg').className = 'msg'; if (Q.ans.length === Q.toks.length) check(); else drawSusun(); };
$('s-ans').onclick = e => { const b = e.target.closest('.cw'); if (!b || Q.done) return; Q.pool.push(...Q.ans.splice(+b.dataset.i, 1)); $('s-msg').textContent = ''; $('s-msg').className = 'msg'; drawSusun(); };
$('s-undo').onclick = () => { if (Q.ans.length) { Q.pool.push(Q.ans.pop()); $('s-msg').textContent = ''; $('s-msg').className = 'msg'; drawSusun(); } };
$('s-shuf').onclick = () => newQuiz();
$('s-check').onclick = () => check();
$('s-hint').onclick = () => hint();
$('s-next').onclick = () => { const n = range().length; S.idx = S.idx + S.k < n ? S.idx + S.k : 0; newQuiz(); snap(); };
for (const k of [1, 2, 3]) $('s-n' + k).onclick = () => { S.k = k; newQuiz(); snap(); };

$('r-mic').onclick = startMic;
$('r-prev').onclick = () => move(-1); $('r-next').onclick = () => move(1);
$('r-hint').onclick = () => { const i = R.vis.findIndex((v, i) => !v && !R.forced.has(i)); if (i >= 0) { R.forced.add(i); const p = Cocok.progress(R.hit, R.forced); R.vis = p.vis; drawSetor(); } };
$('r-show').onclick = () => { R.all = true; drawSetor(); };
$('l-send').onclick = sendReport;
$('r-name').onchange = () => { try { localStorage.setItem('hafalan.nama', $('r-name').value.trim()); } catch (e) {} };
$('r-good').onclick = () => { const c = cur(); mark(c.a, R.done && !R.all && !R.forced.size ? 'lancar' : (R.forced.size || R.all ? 'dibantu' : 'mandiri'), R.forced.size); LS.ok[key(c.a)] = true; save(); R.all = true; R.done = true; drawSetor(); if (S.idx < range().length - 1) setTimeout(() => { move(1); flushMic(); }, 700); };
$('r-again').onclick = () => { delete LS.ok[key(cur().a)]; save(); mark(cur().a, 'belum'); resetSetor(); flushMic(); };
addEventListener('keydown', e => {
  if (/^(INPUT|SELECT|BUTTON|A|TEXTAREA)$/.test(e.target.tagName)) return;
  if (S.tab === 'susun') return;
  if (e.key === 'ArrowLeft') move(1);
  if (e.key === 'ArrowRight') move(-1);
});

$('a-play').onclick = () => { if (playing) { stopAudio('Dijeda.'); return; } played = 0; playCur(); };
$('a-stop').onclick = () => stopAudio();
for (const r of [1, 3, 5]) $('a-r' + r).onclick = () => { S.rep = r; drawAudio(); snap(); };
$('a-s75').onclick = () => { S.rate = 0.75; player.playbackRate = 0.75; drawAudio(); snap(); };
$('a-s100').onclick = () => { S.rate = 1; player.playbackRate = 1; drawAudio(); snap(); };
$('a-qari').onchange = () => { S.qari = $('a-qari').value; if (playing) { played = 0; playCur(); } snap(); };
$('g-start').onclick = startGame;
$('g-play').onclick = playCue;
$('g-mic').onclick = () => { if (G && G.phase === 'recite') startMic(); };
$('g-hint').onclick = () => { if (!G || G.phase !== 'recite') return; const R2 = G.R; const i = R2.vis.findIndex((v, i) => !v && !R2.forced.has(i)); if (i >= 0) { R2.forced.add(i); const p = Cocok.progress(R2.hit, R2.forced); R2.vis = p.vis; if (p.done) { R2.done = true; nextTarget('dibantu', R2.forced.size); } else drawGame(); } };
$('g-skip').onclick = () => { if (G && G.phase === 'recite') { gMsg('Ayat ' + G.targets[G.ti] + ' dilewati.', 'x'); nextTarget('belum'); } };
$('g-stop').onclick = () => endGame(true);
for (const v of [1, 3, 0]) $('g-n' + v).onclick = () => { S.gn = v; drawGame(); snap(); };
for (const v of ['surah', 'juz29', 'juz30']) $('g-' + v).onclick = () => { S.gsc = v; drawGame(); snap(); };
function start(d) {
  d = d || {};
  if (LS.last && !d.n) Object.assign(S, LS.last);
  if (d && d.n) Object.assign(S, d);
  fillSurah(); clampRange(); newSession();
  try { $('r-name').value = localStorage.getItem('hafalan.nama') || ''; } catch (e) {}
  $('loading').hidden = true;
  tab(S.tab);
  initDict();
}
fetch('data.json').then(r => r.json()).then(j => {
  DATA = j;
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
}).catch(() => { $('loading').textContent = 'Teks ayat gagal dimuat. Coba muat ulang halaman.'; });
}
