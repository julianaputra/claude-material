// Menggabungkan materi topik (markdown) menjadi topik.js untuk peta belajar.
// Pakai:  node scripts/build-topics.mjs <folder-sertifikasi> [folder-topik]
// Contoh: node scripts/build-topics.mjs cca-f
//   membaca cca-f/topik/**/*.md dan id topik dari cca-f/mindmap.html,
//   memeriksa strukturnya, lalu menulis cca-f/topik.js.
// Jika ada file yang tidak valid, tidak ada yang ditulis dan exit code 1.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const [certDir, topicsArg] = process.argv.slice(2);
if (!certDir) { console.error('Pakai: node scripts/build-topics.mjs <folder-sertifikasi> [folder-topik]'); process.exit(2); }
const topicsDir = topicsArg || join(certDir, 'topik');

// ---- id dan judul topik dari peta ----
function mapTopics(htmlPath) {
  const html = readFileSync(htmlPath, 'utf8');
  const s = html.indexOf('const B=['), e = html.indexOf('];\nconst ALL');
  if (s < 0 || e < 0) throw new Error(`Array B tidak ditemukan di ${htmlPath}`);
  const B = new Function('return ' + html.slice(s + 'const B='.length, e + 1))();
  const m = new Map();
  B.forEach(b => b.L.forEach((l, i) => m.set(`${b.id}-${i}`, l.t)));
  // Jalur belajar: setiap topik peta harus muncul tepat satu kali.
  const ps = html.indexOf('const PATH=[');
  const pathErrs = [];
  if (ps < 0) pathErrs.push('PATH (jalur belajar) tidak ditemukan di mindmap.html');
  else {
    const pe = html.indexOf('\n];', ps);
    const PATH = new Function('return ' + html.slice(ps + 'const PATH='.length, pe + 2))();
    const flat = PATH.flatMap(([, ids]) => ids);
    const count = new Map();
    flat.forEach(id => count.set(id, (count.get(id) || 0) + 1));
    for (const id of m.keys()) if (!count.has(id)) pathErrs.push(`PATH tidak memuat topik ${id} (${m.get(id)})`);
    for (const [id, n] of count) {
      if (!m.has(id)) pathErrs.push(`PATH memuat id "${id}" yang tidak ada di peta`);
      if (n > 1) pathErrs.push(`PATH memuat ${id} ${n} kali`);
    }
  }
  m.pathErrs = pathErrs;
  return m;
}

// ---- parser markdown untuk format materi ----
function parseFrontmatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return [null, src];
  const fm = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith('[')) v = v.slice(1, -1).split(',').map(x => x.trim()).filter(Boolean);
    fm[kv[1]] = v;
  }
  return [fm, src.slice(m[0].length)];
}

// Memecah teks menjadi paragraf, daftar "-", langkah bernomor, dan blok kode.
function parseBlock(text) {
  const out = { paras: [], list: [], steps: [], code: null };
  let cur = null, fence = null;
  for (const line of text.split('\n')) {
    if (fence) {
      if (/^```/.test(line)) { out.code = fence.join('\n'); fence = null; } else fence.push(line);
      continue;
    }
    if (/^```/.test(line)) { fence = []; cur = null; continue; }
    if (!line.trim()) { cur = null; continue; }
    let m;
    if ((m = line.match(/^-\s+(.*)$/))) { out.list.push(m[1].trim()); cur = 'list'; continue; }
    if ((m = line.match(/^\d+\.\s+(.*)$/))) { out.steps.push(m[1].trim()); cur = 'steps'; continue; }
    if ((cur === 'list' || cur === 'steps') && /^\s+/.test(line)) { const a = out[cur]; a[a.length - 1] += ' ' + line.trim(); continue; }
    if (cur === 'para') out.paras[out.paras.length - 1] += ' ' + line.trim();
    else { out.paras.push(line.trim()); cur = 'para'; }
  }
  return out;
}

// Memecah teks per baris judul (re, mis. /^## (.+)$/m). Judul di dalam code fence (```) diabaikan,
// supaya contoh markdown di dalam kode tidak dianggap bagian baru.
const splitBy = (text, re) => {
  const lineRe = new RegExp(re.source);
  const pre = [], items = [];
  let cur = null, inFence = false;
  for (const line of text.split('\n')) {
    const fence = /^\s*```/.test(line);
    const m = !inFence && !fence && line.match(lineRe);
    if (fence) inFence = !inFence;
    if (m) { cur = { h: m[1].trim(), lines: [] }; items.push(cur); continue; }
    (cur ? cur.lines : pre).push(line);
  }
  return [pre.join('\n'), items.map(i => ({ h: i.h, body: '\n' + i.lines.join('\n') }))];
};

const SECTIONS = ['Why This Matters', 'Core Concepts', 'Jebakan Ujian', 'Worked Examples', 'Kuis', "Let's Keep Learning"];

// Pola tebakan kuis: jawaban benar = opsi terpanjang, atau menumpuk di satu posisi.
const MAX_LONGEST_PER_TOPIC = 2;
const POS_SHARE = [0.2, 0.3]; // porsi tiap posisi A-D dari semua soal
const RANK_SHARE = [0.15, 0.4]; // porsi minimal "benar = terpanjang", porsi maksimal tiap peringkat panjang
const longestIsRight = k => {
  const L = k.opts.map(o => o.t.length), r = k.opts.findIndex(o => o.ok);
  return r >= 0 && L.every((x, j) => j === r || x < L[r]);
};

// Kuis: "### Soal N", paragraf pertanyaan, opsi "- [ ]" / "- [x]", penjelasan "  > ..." di bawah opsi.
function parseQuiz(text) {
  const [, qs] = splitBy(text, /^### (.+)$/m);
  return qs.map(({ body }) => {
    const q = [], opts = [];
    for (const line of body.split('\n')) {
      let m;
      if ((m = line.match(/^-\s+\[( |x|X)\]\s+(.*)$/))) opts.push({ t: m[2].trim(), ok: m[1] !== ' ', why: '' });
      else if ((m = line.match(/^\s+>\s?(.*)$/)) && opts.length) { const o = opts[opts.length - 1]; o.why = (o.why + ' ' + m[1]).trim(); }
      else if (line.trim() && !opts.length) q.push(line.trim());
    }
    return { q: q.join(' '), opts };
  });
}

function parseTopic(src) {
  const [fm, body] = parseFrontmatter(src);
  const title = (body.match(/^# (.+)$/m) || [])[1]?.trim();
  const [, secs] = splitBy(body, /^## (.+)$/m);
  const sec = Object.fromEntries(secs.map(s => [s.h, s.body]));
  const para = name => parseBlock(sec[name] || '').paras.join(' ');

  const [, concepts] = splitBy(sec['Core Concepts'] || '', /^### (.+)$/m);
  const [exPre, exs] = splitBy(sec['Worked Examples'] || '', /^### (.+)$/m);

  return {
    fm, title, sectionNames: secs.map(s => s.h),
    why: para('Why This Matters'),
    concepts: concepts.map(c => { const b = parseBlock(c.body); return { h: c.h, def: b.paras.join(' '), pts: b.list }; }),
    trap: para('Jebakan Ujian'),
    exIntro: parseBlock(exPre).paras.join(' '),
    examples: exs.map(x => {
      const b = parseBlock(x.body);
      const ex = {
        title: x.h.replace(/^Contoh\s+\d+\s*:\s*/i, ''),
        ctx: b.paras.join(' '),
        steps: b.steps.map(s => { const m = s.match(/^\*\*(.+?):\*\*\s*(.+)$/); return m ? { h: m[1].trim(), t: m[2].trim() } : { h: '', t: s }; }),
      };
      if (b.code) ex.code = b.code;
      return ex;
    }),
    quiz: parseQuiz(sec['Kuis'] || ''),
    keep: para("Let's Keep Learning"),
  };
}

// ---- validasi ----
const nonEmpty = v => typeof v === 'string' && v.trim().length > 0;
function validate(t, mapIds, isScenario) {
  const errs = [];
  if (!t.fm) errs.push('frontmatter (--- id / related ---) tidak ada');
  const id = t.fm?.id;
  if (!nonEmpty(id)) errs.push('id kosong');
  else if (!mapIds.has(id)) errs.push(`id "${id}" tidak ada di peta`);
  else if (t.title !== mapIds.get(id)) errs.push(`judul "# ${t.title}" berbeda dengan judul di peta "${mapIds.get(id)}"`);
  for (const s of t.sectionNames) if (!SECTIONS.includes(s)) errs.push(`bagian "## ${s}" tidak dikenal`);
  for (const s of SECTIONS) if (!t.sectionNames.includes(s)) errs.push(`bagian "## ${s}" tidak ada`);
  if (!nonEmpty(t.why)) errs.push('Why This Matters kosong');
  if (t.concepts.length < 2 || t.concepts.length > 3) errs.push(`Core Concepts harus 2-3 konsep (ada ${t.concepts.length})`);
  t.concepts.forEach(c => {
    if (!nonEmpty(c.def)) errs.push(`konsep "${c.h}" tidak punya paragraf definisi`);
    if (c.pts.length < 2 || c.pts.length > 4) errs.push(`konsep "${c.h}" harus punya 2-4 poin (ada ${c.pts.length})`);
  });
  if (!isScenario && !nonEmpty(t.trap)) errs.push('Jebakan Ujian kosong');
  if (!nonEmpty(t.exIntro)) errs.push('Worked Examples tidak punya paragraf pengantar');
  if (t.examples.length !== 2) errs.push(`Worked Examples harus tepat 2 contoh (ada ${t.examples.length})`);
  t.examples.forEach(x => {
    if (!nonEmpty(x.title) || !nonEmpty(x.ctx)) errs.push(`contoh "${x.title}" butuh judul dan paragraf situasi`);
    if (x.steps.length !== 3) errs.push(`contoh "${x.title}" harus tepat 3 steps (ada ${x.steps.length})`);
    x.steps.forEach((s, i) => { if (!nonEmpty(s.h)) errs.push(`contoh "${x.title}" langkah ${i + 1} harus berbentuk "1. **Judul:** isi"`); });
  });
  if (t.quiz.length !== 5) errs.push(`Kuis harus tepat 5 soal (ada ${t.quiz.length})`);
  t.quiz.forEach((k, i) => {
    const n = `Kuis soal ${i + 1}`;
    if (!nonEmpty(k.q)) errs.push(`${n} tidak punya pertanyaan`);
    if (k.opts.length !== 4) errs.push(`${n} harus punya tepat 4 opsi (ada ${k.opts.length})`);
    const right = k.opts.filter(o => o.ok).length;
    if (right !== 1) errs.push(`${n} harus punya tepat 1 jawaban benar [x] (ada ${right})`);
    k.opts.forEach((o, j) => { if (!nonEmpty(o.why)) errs.push(`${n} opsi ${'ABCD'[j] || j + 1} tidak punya penjelasan "  > ..."`); });
  });
  // Jawaban benar tidak boleh bisa ditebak dari panjangnya.
  const longest = t.quiz.map((k, i) => longestIsRight(k) ? i + 1 : 0).filter(Boolean);
  if (longest.length > MAX_LONGEST_PER_TOPIC) errs.push(`jawaban benar adalah opsi terpanjang di ${longest.length} soal (${longest.join(', ')}); maksimal ${MAX_LONGEST_PER_TOPIC}. Panjangkan opsi yang salah`);
  const order = t.sectionNames.filter(x => SECTIONS.includes(x));
  if (order.join('|') !== SECTIONS.filter(x => order.includes(x)).join('|')) errs.push(`urutan bagian harus: ${SECTIONS.join(' → ')}`);
  if (!nonEmpty(t.keep)) errs.push("Let's Keep Learning kosong");
  const rel = t.fm?.related;
  if (!Array.isArray(rel) || rel.length < 1 || rel.length > 2) errs.push('related harus berisi 1-2 id');
  else rel.forEach(r => { if (!mapIds.has(r)) errs.push(`related "${r}" tidak ada di peta`); if (r === id) errs.push('related menunjuk diri sendiri'); });
  return errs;
}

// ---- jalankan ----
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.md') ? [p] : []; });
const mapIds = mapTopics(join(certDir, 'mindmap.html'));
let files = [];
try { files = walk(topicsDir).sort(); } catch { files = []; }

const out = {}, seen = new Map();
const fails = mapIds.pathErrs.map(e => `FAIL ${join(certDir, 'mindmap.html')}: ${e}`);
for (const f of files) {
  const t = parseTopic(readFileSync(f, 'utf8'));
  const id = t.fm?.id;
  const errs = validate(t, mapIds, typeof id === 'string' && id.startsWith('sc-'));
  if (id && seen.has(id)) errs.push(`id "${id}" sudah dipakai oleh ${seen.get(id)}`);
  if (id) seen.set(id, relative(process.cwd(), f));
  if (errs.length) { errs.forEach(e => fails.push(`FAIL ${relative(process.cwd(), f)}: ${e}`)); continue; }
  const { fm, title, sectionNames, ...rest } = t;
  out[id] = { ...rest, related: fm.related, file: relative(certDir, f) };
}

const allQ = Object.values(out).flatMap(t => t.quiz);
if (allQ.length) {
  const pos = [0, 0, 0, 0];
  allQ.forEach(k => { const r = k.opts.findIndex(o => o.ok); if (r >= 0) pos[r]++; });
  const [lo, hi] = POS_SHARE.map(s => Math.round(s * allQ.length));
  pos.forEach((c, j) => { if (c < lo || c > hi) fails.push(`FAIL kuis: jawaban benar di posisi ${'ABCD'[j]} ada ${c} dari ${allQ.length} soal; harus ${lo}-${hi}`); });
  // Peringkat panjang jawaban benar (1 = terpanjang). Tidak boleh ada peringkat yang menonjol.
  const rank = [0, 0, 0, 0];
  allQ.forEach(k => { const L = k.opts.map(o => o.t.length), r = k.opts.findIndex(o => o.ok); if (r >= 0) rank[L.filter(x => x > L[r]).length]++; });
  const [rLo, rHi] = RANK_SHARE.map(s => Math.round(s * allQ.length));
  if (rank[0] < rLo) fails.push(`FAIL kuis: jawaban benar jadi opsi terpanjang hanya di ${rank[0]} soal; minimal ${rLo}, supaya "hindari opsi terpanjang" juga bukan trik`);
  rank.forEach((c, j) => { if (c > rHi) fails.push(`FAIL kuis: jawaban benar jadi opsi terpanjang ke-${j + 1} di ${c} dari ${allQ.length} soal; maksimal ${rHi}`); });
}

if (fails.length) { fails.forEach(m => console.log(m)); console.log(`build dibatalkan: ${fails.length} masalah, topik.js tidak ditulis`); process.exit(1); }

const header = '// File ini dibuat otomatis oleh scripts/build-topics.mjs dari topik/**/*.md.\n// Jangan diedit manual: edit file markdown-nya, lalu jalankan build lagi.\n';
writeFileSync(join(certDir, 'topik.js'), header + 'window.TOPIK = ' + JSON.stringify(out, null, 1) + ';\n');
console.log(`built ${Object.keys(out).length}/${mapIds.size}`);
