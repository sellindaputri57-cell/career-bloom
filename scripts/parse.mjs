// Membaca teks lowongan menjadi data terstruktur. Prinsip: yang tidak tertulis dibiarkan null, tidak ditebak.
const TITLES = [
  'business development', 'digital marketing', 'marketing communication', 'marketing executive', 'marketing manager', 'marketing',
  'social media specialist', 'social media officer', 'social media admin', 'social media', 'content creator', 'content writer', 'copywriter',
  'video editor', 'editor video', 'graphic designer', 'desain grafis', 'desainer grafis', 'videografer', 'fotografer', 'host live', 'live streamer',
  'management trainee', 'business analyst', 'data analyst', 'customer service', 'customer relation', 'customer care', 'telemarketing', 'telesales',
  'human resources', 'staff hrd', 'hrd', 'recruiter', 'finance', 'accounting', 'akuntansi', 'staff pajak', 'tax staff', 'auditor',
  'admin online shop', 'admin marketplace', 'admin gudang', 'admin toko', 'admin sales', 'admin penjualan', 'admin produksi', 'admin ga', 'admin', 'administrasi', 'staff administrasi',
  'sales executive', 'sales counter', 'sales manager', 'sales', 'supervisor', 'store manager', 'store crew', 'area coordinator', 'team leader', 'kepala toko', 'kepala gudang',
  'staff gudang', 'warehouse', 'checker', 'picker', 'packing', 'operator maintenance', 'operator produksi', 'operator', 'teknisi', 'mekanik', 'maintenance', 'quality control', 'drafter', 'arsitek', 'surveyor',
  'kasir', 'penjaga kasir', 'penjaga toko', 'pramuniaga', 'spg', 'spb', 'waiter', 'waitress', 'barista', 'cook', 'baker', 'crew outlet', 'part time crew', 'crew',
  'receptionist', 'resepsionis', 'sekretaris', 'office boy', 'driver', 'sopir', 'kurir', 'security', 'satpam', 'guru', 'math teacher', 'english teacher', 'teacher', 'tutor',
  'programmer', 'web developer', 'it support', 'software engineer', 'florist assistant', 'florist', 'apoteker', 'perawat', 'terapis', 'beautician', 'housekeeping', 'cleaning service',
  'purchasing', 'procurement', 'ppic', 'logistik', 'ekspor impor', 'legal staff', 'staff legal', 'helper'
].sort((a, b) => b.length - a.length);

const CITIES = ['Surabaya', 'Bojonegoro', 'Sidoarjo', 'Gresik', 'Mojokerto', 'Lamongan', 'Tuban', 'Cepu', 'Blora', 'Malang', 'Batu', 'Pasuruan', 'Probolinggo', 'Jombang', 'Kediri', 'Madiun', 'Ngawi', 'Nganjuk', 'Blitar', 'Tulungagung', 'Jember', 'Banyuwangi', 'Bangkalan',
  'Jakarta', 'Bogor', 'Depok', 'Tangerang', 'Bekasi', 'Bandung', 'Cirebon', 'Karawang', 'Semarang', 'Solo', 'Surakarta', 'Yogyakarta', 'Jogja', 'Denpasar', 'Bali', 'Lombok', 'Medan', 'Palembang', 'Pekanbaru', 'Batam', 'Makassar', 'Balikpapan', 'Samarinda', 'Banjarmasin', 'Manado'];

const clean = s => String(s || '').normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g, '');
const strip = s => s.replace(/[\w.+-]+@[\w-]+\.[\w.-]+|https?:\/\/\S+/g, ' ').replace(/#[\p{L}\p{N}_]+/gu, ' ').replace(/@[\w.]+/g, ' ');
const tidy = s => s.replace(/[\p{Extended_Pictographic}\ufe0f‼❗✨•●▪◾]/gu, ' ').replace(/\s+/g, ' ').replace(/^[\s:;,.\-–—*"'|]+|[\s:;,\-–—*"'|]+$/g, '').trim();
const cap = s => s.split(' ').map(w => /^(hrd|spg|spb|it|ga|qc|ppic|hr)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
const word = t => new RegExp(`(?<![\\p{L}])${t.replace(/ /g, '\\s+')}(?![\\p{L}])`, 'iu');

/** Apakah ini tawaran kerja (bukan orang yang sedang mencari kerja, iklan barang, atau obrolan)? */
export function isJobOffer(raw) {
  const t = strip(clean(raw)).toLowerCase();
  if (/(info(in)?\s*(loker|lowongan|kerja\w*)?[^.\n]{0,40}(dong|donk|donggg*|gais+|gaes|guys|\?))|(ada\s+(info|yang\s+(punya|tau|tahu))[^.\n]{0,30}(loker|kerja))|(ada\s+(loker|lowongan)[^.\n]{0,25}(ga|gak|nggak|kah|\?))|(saya|aku|gue)\s+(lagi\s+|sedang\s+)?(cari|nyari|butuh)\s+(kerja|loker|lowongan)|(dijual|jual)\s|open\s*to\s*work|pengalaman\s+saya|habis\s+kontrak/.test(t)) return false;
  const strong = /(dibutuhkan|di\s+butuhkan|lowongan|loker\b|hiring|membuka\s+(kesempatan|posisi|lowongan)|buka\s+(loker|lowongan)|open\s+(recruitment|rekrutmen|op+ort?unit)|sedang\s+mencari\s+\d|lagi\s+(butuh|mencari|cari)|kami\s+mencari|join\s+(our\s+)?team|gabung)/.test(t);
  const detail = /(kualifikasi|persyaratan|syarat|kriteria|posisi|penempatan|kirim\s*(cv|lamaran)|gaji|salary|lulusan|minimal|usia|requirement)/.test(t);
  return strong || (detail && /(cv|lamaran|kualifikasi)/.test(t));
}

export function findRoles(raw, { dictionaryOnly = false } = {}) {
  const t = strip(clean(raw)).replace(/(selaku\s+admin|admin\s+(akun|kami|ig|instagram))/gi, ' ').replace(/(hubungi|dm|chat|kontak|tanya|wa|whatsapp|ke)\s+(admin|hrd|recruiter)\b/gi, ' ');
  const out = [];
  const add = r => { r = tidy(r); if (r.length > 2 && r.length < 60 && out.length < 5 && !out.some(o => word(r.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(o))) out.push(r); };
  const known = x => TITLES.some(k => word(k).test(x));
  if (!dictionaryOnly) {
    // "Posisi: X", atau "Posisi:" diikuti daftar berpoin
    const label = t.match(/(?:^|\n|[^\p{L}])(?:posisi|position|jabatan)[^\n:：]{0,20}[:：]\s*([\s\S]{3,220})/iu);
    if (label) {
      const lines = label[1].split('\n').map(x => x.trim()).filter(Boolean);
      const bullets = lines.findIndex(l => !/^[-–•●▪*✅✨👔\d]/u.test(l));
      const list = (bullets === -1 ? lines : lines.slice(0, Math.max(1, bullets))).slice(0, 5);
      for (const l of list) {
        const head = tidy(l.split(/kualifikasi|kriteria|penempatan|lokasi|industri|syarat|perusahaan|📍|💰|📄|🎯/iu)[0]);
        if (known(head) || (head && head.split(' ').length <= 5)) add(head);
      }
    }
    // "posisi Staff Outlet dengan penempatan ..."
    const inline = !out.length && t.match(/(?:posisi|sebagai)\s+((?:[A-Z][\w/&-]*[ ]?){1,5})/u);
    if (inline) add(inline[1]);
  }
  // Bagian sebelum "kualifikasi" biasanya memuat posisi; syarat sering menyebut jabatan lain.
  const before = t.split(/kualifikasi\s*[:\n]|persyaratan|requirements?\s*:|pendidikan/iu)[0];
  for (const zone of [before, t]) {
    if (out.length) break;
    let rest = zone;
    for (const title of TITLES) {
      const m = rest.match(word(title));
      if (m) { add(cap(m[0].replace(/\s+/g, ' '))); rest = rest.replace(new RegExp(word(title).source, 'giu'), ' '); }
      if (out.length >= 4) break;
    }
  }
  return out;
}

export function findCompany(raw) {
  const t = strip(clean(raw));
  const m = t.match(/(?:perusahaan|company)\s*[:：]\s*([^\n(]{3,50}?)(?=\s+(?:posisi|industri|lokasi|penempatan)\b|[\n(]|$)/iu)
    || t.match(/\b((?:PT|CV|UD)\.?[ \t]+(?!Anda|ANDA|Kamu|KAMU|Kalian|KE\b|Ke\b|Terbaru|TERBARU|Dan|DAN|Via|VIA|Lamaran)[A-Z][\w&'.-]+(?:[ \t]+(?:[A-Z][\w&'-]*|&|Tbk\.?)){0,5})/u);
  if (!m) return null;
  const c = tidy(m[1]).replace(/\s+(Kualifikasi|Posisi|Membuka|Sedang|Penempatan|Lokasi|Kami|Mencari|Buka)\b.*$/i, '');
  return /^(PT|CV|UD)\.?$/i.test(c) || c.length < 4 ? null : c;
}

export function findLocation(raw) {
  const full = clean(raw), t = strip(full);
  const remote = /\b(remote|wfh|wfa|work\s+from\s+(home|anywhere)|kerja\s+dari\s+rumah)\b/i.test(t);
  const cityIn = s => CITIES.filter(c => word(c).test(s));
  const labelled = t.match(/(?:📍|🗺️?|lokasi|penempatan|location|domisili)[^\n]{0,4}[:：]?\s*([^\n]{3,90}(?:\n[^\n]{3,60})?)/iu);
  let cities = labelled ? cityIn(labelled[1]) : [];
  if (!cities.length) cities = cityIn(t);
  if (!cities.length) { // tagar hanya dipakai bila menunjuk satu kota; daftar tagar kota adalah spam
    const tags = [...full.matchAll(/#([\p{L}\p{N}_]+)/gu)].map(x => x[1].toLowerCase());
    const hit = CITIES.filter(c => tags.some(g => g.includes(c.toLowerCase())));
    if (hit.length === 1) cities = hit;
  }
  if (cities.length > 4) cities = [];
  const loc = [...cities.slice(0, 3), ...(remote ? ['Remote'] : [])].join(', ');
  return loc || null;
}

export function findWorkType(raw) {
  const t = strip(clean(raw)).toLowerCase(), out = [];
  if (/\b(magang|internship|intern)\b/.test(t)) out.push('Internship');
  if (/part[\s-]?time|paruh\s+waktu/.test(t)) out.push('Part-time');
  if (/full[\s-]?time|penuh\s+waktu/.test(t)) out.push('Full-time');
  if (/freelance|pekerja\s+lepas/.test(t)) out.push('Freelance');
  if (/\bkontrak\b|\bcontract\b/.test(t)) out.push('Contract');
  if (/\bhybrid\b/.test(t)) out.push('Hybrid');
  if (/\b(remote|wfh|wfa)\b|work from home/.test(t)) out.push('Remote');
  return out.length ? out[0] : null;
}

export function findSalary(raw) {
  const t = strip(clean(raw)).replace(/\n/g, ' \n ');
  const m = t.match(/(?:rp\.?|idr)\s*\d[\d.,]*\s*(?:jt|juta|rb|ribu)?(?:\s*(?:-|–|s\/?d|sampai|hingga)\s*(?:rp\.?|idr)?\s*\d[\d.,]*\s*(?:jt|juta|rb|ribu)?)?/i)
    || t.match(/\d+(?:[.,]\d+)?\s*(?:-|–|sampai|s\/?d)\s*\d+(?:[.,]\d+)?\s*(?:jt|juta)\b/i)
    || t.match(/(?:gaji|salary)[^\n\d]{0,20}\d+(?:[.,]\d+)?\s*(?:jt|juta)\b/i)
    || t.match(/(?:gaji\s*(?:pokok)?\s*:?\s*)?\bum[rk]\b(?:\s+(?:surabaya|sidoarjo|gresik|bojonegoro))?/i);
  return m ? tidy(m[0]) : null;
}

export function findEducation(raw) {
  const t = clean(raw);
  const m = t.match(/(?:pendidikan|lulusan|ijazah|min(?:imal|imum)?\.?|degree)[^\n]{0,30}?\b(SD|SMP|SMA(?:\s*\/\s*(?:SMK|K|MA))*|SMK|D-?[1-4](?:\s*\/\s*S-?1)?|S-?[12])\b/i);
  if (m) return m[1].replace(/\s+/g, '').toUpperCase();
  if (/bachelor|sarjana/i.test(t)) return 'S1';
  if (/\bdiploma\b/i.test(t)) return 'Diploma';
  return null;
}

export function findExperience(raw) {
  const t = clean(raw);
  if (/(tidak\s+perlu|tanpa|non)\s*\/?\s*pengalaman|fresh\s*-?\s*graduate[^\n.]{0,40}(welcome|dipersilakan|boleh|encouraged|melamar)|(welcome|terbuka|open)[^\n.]{0,25}fresh\s*-?\s*grad/i.test(t)) return 'Fresh graduate / tanpa pengalaman';
  const m = t.match(/(\d+)\s*(?:-|–|to|hingga)?\s*(\d+)?\s*\+?\s*(?:tahun|years?|thn)[^\n.]{0,35}(?:pengalaman|experience)/i)
    || t.match(/(?:pengalaman|experience)[^\n.]{0,40}?(\d+)\s*(?:-|–|to|hingga)?\s*(\d+)?\s*\+?\s*(?:tahun|years?|thn)/i);
  return m && +m[1] <= 20 ? `${m[1]}${m[2] ? '–' + m[2] : '+'} tahun` : null;
}

const jakarta = d => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
/** Kerja harian / acara dengan tanggal pasti, mis. "Tanggal: 19–20 Desember 2026". */
export function findEventDate(raw) {
  const m = clean(raw).match(/tanggal\s*[:：]\s*(?:\d{1,2}\s*[-–]\s*)?(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/i), mon = m && MONTHS[m[2].slice(0, 3).toLowerCase()];
  return mon ? `${m[3]}-${String(mon).padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, ags: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
export function findDeadline(raw, published) {
  const t = clean(raw);
  const m = t.match(/(?:deadline|batas\s+(?:akhir|waktu|lamaran|pendaftaran)|paling\s+lambat|ditutup|sebelum\s+tanggal|closing\s+date|berlaku\s+(?:sampai|hingga))[^\n\d]{0,30}(\d{1,2})[\s\/.-]+([A-Za-z]{3,9}|\d{1,2})(?:[\s\/.-]+(\d{4}))?/i);
  if (!m) return null;
  const mon = MONTHS[m[2].slice(0, 3).toLowerCase()] || +m[2], day = +m[1];
  if (!(mon >= 1 && mon <= 12 && day >= 1 && day <= 31)) return null;
  const pub = new Date(published || Date.now());
  let y = +m[3] || pub.getUTCFullYear();
  if (!m[3] && mon < pub.getUTCMonth() + 1 - 1) y++;
  return `${y}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function findQualifications(raw) {
  const t = strip(clean(raw)).replace(/([a-z)])\.(?=[A-Z])/g, '$1.\n');
  const m = t.match(/(?:kualifikasi|persyaratan|requirements?|qualifications?|kriteria|syarat)(?:[ \t]*(?:dan|&)[ \t]*\p{L}+|nya|[ \t]+\p{L}+[ \t]+\p{L}+|[ \t]+\p{L}+)?[ \t*]*(?:[:：]|\n)\s*([\s\S]+)/iu);
  if (!m) { // tanpa judul "Kualifikasi": terima hanya bila ada daftar syarat yang jelas
    const list = t.split('\n').filter(l => /^\s*[-–•✅▪]\s*\S/u.test(l)).map(tidy).filter(x => x.length > 7 && x.length < 260);
    return list.length >= 3 && list.some(x => /pendidikan|pengalaman|lulusan|usia|menguasai|mampu|bersedia|jujur|disiplin/i.test(x)) ? list.slice(0, 10) : [];
  }
  const body = m[1].split(/\n\s*(?:benefits?|fasilitas|tanggung\s+jawab|cara\s+(?:melamar|daftar)|how\s+to\s+apply|kirim|job\s*desc\w*|responsibilit\w*|about\s+(?:us|the)|jam\s+kerja)/i)[0];
  return body.split(/\n|[✅•●▪]|(?:^|\s)[-–]\s/u).map(tidy).filter(x => x.length > 7 && !/^(qualifications?|requirements?|experience|kualifikasi)$/i.test(x) && x.length < 260 && !/^https?:/.test(x)).slice(0, 10);
}

export const findEmail = raw => (clean(raw).match(/[\w.+-]+@[\w-]+\.[\w.-]*[a-z]/i) || [null])[0]?.toLowerCase() || null;
export const findApplyUrl = raw => (clean(raw).match(/https?:\/\/[^\s)"']+/i) || [null])[0];
// Nomor telepon tidak disimpan: datanya bisa milik pribadi, dan tetap terlihat di postingan aslinya.
export const redactPhones = s => String(s || '').replace(/(?:\+?62|0)[\s.-]?8\d(?:[\s.-]?\d){7,10}/g, '[nomor ada di postingan asli]');

export function guessCategory(role) {
  const x = String(role).toLowerCase();
  if (/business development|bisnis development|partnership/.test(x)) return 'Business Development';
  if (/management trainee|\bmt\b|graduate (program|trainee)|officer development/.test(x)) return 'Management Trainee';
  if (/social media|content|copywriter|video|graphic|desain|creative|host live|streamer|fotografer/.test(x)) return 'Content & Social Media';
  if (/marketing|brand|seo|\bads\b|campaign|growth/.test(x)) return 'Digital Marketing';
  if (/analyst|analis|data\b/.test(x)) return 'Business Analyst';
  if (/finance|accounting|akunt|keuangan|tax|pajak|audit|cash|treasury|teller|\bar\b|\bap\b/.test(x)) return 'Finance';
  if (/\bhr\b|hrd|human|recruit|talent|\bhrga\b|people/.test(x)) return 'Human Resources';
  if (/admin|sekretaris|secretary|receptionist|resepsionis|document control|data entry/.test(x)) return 'Administration';
  if (/customer|telemarketing|telesales|call cent|guest|retention|client/.test(x)) return 'Customer Relations';
  if (/sales|spg|spb|pramuniaga|account (exec|manager)|toko|store|kasir|outlet/.test(x)) return 'Sales & Retail';
  if (/intern|magang/.test(x)) return 'Internship';
  if (/operat|gudang|warehouse|logist|supply|produksi|production|checker|packing|driver|teknisi|maintenance|ppic|purchas|procure|quality/.test(x)) return 'Operations';
  return 'Other';
}

const norm = s => String(s || '').toLowerCase().replace(/\b(pt|cv|ud|tbk|persero|indonesia)\b/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const tokens = s => new Set(norm(strip(clean(s))).split(' ').filter(w => w.length > 3));
const jaccard = (a, b) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i || 1); };

export function isDuplicate(a, b) {
  if (a.sources.some(s => b.sources.some(q => q.url === s.url))) return true;
  const ra = norm(a.role), rb = norm(b.role);
  if (a.company && b.company) return norm(a.company) === norm(b.company) && ra === rb && city(a.location) === city(b.location);
  if (ra !== rb) return false;
  // Banyak akun loker memakai caption yang sama untuk semua posting, jadi bandingkan isi posternya.
  if (!!a.fromPoster !== !!b.fromPoster) return false;
  const ta = tokens(a.posterText || a.text), tb = tokens(b.posterText || b.text);
  return ta.size >= 8 && tb.size >= 8 && jaccard(ta, tb) >= (a.fromPoster ? 0.45 : 0.6);
}
const city = l => CITIES.find(c => word(c).test(l || '')) || norm(l);

/** Gabungkan lowongan yang sama; sumber dari semua platform tetap disimpan. */
export function mergeJobs(existing, incoming) {
  const all = [...existing]; let added = 0, merged = 0;
  for (const n of incoming) {
    const o = all.find(x => isDuplicate(x, n));
    if (!o) { all.push(n); added++; continue; }
    merged++;
    for (const s of n.sources) if (!o.sources.some(q => q.url === s.url)) o.sources.push(s);
    for (const [k, v] of Object.entries(n)) if (!['id', 'sources', 'foundAt', 'status', 'statusNote'].includes(k) && (o[k] == null || o[k] === '' || (Array.isArray(o[k]) && !o[k].length))) o[k] = v;
    if ((n.publishedAt || '') > (o.publishedAt || '')) o.publishedAt = n.publishedAt;
    if (n.closed != null) { o.closed = n.closed; o.checkedAt = n.checkedAt; }
  }
  return { jobs: all, added, merged };
}

export function setStatus(j, now = new Date()) {
  const day = jakarta(now), age = j.publishedAt ? (now - new Date(j.publishedAt)) / 864e5 : null;
  if (j.deadline && j.deadline < day) return Object.assign(j, { status: 'Kedaluwarsa', statusNote: `Deadline ${j.deadline} sudah lewat` });
  if (j.eventDate && j.eventDate < day) return Object.assign(j, { status: 'Kedaluwarsa', statusNote: `Tanggal kerja ${j.eventDate} sudah lewat` });
  if (j.closed === true) return Object.assign(j, { status: 'Kedaluwarsa', statusNote: 'Sumber menyatakan lowongan ditutup' });
  if (age != null && age > 45) return Object.assign(j, { status: 'Kedaluwarsa', statusNote: 'Diposting lebih dari 45 hari lalu' });
  if (j.closed === false && j.checkedAt && (now - new Date(j.checkedAt)) / 864e5 <= 7) return Object.assign(j, { status: 'Aktif', statusNote: `Sumber masih membuka lamaran saat dicek ${j.checkedAt.slice(0, 10)}` });
  return Object.assign(j, { status: 'Belum Terverifikasi', statusNote: 'Belum dipastikan masih dibuka. Cek sumber aslinya.' });
}

/** Ubah satu postingan menjadi lowongan, atau null bila bukan lowongan yang jelas. */
export function postToJob({ platform, id, url, text, publishedAt, image }, { ocrText = '', now = new Date() } = {}) {
  const all = [text, ocrText].filter(Boolean).join('\n');
  if (!url || !isJobOffer(all)) return null;
  // Teks OCR hanya dipakai untuk posisi bila caption tidak menyebutkannya.
  let roles = findRoles(text), fromOcr = false;
  if (!roles.length && ocrText) { roles = findRoles(ocrText, { dictionaryOnly: true }); fromOcr = true; }
  if (!roles.length) return null;
  const role = roles.join(' / ');
  return {
    id: `${platform.toLowerCase()}-${id || url}`, role, company: findCompany(all), location: findLocation(all), workType: findWorkType(all),
    category: guessCategory(role), qualifications: findQualifications(text).map(redactPhones), education: findEducation(all), experience: findExperience(all), salary: findSalary(all),
    publishedAt: publishedAt || null, deadline: findDeadline(all, publishedAt), eventDate: findEventDate(text) || undefined, applyUrl: findApplyUrl(text), applyEmail: findEmail(all),
    sources: [{ platform, url, publishedAt: publishedAt || null }], text: redactPhones(text).slice(0, 1500), posterText: ocrText ? redactPhones(ocrText).slice(0, 900) : undefined, fromPoster: fromOcr || undefined,
    hasImage: !!image || undefined, closed: null, checkedAt: null, foundAt: now.toISOString()
  };
}
