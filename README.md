# Career Bloom

Dashboard cari kerja: menemukan lowongan dari Instagram, Threads, Facebook, TikTok, dan LinkedIn, lalu mencatat lamaran, interview, dan follow-up.

## Memakai

Buka websitenya, isi nama, posisi, dan lokasi. Setiap orang yang membuka link punya data sendiri di perangkatnya. Tidak ada yang bisa melihat catatan lamaran orang lain.

## Membuat versi sendiri (untuk teman)

1. Di GitHub, tekan **Fork** pada repository ini.
2. **Settings → Pages → Deploy from a branch → main**, lalu Save. Linknya muncul setelah beberapa menit.
3. Tab **Actions** → aktifkan workflow → **Cari lowongan harian** → **Run workflow**. Setelah itu berjalan sendiri setiap pagi sekitar 06.17 WIB.
4. Ubah akun, kata kunci, dan kota di `config/pencarian.json`.

## API key SocialTap (opsional, disarankan)

Tanpa key, SocialTap memberi 25 permintaan gratis per hari per alamat internet. Server GitHub dipakai bersama banyak orang, jadi jatah itu bisa sudah habis. Bila begitu, workflow gagal dan data lama tetap aman.

1. Daftar di https://socialtap.dev/signup/ (100 kredit gratis, tanpa kartu).
2. Repository → **Settings → Secrets and variables → Actions → New repository secret**, nama `SOCIALTAP_API_KEY`.

Jangan pernah menaruh key di `index.html` atau file lain. Pengaturan bawaan memakai sampai 23 kredit per hari (sekitar 700 per bulan). Kurangi lewat `batasPermintaanPerHari`.

## Menjalankan di komputer

Perlu Node.js 20 ke atas.

    npm install --ignore-scripts
    npm run cari                     # cari lowongan
    npm run cari -- "admin gresik"   # dengan kata kunci tambahan
    npm run bungkus                  # buat satu file HTML untuk dikirim
    npm test

## Arti status

- **Aktif**: sumbernya masih membuka lamaran saat dicek, paling lama 7 hari lalu.
- **Belum Terverifikasi**: belum dipastikan. Cek sumber asli.
- **Kedaluwarsa**: deadline atau tanggal kerjanya lewat, ditutup, atau diposting lebih dari 45 hari lalu.

Lowongan tanpa posisi yang jelas dilewati, bukan ditebak. Nomor telepon disamarkan; lihat di postingan asli.

## Website perusahaan

Isi `halamanKarirPerusahaan` dengan alamat halaman lowongan. Hanya halaman yang menyediakan data terstruktur JobPosting yang bisa dibaca.
