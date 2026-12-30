// Membuat satu file HTML berisi aplikasi + data lowongan hari ini, untuk dikirim lewat chat atau email.
import fs from 'node:fs';
const html = fs.readFileSync('index.html', 'utf8'), js = fs.readFileSync('data/jobs.js', 'utf8');
fs.writeFileSync('Career-Bloom-untuk-teman.html', html.replace('<body>', () => `<body><script>window.CB_SINGLE_FILE=true;${js}</script>`));
console.log('Selesai: Career-Bloom-untuk-teman.html');
