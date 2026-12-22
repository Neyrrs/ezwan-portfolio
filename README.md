# Portofolio Ezwan Ibnu Yassar

Next.js dan satu mesin partikel WebGL2 tulisan sendiri.

```
npm install
npm run dev      # http://localhost:4321
npm run build    # lalu: npm start
```

## Mengubah isi

Semua teks, tanggal, proyek, dan sertifikat ada di `lib/content.ts`, dalam bahasa Inggris (`/`) dan Indonesia (`/id`).

- **Link proyek:** isi `url` pada proyeknya. Kalau kosong, tombolnya tidak muncul.
- **Musik:** simpan lagunya sebagai `public/music.mp3` (atau `music.m4a`), lalu `npm run build`. Tanpa file itu tombol musiknya tidak muncul. Judulnya ada di `music` di `lib/content.ts`.
- **CV:** ganti `public/docs/CV-Ezwan-Ibnu-Yassar.pdf`.
- **Screenshot dan sertifikat:** `node scripts/assets.mjs <folder public lama>` mengubahnya ke WebP.
- **Potret titik di pembuka:** ganti `scripts/src/bass-cut.png` (latar transparan), lalu `node scripts/portraits.mjs`.
- **Foto di bagian kontak:** ganti `scripts/src/front-cut.png` (latar transparan), lalu `node scripts/photo.mjs`.

## Sebelum online

Alamat situs ada di `site` di `lib/content.ts`, atau ditimpa lewat `NEXT_PUBLIC_SITE_URL`. Judul dan deskripsi untuk hasil pencarian ada di `ui.title` dan `ui.description`.
