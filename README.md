# ITLG Web

Portal praktikum ITLG (Fasilkom-TI USU) untuk praktikan, asisten lab, laboran, dan dosen. Web ini memakai **database Supabase yang sama dengan ITLG Mobile**, jadi data di web dan aplikasi selalu sama.

## Menjalankan

Butuh Node.js 20.9 atau lebih baru.

```bash
npm install
cp .env.example .env.local   # lalu isi URL dan kunci publik Supabase
npm run dev
```

Buka http://localhost:3000 dan masuk dengan akun yang sama seperti di aplikasi mobile.

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi |
| `npm start` | Menjalankan hasil build |
| `npm run lint` | Memeriksa kode |

## Variabel lingkungan

| Nama | Isi |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase, sama dengan ITLG Mobile |
| `NEXT_PUBLIC_SUPABASE_KEY` | Kunci publik (publishable), sama dengan ITLG Mobile |

Jangan pernah memasukkan kunci `service_role` ke proyek ini. Hak akses data dijaga aturan RLS dan fungsi di `supabase/schema.sql` milik ITLG Mobile.

## Struktur

```
app/(masuk)      halaman masuk dan lupa kata sandi
app/(portal)     halaman tiap peran: praktikan, aslab, laboran, dosen
components       komponen tampilan yang dipakai bersama
lib/data.tsx     memuat data, sesi masuk, dan pembaruan realtime
lib/hitung.ts    perhitungan nilai, kehadiran, dan jadwal (sama dengan mobile)
lib/aksi         semua perubahan data ke Supabase
```

## Catatan

- Kamera (pindai QR) dan lokasi hanya aktif di `localhost` atau alamat HTTPS.
- Akurasi lokasi laptop sering rendah. Bila ditolak, praktikan memakai pindai QR.
- Nilai kuis dan ujian dihitung di server; kunci jawaban tidak dikirim ke praktikan yang belum mengerjakan.
