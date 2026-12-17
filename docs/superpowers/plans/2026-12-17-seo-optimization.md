# SEO Optimization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enam perbaikan SEO untuk situs satu halaman Bandeng Presto Pak Brengos: structured data, konten tipis, heading, FAQ, meta OG, dan title.

**Architecture:** Semua perubahan di dua file yang sudah ada (`src/layouts/Layout.astro` dan `src/pages/index.astro`) plus `astro.config.mjs`. JSON-LD ditulis inline dengan `set:html`, tanpa dependensi. URL absolut diambil dari `import.meta.env.SITE` yang diset di `astro.config.mjs`.

**Tech Stack:** Astro 7 (static output), tanpa framework tambahan. `@img/sharp-wasm32` (devDependency) hanya agar build bisa dijalankan di Termux untuk verifikasi.

**Spec:** Tidak ada dokumen spec terpisah; keputusan desain tercatat di bagian Design di bawah.

## Design (keputusan yang sudah disetujui)

- **Harga tidak ditampilkan.** Pemilik tidak bisa mengubah angka di situs statis tanpa deploy ulang; katalog WhatsApp sudah jadi sumber harga yang dia kelola sendiri. Web hanya menunjuk ke katalog/chat.
- **Jam layanan: buka setiap hari 06.00–21.00 WIB** (dikonfirmasi pemilik).
- **FAQ berupa draf** yang direvisi pemilik setelah review rencana ini.
- **Title baru:** `Bandeng Presto Pak Brengos Asli Juwana, Kudus | Dibyo Makmur` (60 karakter; kata kunci lokal "Kudus" masuk, "by" diganti pemisah `|` agar muat).
- **H2 baru** (keputusan pemilik): "Produk kami" → "Olahan bandeng"; "Cara pesan" → "Cara pesan olahan bandeng". "Hubungi kami" tetap (navigasi, bukan target kata kunci).
- **Tidak ditambahkan** (sadar-sadar dikecualikan): `llms.txt`, tag Twitter Card, `geo` JSON-LD (koordinat tidak diketahui), hari operasional spesifik di JSON-LD sampai dikonfirmasi.

## Global Constraints

- Bahasa Indonesia ragam santai, sapaan "kamu"; ikuti larangan di skill `bahasa-inti` (tanpa em dash gaya, tanpa frasa klise).
- Jangan mengarang fakta: hanya data dari pemilik/repo (alamat, WA 0812 1592 6189, jam 06.00–21.00 WIB, empat produk). Tanpa harga, tanpa koordinat, tanpa klaim sertifikasi.
- Title 50–60 karakter; meta deskripsi tidak berubah (134 karakter, sudah pas).
- Semua URL absolut di JSON-LD dan `og:*` dibangun dari `import.meta.env.SITE`; tidak ada URL domain hardcode baru di file `.astro`.
- `public/robots.txt` dan `public/sitemap.xml` tidak diubah.
- Commit per task, pesan bahasa Indonesia polos tanpa prefix konvensional (mengikuti riwayat repo).
- Build lokal Termux berhenti di tahap optimasi gambar kalau sharp native tidak ada; Task 1 memasang fallback wasm supaya build hijau. Jika wasm gagal juga, verifikasi jatuh ke grep `dist/` (Astro tetap menghasilkan HTML sebelum tahap gambar).

## Review Focus

- **JSON-LD tidak valid JSON** (typo saat edit manual) → Google mengabaikannya diam-diam. Test: parse semua blok `application/ld+json` di `dist/index.html` dengan `JSON.parse` (Task 5 dan 6).
- **`og:image` tetap relatif** kalau `site` lupa diset → kartu share kosong. Test: grep `dist/index.html` memastikan `og:image` diawali `https://` (Task 2).
- **FAQPage JSON-LD tidak cocok dengan teks FAQ yang terlihat** → Google menghukum ketidakcocokan. Test: jumlah pertanyaan di skema == jumlah `<dt>` di halaman (Task 5).
- **Jam/tanggal di teks dan JSON-LD tidak konsisten** → data jam di JSON-LD/teks menyesatkan. Test: teks "Buka setiap hari 06.00–21.00 WIB" di halaman == `openingHours: 'Mo-Su 06:00-21:00'` di JSON-LD (Task 4 dan 6).
- **Build lokal gagal sehingga verifikasi dilewati** → perubahan terkirim tanpa diperiksa. Test: Task 1 wajib menghasilkan build exit 0 atau keputusan terdokumentasi untuk pakai grep dist.

---

### Task 1: Aktifkan `site` dan build lokal hijau

**Files:**
- Modify: `astro.config.mjs`
- Modify: `package.json`, `pnpm-lock.yaml` (via pnpm)

**Interfaces:**
- Produces: `import.meta.env.SITE` = `https://bandeng-pak-brengos.vercel.app` (dipakai Task 2, 5, 6).

- [ ] **Step 1: Tambahkan `site` ke config**

Di `astro.config.mjs`, tambahkan properti `site` pada `defineConfig`:

```js
site: 'https://bandeng-pak-brengos.vercel.app',
```

- [ ] **Step 2: Pasang fallback sharp wasm untuk build Termux**

Run: `pnpm add -D @img/sharp-wasm32`
Expected: instalasi sukses tanpa kompilasi native.

- [ ] **Step 3: Build dan pastikan hijau**

Run: `pnpm build`
Expected: exit 0, tidak ada error `Could not find Sharp`. Jika wasm tetap gagal, catat di commit message dan lanjut — semua verifikasi berikutnya pakai grep `dist/`.

- [ ] **Step 4: Commit**

```bash
git add astro.config.mjs package.json pnpm-lock.yaml
git commit -m "Set site di astro config dan pasang sharp wasm untuk build lokal"
```

### Task 2: Meta OG absolut dan title baru

**Files:**
- Modify: `src/layouts/Layout.astro` (baris meta di `<head>`)

**Interfaces:**
- Consumes: `import.meta.env.SITE` dari Task 1.
- Produces: konstanta `DESC` (deskripsi meta) yang dipakai dua tag; title baru dipakai konsisten di `<title>` dan `og:title`.

- [ ] **Step 1: Naikkan deskripsi ke konstanta dan pakai untuk dua meta**

Di frontmatter `Layout.astro`, tambahkan:

```astro
const SITE = import.meta.env.SITE;
const DESC = 'Bandeng presto, presto crispy, otak-otak, dan kinco bandeng dari Pak Brengos by Dibyo Makmur, Loram Kulon, Kudus. Pesan lewat WhatsApp.';
```

Ganti isi `meta name="description"` menjadi `{DESC}`, dan tambahkan `<meta property="og:description" content={DESC}>` serta `<meta property="og:type" content="website">` di sebelahnya.

- [ ] **Step 2: URL absolut dari `SITE`**

Ganti `og:url` dan `rel="canonical"` yang hardcode menjadi `content={new URL('/', SITE).href}` dan `href={new URL('/', SITE).href}`.

Untuk `og:image` (sekarang `content={presto.src}` yang relatif): ganti dengan `content={new URL(presto.src, SITE).href}`.

- [ ] **Step 3: Title baru di dua tempat**

Ganti `<title>` dan `og:title` menjadi:

```
Bandeng Presto Pak Brengos Asli Juwana, Kudus | Dibyo Makmur
```

- [ ] **Step 4: Build dan verifikasi**

Run: `pnpm build && grep -oE '(og:image|og:url|og:description)" content="[^"]*"' dist/index.html && grep -o '<title>[^<]*</title>' dist/index.html`
Expected: `og:image`, `og:url` diawali `https://bandeng-pak-brengos.vercel.app/`, `og:description` berisi teks `DESC`, title = string di Step 3.

- [ ] **Step 5: Commit**

```bash
git add src/layouts/Layout.astro
git commit -m "Buat URL meta OG absolut dan rapikan title dengan lokasi Kudus"
```

### Task 3: Heading H2 memuat kata kunci

**Files:**
- Modify: `src/pages/index.astro` (2 baris heading)

- [ ] **Step 1: Ganti dua H2**

- `<h2>Produk kami</h2>` → `<h2>Olahan bandeng</h2>`
- `<h2>Cara pesan</h2>` → `<h2>Cara pesan olahan bandeng</h2>`

- [ ] **Step 2: Build dan verifikasi**

Run: `pnpm build && grep -o 'Olahan bandeng\|Cara pesan olahan bandeng' dist/index.html | wc -l`
Expected: `2` (pakai `grep -o | wc -l` karena HTML hasil build satu baris; `grep -c` menghitung baris, bukan kemunculan)

- [ ] **Step 3: Commit**

```bash
git add src/pages/index.astro
git commit -m "Beri kata kunci pada heading produk dan cara pesan"
```

### Task 4: Jam layanan di halaman

**Files:**
- Modify: `src/pages/index.astro` (seksi `#alamat`)

**Interfaces:**
- Consumes: jam layanan buka setiap hari 06.00–21.00 WIB (dikonfirmasi pemilik).

- [ ] **Step 1: Tambah baris jam layanan di blok alamat**

Di dalam `<address>`, setelah baris alamat dan sebelum `<a ... Buka di Google Maps>`, tambahkan satu baris:

```html
<br />
Buka setiap hari 06.00–21.00 WIB.
```

- [ ] **Step 2: Build dan verifikasi**

Run: `pnpm build && grep -o 'Buka setiap hari 06.00' dist/index.html | wc -l`
Expected: `1`

- [ ] **Step 3: Commit**

```bash
git add src/pages/index.astro
git commit -m "Tampilkan jam layanan di bagian alamat"
```

### Task 5: Seks FAQ (draf) + skema FAQPage

**Files:**
- Modify: `src/pages/index.astro` (seksi baru + JSON-LD)
- Modify: `src/layouts/Layout.astro` (CSS minimal untuk FAQ)

**Interfaces:**
- Produces: skema FAQPage dengan `mainEntity` yang jumlahnya sama dengan `<dt>` di halaman (dipakai test Review Focus).

- [ ] **Step 1: Tambah CSS FAQ**

Di blok `<style is:global>` `Layout.astro`, ikuti pola `.steps` yang sudah ada:

```css
.faq{display:grid;gap:28px;max-width:820px}
.faq div{border-top:2px solid var(--emas);padding-top:20px}
.faq dt{font:700 1.25rem/1.3 Fraunces,serif;margin-bottom:10px}
.faq dd{margin:0}
```

- [ ] **Step 2: Tambah seksi FAQ setelah "Cara pesan"**

Draf — teks ini yang direvisi pemilik:

```astro
<section id="tanya">
  <div class="head">
    <h2>Pertanyaan sebelum pesan</h2>
  </div>
  <dl class="faq">
    <div><dt>Bandeng presto itu apa?</dt>
      <dd>Bandeng presto adalah makanan khas Indonesia yang berasal dari Jawa Tengah, berupa ikan bandeng yang dimasak hingga duri dan tulangnya menjadi sangat lunak dan dapat dimakan.</dd></div>
    <div><dt>Harga bandeng presto berapa?</dt>
      <dd>Harga terbaru ada di katalog WhatsApp dan disepakati langsung saat chat. Buka katalog atau chat ke 0812 1592 6189.</dd></div>
    <div><dt>Jam berapa bukanya?</dt>
      <dd>Buka setiap hari 06.00–21.00 WIB.</dd></div>
    <div><dt>Bisa dikirim atau ambil langsung?</dt>
      <dd>Bisa dikirim ke alamatmu, bisa juga ambil langsung di rumah di Loram Kulon, Kudus. Rinciannya disepakati saat chat.</dd></div>
    <div><dt>Pesanannya lewat mana?</dt>
      <dd>Pilih produk di halaman ini, tekan "Pesan via WhatsApp", daftar pesanannya sudah terisi otomatis di chat.</dd></div>
  </dl>
</section>
```

- [ ] **Step 3: Tambah JSON-LD FAQPage di akhir `index.astro`**

Di dalam `<Layout>`, setelah `<div class="bar">`:

```astro
<script type="application/ld+json" is:inline set:html={JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: 'Bandeng presto itu apa?', acceptedAnswer: { '@type': 'Answer', text: 'Bandeng presto adalah makanan khas Indonesia yang berasal dari Jawa Tengah, berupa ikan bandeng yang dimasak hingga duri dan tulangnya menjadi sangat lunak dan dapat dimakan.' } },
    { '@type': 'Question', name: 'Harga bandeng presto berapa?', acceptedAnswer: { '@type': 'Answer', text: 'Harga terbaru ada di katalog WhatsApp dan disepakati langsung saat chat. Buka katalog atau chat ke 0812 1592 6189.' } },
    { '@type': 'Question', name: 'Jam berapa bukanya?', acceptedAnswer: { '@type': 'Answer', text: 'Buka setiap hari 06.00–21.00 WIB.' } },
    { '@type': 'Question', name: 'Bisa dikirim atau ambil langsung?', acceptedAnswer: { '@type': 'Answer', text: 'Bisa dikirim ke alamatmu, bisa juga ambil langsung di rumah di Loram Kulon, Kudus. Rinciannya disepakati saat chat.' } },
    { '@type': 'Question', name: 'Pesanannya lewat mana?', acceptedAnswer: { '@type': 'Answer', text: 'Pilih produk di halaman ini, tekan "Pesan via WhatsApp", daftar pesanannya sudah terisi otomatis di chat.' } },
  ],
})} />
```

- [ ] **Step 4: Build dan verifikasi skema + kecocokan**

Run:

```bash
pnpm build && node -e "
const h = require('fs').readFileSync('dist/index.html', 'utf8');
const blocks = [...h.matchAll(/<script type=\"application\/ld\+json\">(.*?)<\/script>/gs)];
const faq = blocks.map(m => JSON.parse(m[1])).find(x => x['@type'] === 'FAQPage');
const dt = (h.match(/<dt>/g) || []).length;
if (faq.mainEntity.length !== dt) throw new Error('skema ' + faq.mainEntity.length + ' != dt ' + dt);
console.log('FAQPage valid, ' + dt + ' pertanyaan cocok');
"
```

Expected: `FAQPage valid, 5 pertanyaan cocok` (jumlah ikut revisi pemilik).

- [ ] **Step 5: Commit**

```bash
git add src/pages/index.astro src/layouts/Layout.astro
git commit -m "Tambah seksi FAQ dan skema FAQPage"
```

### Task 6: JSON-LD LocalBusiness

**Files:**
- Modify: `src/layouts/Layout.astro` (satu blok script di `<head>`)

**Interfaces:**
- Consumes: `SITE` dari Task 2.

- [ ] **Step 1: Tambah skema LocalBusiness di head**

Setelah `og:url` di `<head>`:

```astro
<script type="application/ld+json" is:inline set:html={JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: 'Bandeng Presto Pak Brengos',
  alternateName: 'Dibyo Makmur',
  url: new URL('/', SITE).href,
  image: new URL('/profil-bandeng.jpg', SITE).href,
  telephone: '+6281215926189',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Dukuh Nongko Payak RT.05/RW.04, Kauman, Loram Kulon',
    addressLocality: 'Kudus',
    addressRegion: 'Jawa Tengah',
    addressCountry: 'ID',
  },
  openingHours: 'Mo-Su 06:00-21:00',
})} />
```

- [ ] **Step 2: Build dan verifikasi**

Run:

```bash
pnpm build && node -e "
const h = require('fs').readFileSync('dist/index.html', 'utf8');
const blocks = [...h.matchAll(/<script type=\"application\/ld\+json\">(.*?)<\/script>/gs)];
const lb = blocks.map(m => JSON.parse(m[1])).find(x => x['@type'] === 'LocalBusiness');
if (!lb) throw new Error('LocalBusiness tidak ditemukan');
if (!lb.image.startsWith('https://') || !lb.url.startsWith('https://')) throw new Error('URL tidak absolut');
console.log('LocalBusiness valid');
"
```

Expected: `LocalBusiness valid`

- [ ] **Step 3: Commit**

```bash
git add src/layouts/Layout.astro
git commit -m "Tambah structured data LocalBusiness"
```

---

## Setelah keenam task

Push ke `main` (Vercel auto-deploy), lalu di Search Console: URL Inspection → minta indeks ulang. Verifikasi skema bisa dilihat di [Rich Results Test](https://search.google.com/test/rich-results) untuk URL tayang.

## Catatan yang tidak dikerjakan di rencana ini

- Google Business Profile dan ulasan (di luar kode, tetap penentu terbesar peringkat lokal).
- Harga di halaman (keputusan: tidak, lihat Design).
- `@astrojs/sitemap`, `llms.txt`, Twitter Card (nilainya kecil untuk situs satu halaman).
