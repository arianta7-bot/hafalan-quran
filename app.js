{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
let DATA = [];
let S = { n: 67, from: 1, to: 5, tab: 'ulang', idx: 0, hide: 0, goal: 10, k: 1, rep: 3, rate: 1, qari: 'Alafasy_128kbps' };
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
let listening = false, finals = '', partial = '', lastPiece = '', base = 0, R = null, advanceT = 0;
function resetSetor(from) {
  const c = cur(); R = { ok: c.t.split(' ').map(() => false), forced: new Set(), all: false, done: false };
  base = typeof from === 'number' ? from : finals.length; if (typeof from !== 'number') partial = '';
  $('r-heard').textContent = ''; $('r-msg').textContent = ''; $('r-msg').className = 'msg';
  drawSetor();
}
function drawSetor() {
  const c = cur(); pos('r-pos');
  const w = c.t.split(' ');
  $('r-ar').innerHTML = w.map((x, i) => {
    const g = R.ok[i], f = R.forced.has(i);
    return `<span class="w${g ? ' g' : f || R.all ? (R.all && !g ? ' x' : '') : ' h'}">${esc(x)}</span>`;
  }).join(' ') + `<span class="num">﴿${AR(c.a)}﴾</span>`;
  const r = range(); const done = r.filter(x => LS.ok[key(x.a)]).length;
  $('r-bar').style.width = (100 * done / r.length) + '%';
  $('r-prog').textContent = `${done}/${r.length} lancar`;
  $('r-prev').disabled = S.idx === 0; $('r-next').disabled = S.idx === r.length - 1;
  $('r-good').textContent = LS.ok[key(c.a)] ? 'Sudah ditandai lancar' : 'Saya lancar';
}
function heard() {
  const h = (finals.slice(base) + ' ' + partial).trim();
  $('r-heard').textContent = h;
  if (!h || R.done) return;
  const c0 = cur();
  const m = Cocok.hasArabic(lastPiece || h) ? Cocok.match(c0.t, h) : Cocok.matchLatin(c0.t, c0.tl || '', h);
  m.ok.forEach((v, i) => { if (v) R.ok[i] = true; });
  const got = R.ok.filter(Boolean).length, n = R.ok.length;
  if (got === n || (m.score >= 0.85 && m.ok[n - 1])) {
    R.done = true; R.ok = R.ok.map(() => true); const endAt = finals.length;
    const c = cur(); if (!R.forced.size && !R.all) { LS.ok[key(c.a)] = true; save(); }
    mark(c.a, R.forced.size || R.all ? 'dibantu' : 'lancar', R.forced.size);
    $('r-msg').textContent = R.forced.size ? 'Bacaan cocok, dengan bisikan.' : 'Bacaan cocok. Ayat berikutnya menyusul.'; $('r-msg').className = 'msg g';
    drawSetor();
    if (S.idx === range().length - 1) $('l-msg').textContent = 'Rentang ayat selesai. Tekan Kirim laporan.';
    if (listening && S.idx < range().length - 1) { clearTimeout(advanceT); advanceT = setTimeout(() => { S.idx++; resetSetor(endAt); heard(); snap(); }, 1600); }
  } else {
    $('r-msg').textContent = `${got} dari ${n} kata cocok`; $('r-msg').className = 'msg';
    drawSetor();
  }
}
function micState(t) { $('r-mstate').textContent = t; }
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, keep = false;
function setListening(on) {
  listening = on;
  $('r-mic').classList.toggle('on', on);
  $('r-mic').setAttribute('aria-label', on ? 'Berhenti' : 'Mulai setor bacaan');
}
function stopMic() { keep = false; if (rec) try { rec.stop(); } catch (e) {} }
function startMic() {
  if (!SR) { micState('Peramban ini belum punya pengenal suara. Buka halaman ini di Chrome, atau nilai bacaanmu sendiri dengan tombol di bawah.'); return; }
  if (listening || keep) { stopMic(); micState('Mikrofon berhenti. Tekan lagi untuk lanjut.'); return; }
  rec = new SR();
  rec.lang = 'ar-SA'; rec.continuous = true; rec.interimResults = true;
  rec.onresult = e => {
    let int = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) { finals += ' ' + t; lastPiece = t; } else int += t;
    }
    partial = int; if (int) lastPiece = int;
    heard();
  };
  rec.onstart = () => { setListening(true); micState('Mendengarkan… bacalah ayat yang tersembunyi.'); };
  rec.onerror = e => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { keep = false; micState('Izin mikrofon ditolak. Izinkan mikrofon untuk situs ini di pengaturan peramban.'); }
    else if (e.error === 'language-not-supported') { keep = false; micState('Pengenal suara bahasa Arab tidak tersedia di peramban ini.'); }
    else if (e.error === 'network') { micState('Pengenal suara butuh internet. Periksa koneksi lalu coba lagi.'); keep = false; }
  };
  rec.onend = () => {
    if (keep) { try { rec.start(); return; } catch (e) {} }
    setListening(false);
    if (!/ditolak|tidak tersedia|internet/.test($('r-mstate').textContent)) micState('Mikrofon berhenti. Tekan lagi untuk lanjut.');
  };
  keep = true;
  try { rec.start(); } catch (e) { keep = false; micState('Mikrofon tidak bisa dimulai. Coba tekan lagi.'); }
}
function initDict() {
  micState(SR ? 'Tekan tombol mikrofon, lalu baca ayat dari hafalan.' : 'Peramban ini belum punya pengenal suara. Buka halaman ini di Chrome, atau nilai bacaanmu sendiri dengan tombol di bawah.');
}

/* ---------- audio qari ---------- */
const player = new Audio();
let played = 0, playing = false, gapT = 0;
const pad = n => String(n).padStart(3, '0');
function aMsg(t) { $('a-msg').textContent = t; }
function drawAudio() {
  for (const r of [1, 3, 5]) $('a-r' + r).setAttribute('aria-pressed', S.rep === r);
  $('a-s75').setAttribute('aria-pressed', S.rate === 0.75); $('a-s100').setAttribute('aria-pressed', S.rate === 1);
  $('a-qari').value = S.qari;
  $('a-play').textContent = playing ? '❚❚ Jeda' : '▶ Putar ayat';
}
function playCur() {
  clearTimeout(gapT);
  const c = cur();
  player.src = `https://everyayah.com/data/${S.qari}/${pad(S.n)}${pad(c.a)}.mp3`;
  player.playbackRate = S.rate;
  playing = true; drawAudio();
  aMsg(`Memutar ayat ${c.a}, ulangan ${played + 1} dari ${S.rep}`);
  player.play().catch(() => { playing = false; drawAudio(); aMsg('Audio tidak bisa diputar. Periksa koneksi internet lalu tekan Putar lagi.'); });
}
function stopAudio(msg) { clearTimeout(gapT); player.pause(); playing = false; played = 0; drawAudio(); aMsg(msg || ''); }
player.onended = () => {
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
player.onerror = () => { if (playing) stopAudio('Audio ayat ini gagal dimuat. Periksa koneksi internet.'); };

/* ---------- laporan ---------- */
let SES = null;
function newSession() { SES = { start: Date.now(), n: S.n, from: S.from, to: S.to, res: {}, kuis: 0, kuisN: 0, sent: false }; drawReport(); }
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
  $('l-sum').textContent = `${sur().la} ayat ${S.from}–${S.to}: ${m.lancar} lancar sendiri, ${m.dibantu} dibantu, ${m.mandiri} dinilai sendiri, ${m.belum} belum. Kuis benar tanpa petunjuk: ${SES.kuis}.`;
  const url = (window.HAFALAN_CONFIG || {}).laporanUrl;
  $('l-send').disabled = !url;
  if (!url) $('l-msg').textContent = 'Alamat laporan belum diatur.';
}
function sendReport() {
  const url = (window.HAFALAN_CONFIG || {}).laporanUrl; if (!url) return;
  const name = $('r-name').value.trim();
  if (!name) { $('l-msg').textContent = 'Isi nama dulu.'; $('r-name').focus(); return; }
  const m = summary();
  const lbl = { lancar: 'lancar', dibantu: 'dibantu', mandiri: 'dinilai sendiri', belum: 'belum' };
  const body = {
    nama: name, surah: `${S.n}. ${sur().la}`, ayat: `${S.from}-${S.to}`, jumlah: m.n,
    lancar: m.lancar, dibantu: m.dibantu, mandiri: m.mandiri, belum: m.belum, persen: m.persen,
    status: m.lancar === m.n ? '100% lancar' : 'Ada yang belum lancar',
    kuis: SES.kuis, menit: Math.max(1, Math.round((Date.now() - SES.start) / 60000)),
    rincian: m.list.map(x => `${x.a}: ${lbl[x.st]}${x.h ? ' (' + x.h + ' bisikan)' : ''}`).join('; ')
  };
  $('l-send').disabled = true; $('l-msg').textContent = 'Mengirim…';
  fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
    .then(() => { SES.sent = true; $('l-msg').textContent = 'Laporan terkirim ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + '.'; })
    .catch(() => { $('l-msg').textContent = 'Gagal mengirim. Periksa internet lalu coba lagi.'; })
    .finally(() => { $('l-send').disabled = false; });
}

/* ---------- umum ---------- */
function tab(t) {
  S.tab = t;
  for (const x of ['ulang', 'susun', 'setor']) { $('tab-' + x).setAttribute('aria-selected', x === t); $('p-' + x).hidden = x !== t; }
  if (t !== 'setor') stopMic();
  if (t !== 'ulang') stopAudio();
  draw(); snap();
}
function draw() {
  if (S.tab === 'ulang') drawUlang();
  if (S.tab === 'susun') newQuiz();
  if (S.tab === 'setor') resetSetor();
}
function move(d) { if (S.tab === 'ulang' && playing) stopAudio(); const n = range().length; S.idx = Math.min(Math.max(0, S.idx + d), n - 1); peek = 0; draw(); snap(); }
function snap() { hot && hot.snapshot && hot.snapshot(() => S); }
function onRange() { clampRange(); S.idx = 0; save(); newSession(); draw(); snap(); }

$('surah').onchange = () => { S.n = +$('surah').value; S.from = 1; S.to = Math.min(sur().v.length, 5); onRange(); };
$('from').onchange = () => { S.from = +$('from').value; if (S.to < S.from) S.to = S.from; onRange(); };
$('to').onchange = () => { S.to = +$('to').value; onRange(); };
for (const x of ['ulang', 'susun', 'setor']) $('tab-' + x).onclick = () => tab(x);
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
$('r-hint').onclick = () => { const i = R.ok.findIndex((v, i) => !v && !R.forced.has(i)); if (i >= 0) { R.forced.add(i); drawSetor(); } };
$('r-show').onclick = () => { R.all = true; drawSetor(); };
$('l-send').onclick = sendReport;
$('r-name').onchange = () => { try { localStorage.setItem('hafalan.nama', $('r-name').value.trim()); } catch (e) {} };
$('r-good').onclick = () => { const c = cur(); mark(c.a, R.done && !R.all && !R.forced.size ? 'lancar' : (R.forced.size || R.all ? 'dibantu' : 'mandiri'), R.forced.size); LS.ok[key(c.a)] = true; save(); R.all = true; R.ok = R.ok.map(() => true); drawSetor(); if (S.idx < range().length - 1) setTimeout(() => move(1), 700); };
$('r-again').onclick = () => { delete LS.ok[key(cur().a)]; save(); mark(cur().a, 'belum'); resetSetor(); };
addEventListener('keydown', e => {
  if (/INPUT|SELECT/.test(e.target.tagName)) return;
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
