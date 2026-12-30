import test from 'node:test';
import assert from 'node:assert/strict';
import { isJobOffer, findRoles, findCompany, findLocation, findSalary, findDeadline, findQualifications, mergeJobs, setStatus, postToJob, redactPhones } from '../scripts/parse.mjs';

test('membedakan tawaran kerja dari pencari kerja dan iklan', () => {
  for (const t of ['Info loker surabaya dong guys', 'guys, ada info loker surabaya ga?', 'info loker surabaya??', 'baru hbis kontrak huhuuu', 'Dijual Mitsubishi Fuso, hubungi kami', 'Aku lagi cari kerja di Surabaya, S1 akuntansi']) assert.equal(isJobOffer(t), false, t);
  for (const t of ['Dibutuhkan segera : Florist Assistant', 'WE ARE HIRING - Staff Outlet', 'haii kantorku lagi buka loker nih', 'LOWONGAN KERJA SURABAYA']) assert.equal(isJobOffer(t), true, t);
});
test('posisi', () => {
  assert.deepEqual(findRoles('Posisi : \n- Admin Stock\n\nPenempatan Surabaya'), ['Admin Stock']);
  assert.deepEqual(findRoles('untuk posisi Staff Outlet dengan penempatan Surabaya'), ['Staff Outlet']);
  assert.deepEqual(findRoles('Dibutuhkan SATPAM. Kirim CV ke hrd_gbt@yahoo.com'), ['Satpam']);
  assert.deepEqual(findRoles('kandidat untuk posisi:\n\t•\tHelper\n\t•\tGreeter\n\t•\tKasir\n\nUntuk F&B'), ['Helper', 'Greeter', 'Kasir']);
  assert.deepEqual(findRoles('Info lengkap DM admin'), []);
  assert.deepEqual(findRoles('Kami selaku admin akun ini tidak bertanggungjawab'), []);
});
test('perusahaan tidak dikarang', () => {
  assert.equal(findCompany('Kirim CV Anda ke WA'), null);
  assert.equal(findCompany('KIRIM CV KE : JL. INDRAGIRI'), null);
  assert.equal(findCompany('ADMIN\nCV ARUNIKA PANGAN SEJAHTERA\n\nPERSYARATAN'), 'CV ARUNIKA PANGAN SEJAHTERA');
});
test('lokasi: tagar banyak kota diabaikan', () => {
  assert.equal(findLocation('Loker #lokersurabaya #lokermalang #lokerbandung'), null);
  assert.equal(findLocation('Loker #lokersurabaya'), 'Surabaya');
  assert.equal(findLocation('Kerja remote, kantor di Surabaya'), 'Surabaya, Remote');
});
test('gaji, deadline, kualifikasi', () => {
  assert.match(findSalary('Gaji: Rp 6.800.000 - Rp 7.500.000'), /6\.800\.000 - Rp 7\.500\.000/);
  assert.equal(findSalary('Tidak dipungut biaya'), null);
  assert.equal(findDeadline('Deadline: 5 Januari', '2026-12-29'), '2027-01-05');
  assert.equal(findDeadline('Batas akhir 31/12/2026', '2026-12-01'), '2026-12-31');
  assert.equal(findDeadline('Deadline 45 Foo', '2026-12-01'), null);
  assert.deepEqual(findQualifications('yang memenuhi kualifikasi silakan apply ya guys'), []);
  assert.deepEqual(findQualifications('Kualifikasi:\n- Minimal SMA\n- Jujur dan teliti\n\nBenefit:\n- BPJS kesehatan'), ['Minimal SMA', 'Jujur dan teliti']);
});
test('nomor pribadi disamarkan', () => assert.doesNotMatch(redactPhones('WA 0851-3571-6091 / +62 852-8503-9190'), /\d{4}/));

const li = (u, o = {}) => ({ id: u, role: 'Staff Accounting', company: 'PT Avian Tbk', location: 'Surabaya', text: '', qualifications: [], sources: [{ platform: 'LinkedIn', url: u }], publishedAt: '2026-12-28T00:00:00Z', ...o });
test('duplikat lintas platform digabung, sumber tetap ada', () => {
  const r = mergeJobs([li('a')], [li('b', { company: 'Avian', sources: [{ platform: 'Instagram', url: 'b' }] }), li('c', { role: 'Admin' })]);
  assert.equal(r.jobs.length, 2); assert.equal(r.merged, 1); assert.deepEqual(r.jobs[0].sources.map(s => s.platform), ['LinkedIn', 'Instagram']);
  assert.equal(mergeJobs(r.jobs, r.jobs.map(x => ({ ...x }))).added, 0);
});
test('caption template yang sama bukan duplikat bila posternya berbeda', () => {
  const p = (u, posterText) => ({ ...li(u), company: null, fromPoster: true, text: 'Info lowongan kerja silakan dicoba guys informasi selengkapnya dibaca postingannya follow', posterText });
  const a = 'Admin gudang wanita maksimal tahun menguasai excel kirim lamaran rungkut industri', b = 'Admin toko emas pria berpengalaman penempatan pasar turi bersedia lembur domisili sekitar';
  assert.equal(mergeJobs([p('a', a)], [p('b', b)]).added, 1); assert.equal(mergeJobs([p('a', a)], [p('c', a)]).added, 0);
});
test('status tidak menganggap semua aktif', () => {
  const now = new Date('2026-12-30T03:00:00Z');
  assert.equal(setStatus(li('a'), now).status, 'Belum Terverifikasi');
  assert.equal(setStatus(li('a', { closed: false, checkedAt: '2026-12-29T00:00:00Z' }), now).status, 'Aktif');
  assert.equal(setStatus(li('a', { closed: false, checkedAt: '2026-12-29T00:00:00Z', deadline: '2026-12-29' }), now).status, 'Kedaluwarsa');
  assert.equal(setStatus(li('a', { eventDate: '2026-12-19' }), now).status, 'Kedaluwarsa');
  assert.equal(setStatus(li('a', { publishedAt: '2026-10-01T00:00:00Z' }), now).status, 'Kedaluwarsa');
});
test('postingan tanpa posisi jelas dilewati', () => {
  assert.equal(postToJob({ platform: 'TikTok', id: 1, url: 'u', text: 'LOKER NON PENGALAMAN GAJI SAMPAI 7 JUTA' }), null);
});
