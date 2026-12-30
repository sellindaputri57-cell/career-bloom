// Career Bloom: mencari lowongan dari sumber publik lewat SocialTap (hanya membaca, tidak pernah memposting).
// Jalankan: npm run cari          Tambah kata kunci sekali jalan: npm run cari -- "admin gresik"
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { postToJob, mergeJobs, setStatus, guessCategory, findQualifications, findEducation, findExperience, findSalary, findDeadline, findRoles, redactPhones, findEmail, isJobOffer, findWorkType } from './parse.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = process.env.SOCIALTAP_URL || 'https://socialtap.dev';
const KEY = process.env.SOCIALTAP_API_KEY || '';
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/pencarian.json'), 'utf8'));
const DB = path.join(ROOT, 'data/jobs.json'), CACHE = path.join(ROOT, '.cache');
const now = new Date(), today = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
const minDate = new Date(now - cfg.umurMaksimalHari * 864e5).toISOString();
const extra = process.argv.slice(2).join(' ').trim();
fs.mkdirSync(CACHE, { recursive: true });
for (const f of fs.readdirSync(CACHE)) if (/^\d{4}-/.test(f) && !f.startsWith(today)) fs.rmSync(path.join(CACHE, f)); // hanya berkas cache buatan skrip ini

let used = 0, stopped = '';
const report = {};
const note = (p, k, n = 1) => { (report[p] ??= { permintaan: 0, dibaca: 0, lowongan: 0, masalah: [] }); if (k === 'masalah') report[p].masalah.push(n); else report[p][k] += n; };

async function call(label, endpoint, params) {
  const q = new URLSearchParams(params), file = path.join(CACHE, `${today}-${crypto.createHash('sha1').update(endpoint + q).digest('hex').slice(0, 16)}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')).data;
  if (stopped) return null;
  if (used >= cfg.batasPermintaanPerHari) { stopped = 'Batas permintaan harian di config tercapai'; return null; }
  for (let i = 0; i < 2; i++) {
    try {
      used++; note(label, 'permintaan');
      const r = await fetch(`${API}/v1/${endpoint}?${q}`, { headers: KEY ? { 'x-api-key': KEY } : {}, signal: AbortSignal.timeout(60000) });
      const b = await r.json();
      if (r.ok) { fs.writeFileSync(file, JSON.stringify(b)); return b.data; }
      if (b.error?.retryable && i === 0) { await new Promise(s => setTimeout(s, Math.min(20, b.error.details?.retry_after || 3) * 1000)); continue; }
      if (['unauthorized', 'insufficient_credits'].includes(b.error?.code) && b.error.details?.reason !== 'trial_endpoint_used') stopped = b.error.code === 'unauthorized' ? 'Jatah gratis SocialTap hari ini habis atau API key tidak valid' : 'Kredit SocialTap habis';
      note(label, 'masalah', b.error?.message || `HTTP ${r.status}`); return null;
    } catch (e) { if (i === 1) note(label, 'masalah', e.message); }
  }
  return null;
}

// ---------- LinkedIn ----------
const isRemote = d => d.workplace_type === 'remote' || /\b(remote|wfh|work from home)\b/i.test(d.title);
const linkedinJob = d => ({
  id: `linkedin-${d.id}`, role: d.title, company: d.employer?.display_name || null, location: [d.locations?.[0]?.name?.replace(', East Java, Indonesia', ', Jawa Timur').replace(/^Greater Surabaya$/, 'Surabaya dan sekitarnya').replace(/^(.+), \1, Indonesia$/, '$1').replace(/, Indonesia$/, ''), isRemote(d) && 'Remote'].filter(Boolean).join(', ') || null,
  workType: d.workplace_type === 'remote' ? 'Remote' : ({ full_time: 'Full-time', part_time: 'Part-time', contract: 'Contract', internship: 'Internship', temporary: 'Contract' })[d.employment_types?.[0]] || findWorkType(d.title),
  category: guessCategory(d.title), qualifications: d.description ? findQualifications(d.description).map(redactPhones) : [],
  education: d.description ? findEducation(d.description) : null, experience: d.description ? findExperience(d.description) : null,
  salary: typeof d.salary === 'string' ? d.salary : d.salary?.text || (d.description ? findSalary(d.description) : null),
  publishedAt: d.published_at, deadline: d.expires_at?.slice(0, 10) || (d.description ? findDeadline(d.description, d.published_at) : null),
  applyUrl: d.apply_url || null, applyEmail: d.description ? findEmail(d.description) : null, sources: [{ platform: 'LinkedIn', url: d.url, publishedAt: d.published_at }],
  text: redactPhones((d.description || '').replace(/([a-z)])\.(?=[A-Z])/g, '$1.\n')).slice(0, 1500), closed: d.is_closed ?? null, checkedAt: d.description ? now.toISOString() : null, foundAt: now.toISOString()
});
const place = j => /surabaya|sidoarjo|gresik/i.test(j.location) ? 0 : /bojonegoro|tuban|cepu/i.test(j.location) ? 1 : /remote/i.test(j.location + j.role + j.workType) ? 2 : 3;
const senior = r => /senior|manager|head|lead|director|\bsr\b|\bvp\b|chief/i.test(r);
const rank = j => place(j) * 10 + (senior(j.role) ? 8 : 0) + (cfg.prioritasPosisi.some(p => j.role.toLowerCase().includes(p)) ? 0 : 5);

async function linkedin(db) {
  const found = [];
  const searches = [...(extra ? [{ query: extra, location: 'Indonesia', period: '30' }] : []), ...cfg.linkedin];
  for (const s of await Promise.all(searches.map(s => call('LinkedIn', 'linkedin/search_jobs', s)))) for (const d of s || []) { note('LinkedIn', 'dibaca'); if (d.url && d.title && d.published_at >= minDate) found.push(linkedinJob(d)); }
  const known = new Map(db.flatMap(j => j.sources.map(s => [s.url, j])));
  const need = mergeJobs([], found).jobs.filter(j => { const k = known.get(j.sources[0].url); return !k?.checkedAt || now - new Date(k.checkedAt) > 6 * 864e5; })
    .sort((a, b) => rank(a) - rank(b) || (b.publishedAt || '').localeCompare(a.publishedAt || '')).slice(0, cfg.detailLinkedInPerHari);
  const details = await Promise.all(need.map(j => call('LinkedIn', 'linkedin/job', { url: j.sources[0].url })));
  // Detail didahulukan supaya kolom lengkap menang saat digabung.
  const out = [...details.filter(Boolean).map(linkedinJob), ...found];
  note('LinkedIn', 'lowongan', mergeJobs([], out).jobs.length);
  return out;
}

// ---------- Media sosial ----------
let workerReady, ocrLeft = cfg.posterOcrPerHari;
async function ocr(url, id) {
  const file = path.join(CACHE, `ocr-${crypto.createHash('sha1').update(id).digest('hex').slice(0, 16)}.txt`);
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  if (ocrLeft-- <= 0) return '';
  try {
    // Simpan promise-nya, supaya platform yang berjalan bersamaan berbagi satu mesin OCR.
    workerReady ??= import('tesseract.js').then(t => t.createWorker(['ind', 'eng'], 1, { cachePath: CACHE }));
    const worker = await workerReady;
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) return '';
    const { data } = await worker.recognize(Buffer.from(await r.arrayBuffer()));
    // Buang baris yang isinya derau.
    const text = data.confidence < 45 ? '' : data.text.split('\n').map(l => l.trim()).filter(l => (l.match(/\p{L}{3,}/gu) || []).length >= 1 && (l.match(/[\p{L}\p{N}\s.,:()/@&+-]/gu) || []).length / l.length > 0.85).join('\n');
    fs.writeFileSync(file, text); return text;
  } catch (e) { note('OCR', 'masalah', e.message); return ''; }
}

async function social(platform, requests) {
  const seen = new Set(), out = [];
  const pages = await Promise.all(requests.map(([ep, p]) => call(platform, ep, p)));
  for (const raw of pages.flat().filter(Boolean)) {
    const p = raw.post || raw, url = p.url || raw.url;
    if (!url || seen.has(url)) continue; seen.add(url); note(platform, 'dibaca');
    if (!p.published_at || p.published_at < minDate) continue; // tanpa tanggal, kesegarannya tidak bisa dipastikan
    const image = p.media?.find(m => m.type === 'image')?.url || p.thumbnail_url;
    const post = { platform, id: p.id, url, text: p.text || '', publishedAt: p.published_at, image };
    let job = postToJob(post, { now });
    if (!job && image && !findRoles(post.text).length && (platform === 'Instagram' || isJobOffer(post.text))) job = postToJob(post, { ocrText: await ocr(image, url), now });
    if (job) { out.push(job); note(platform, 'lowongan'); }
  }
  return out;
}

// ---------- Website perusahaan (data terstruktur JobPosting milik situsnya sendiri) ----------
async function careerPages() {
  const out = [];
  for (const page of cfg.halamanKarirPerusahaan) {
    try {
      note('Website perusahaan', 'permintaan');
      const html = await (await fetch(page, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'CareerBloom/1.0' } })).text();
      for (const [, body] of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
        let data; try { data = JSON.parse(body); } catch { continue; }
        const items = [data].flat().flatMap(x => x['@graph'] || (x.itemListElement || []).map(i => i.item || i).concat(x));
        for (const d of items.filter(x => [x?.['@type']].flat().includes('JobPosting'))) {
          const text = String(d.description || '').replace(/<[^>]+>/g, '\n').replace(/&nbsp;|&amp;/g, ' '), url = d.url || page, a = [d.jobLocation].flat()[0]?.address;
          note('Website perusahaan', 'dibaca'); note('Website perusahaan', 'lowongan');
          out.push({ id: `web-${crypto.createHash('sha1').update(url + d.title).digest('hex').slice(0, 12)}`, role: d.title, company: d.hiringOrganization?.name || null,
            location: d.jobLocationType === 'TELECOMMUTE' ? 'Remote' : a?.addressLocality || a?.addressRegion || null,
            workType: ({ FULL_TIME: 'Full-time', PART_TIME: 'Part-time', CONTRACTOR: 'Contract', INTERN: 'Internship' })[[d.employmentType].flat()[0]] || null, category: guessCategory(d.title),
            qualifications: findQualifications(text), education: findEducation(text), experience: findExperience(text), salary: findSalary(text), publishedAt: d.datePosted ? new Date(d.datePosted).toISOString() : null,
            deadline: d.validThrough?.slice(0, 10) || null, applyUrl: url, applyEmail: findEmail(text), sources: [{ platform: 'Website perusahaan', url, publishedAt: d.datePosted || null }],
            text: redactPhones(text).slice(0, 1500), closed: d.validThrough ? new Date(d.validThrough) < now : null, checkedAt: now.toISOString(), foundAt: now.toISOString() });
        }
      }
    } catch (e) { note('Website perusahaan', 'masalah', `${page}: ${e.message}`); }
  }
  return out;
}

// ---------- Jalankan ----------
const old = fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, 'utf8')) : { jobs: [] };
const q = k => [...(extra ? [extra] : []), ...k];
// Media sosial dulu: LinkedIn memakai sisa jatah untuk membaca detail.
const batches = await Promise.all([
  social('Instagram', [...cfg.akunInstagram.map(h => ['instagram/posts', { handle: h }]), ...cfg.kataKunciInstagram.map(x => ['instagram/search_posts', { query: x }])]),
  social('Threads', q(cfg.kataKunciThreads).map(x => ['threads/search_posts', { query: x }])),
  social('Facebook', [...cfg.halamanFacebook.map(h => ['facebook/posts', { handle: h }]), ...cfg.kataKunciFacebook.map(x => ['facebook/search_posts', { query: x }])]),
  social('TikTok', cfg.kataKunciTikTok.map(x => ['tiktok/search_posts', { query: x }])),
  linkedin(old.jobs), careerPages()
]);
await (await workerReady?.catch(() => null))?.terminate();
const incoming = batches.flat();
const inBatch = mergeJobs([], incoming);
const { jobs, added } = mergeJobs(old.jobs, inBatch.jobs);
const keep = jobs.map(j => setStatus(j, now)).filter(j => !j.publishedAt || now - new Date(j.publishedAt) < 75 * 864e5)
  .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));

console.table(Object.fromEntries(Object.entries(report).map(([k, v]) => [k, { ...v, masalah: v.masalah.length }])));
for (const [k, v] of Object.entries(report)) for (const m of v.masalah) console.log(`! ${k}: ${m}`);
if (stopped) console.log(`! ${stopped}. Hasil yang sudah terkumpul tetap disimpan.`);
console.log(`${added} lowongan baru, ${inBatch.merged} duplikat digabung, total ${keep.length}. Permintaan dipakai: ${used}.`);
if (!incoming.length) { console.log('Tidak ada data yang didapat; database lama tidak diubah.'); process.exit(stopped ? 1 : 0); }
const db = { updatedAt: now.toISOString(), addedLastRun: added, report, jobs: keep };
fs.mkdirSync(path.dirname(DB), { recursive: true });
fs.writeFileSync(DB, JSON.stringify(db, null, 1));
// Versi .js dibaca halaman web, juga saat index.html dibuka langsung tanpa server. "<" diamankan untuk versi satu file.
const js = `window.CB_DISCOVERY=${JSON.stringify(db).replace(/</g, '\\u003c')};`;
fs.writeFileSync(path.join(ROOT, 'data/jobs.js'), js);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${added} lowongan baru\nTotal ${keep.length}. ${stopped}\n`);
