# Daynest — Design System & Product Design Specification

| Document Information | Detail |
|---|---|
| Product | Daynest — Mindful Productivity Web App |
| Product Version | 1.0.0 |
| Design Revision | 1.0 |
| Document Date | 5 Desember 2026 |
| Status | Phase 0 — Ready for Owner Review |
| Source of Truth | `docs/PRD.md` Revision 2.0 |
| Design Direction | Mindful Productivity — Organic Editorial |
| Platform | Responsive Web App & PWA |
| Language | Bahasa Indonesia (UI copy), English (product terms) |
| Phase Scope | Product planning, design system, page design, Phase 1 preparation |

---

## 0. Cara Membaca Dokumen Ini

### 0.1 Otoritas Dokumen

- `docs/PRD.md` adalah single source of truth untuk scope, functional requirements, business rules, authentication, role management, security, database, roadmap, dan acceptance criteria.
- `docs/DESIGN.md` adalah single source of truth untuk visual identity, typography, color, component design, page layout, responsive behavior, motion, interaction, dan asset usage.
- Jika terdapat konflik antara DESIGN.md dan PRD.md, PRD.md menang. Konflik tersebut harus dilaporkan, bukan diselesaikan diam-diam.
- Dokumen ini tidak menambah fitur. Semua elemen visual yang dijelaskan harus memiliki dasar di PRD.

### 0.2 Status Label

| Label | Arti |
|---|---|
| Final | Keputusan desain untuk Phase 0; siap diimplementasikan pada Phase 1. |
| Pending owner | Membutuhkan keputusan atau persetujuan pemilik produk. |
| Pending asset | Bergantung pada aset yang belum tersedia. |
| Phase 1 | Disiapkan pada Phase 1, bukan Phase 0. |
| Deferred | Fitur Could Have; tidak menghambat v1.0.0. |

### 0.3 Istilah

- **Shell**: kerangka aplikasi (sidebar, header, bottom navigation, content area).
- **Surface**: bidang visual tempat konten diletakkan.
- **Token**: nilai desain yang dinamai dan dipakai ulang.
- **Primitive**: nilai dasar (mis. `forest-700`).
- **Semantic token**: token yang menyatakan peran (mis. `text-primary`).
- **Pattern**: susunan komponen yang berulang untuk fungsi tertentu.
- **Immersive surface**: tampilan tanpa shell untuk Focus dan Breathe.

### 0.4 Ruang Lingkup Phase 0

Dokumen ini hanya merencanakan. Tidak ada scaffolding, dependency, migration, Supabase, akun, source code aplikasi, deployment, atau commit pada Phase 0. Folder audio dan aset visual baru dibuat pada Phase 1.

---

## 1. PRD Validation

### 1.1 Hasil Validasi

PRD Revision 2.0 dinyatakan **lengkap dan dapat dijadikan dasar desain**. Tidak ada fitur yang ditambahkan atau dihapus. Validasi mencakup:

| Area | Hasil |
|---|---|
| Scope fitur | 21 core features dan supporting features terbaca konsisten dengan roadmap. |
| Role | Tepat dua role: `user` dan `admin`; pengunjung anonim bukan role database. |
| Route | Public, authenticated, owner-only, dan admin routes terdefinisi. |
| Task model | Atribut, status, overdue, Inbox, Today, Upcoming, Completed, matrix konsisten. |
| Prioritas | P1–P4 berbasis Eisenhower; rekomendasi rule-based; bisa di-override. |
| Focus | Pomodoro, Custom Timer, Stopwatch; timestamp-based; audio opsional. |
| Journal | Private, autosave, Brain Dump, Brain Dump to Task, tanpa AI. |
| Breathing | Gentle default; teknik tahan napas menunggu peninjauan keamanan. |
| Admin | Aggregate analytics, feedback, sanitized errors; tanpa data pribadi pengguna lain. |
| PWA | Manifest, icons, service worker, offline fallback, private cache dilarang. |

### 1.2 Temuan, Gap, dan Keputusan Desain

Temuan berikut bukan perubahan scope. Semuanya diselesaikan di level desain atau ditandai untuk keputusan pemilik produk.

| ID | Temuan | Dampak | Resolusi desain | Status |
|---|---|---|---|---|
| V-01 | File PRD tersimpan sebagai `docs/prd.md`, sedangkan PRD dan instruksi menyebut `docs/PRD.md`. Windows tidak membedakan huruf besar/kecil, tetapi Git di lingkungan case-sensitive bisa membedakan. | Rendering lokal aman; risiko inkonsistensi nama file saat deploy/CI. | Pertahankan isi PRD. Rename menjadi `PRD.md` diusulkan pada Phase 1 setelah persetujuan. | Pending owner |
| V-02 | Daily Reflection adalah bagian Journal (FR-17), tetapi tidak memiliki route khusus di §10.2. | Perlu kejelasan letak halaman. | Daily Reflection menggunakan `/journal/new?type=morning` atau `?type=evening`, dan `/journal/[id]` untuk membuka refleksi tersimpan. Tidak menambah route baru. Today menampilkan kartu refleksi. | Final, mohon dikonfirmasi |
| V-03 | Admin diarahkan ke `/admin` (FR-7.8), tetapi admin juga boleh memakai fitur produktivitas untuk dirinya sendiri (FR-6.2). | Admin membutuhkan akses ke dua shell. | Admin login default ke `/admin`. Admin layout memiliki aksi “Buka ruang kerja” ke `/today`. User layout hanya menampilkan tautan Admin bagi role admin. | Final |
| V-04 | PRD menetapkan light/dark mode, tetapi hanya memberi satu palette. | Dark mode membutuhkan token turunan. | DESIGN.md menetapkan semantic token light dan dark yang diturunkan dari palette PRD, dengan kontras terverifikasi. | Final |
| V-05 | Olive Leaf `#8B9D77` (2,63:1) dan Terracotta `#C58F76` (2,50:1) tidak lolos AA sebagai teks di Warm Paper. | Tidak boleh dipakai untuk teks kecil. | Warna asli dipertahankan untuk ilustrasi, fill, dan aksen besar. Teks memakai varian gelap `olive-700` dan `clay-700`. | Final |
| V-06 | PRD menyebut “Organic Editorial Wellness”; instruksi produk menyebut “Organic Editorial Design”. | Naming tidak seragam. | Nama resmi arah desain: **Mindful Productivity — Organic Editorial**. “Wellness” dipakai sebagai deskripsi suasana, bukan nama sistem. | Final |
| V-07 | “Avatar selection” (FR-23) tidak menjelaskan apakah upload atau preset. | Perlu keputusan UI dan storage. | Desain memakai 6 avatar preset original (SVG) + fallback inisial. Tidak ada upload foto pada v1.0.0. | Pending owner |
| V-08 | Calendar dan Weekly Review berstatus Should Have, tetapi muncul di secondary navigation. | Navigasi bisa menampilkan fitur yang belum siap. | Progressive disclosure: item navigasi hanya tampil setelah fitur aktif. Tidak ada placeholder “coming soon” yang permanen. | Final |
| V-09 | `/focus` bersifat public, sedangkan Focus ada di primary navigation user. | Perlu varian guest dan user. | Guest dapat memakai timer tanpa task dan tanpa penyimpanan. Banner halus menjelaskan bahwa riwayat dan task memerlukan login. | Final |
| V-10 | Box Breathing tercantum, tetapi harus dinonaktifkan sampai peninjauan keamanan (FR-20, BR-37). | Teknik tidak boleh bisa dipilih. | Tampilkan sebagai opsi nonaktif dengan penjelasan singkat, tanpa janji tanggal. Gentle Breathing menjadi default. | Final; safety review required |
| V-11 | Support page tidak menyebut kanal kontak. | Tidak boleh mengarang email/chat. | Support berisi FAQ statis, panduan keselamatan, tautan Privacy/Terms, dan CTA Feedback (perlu login). Kanal kontak resmi ditetapkan pemilik produk. | Pending owner |
| V-12 | Presentasi Task Detail tidak ditentukan (page, modal, atau drawer). | Berpengaruh pada deep link dan mobile. | `/tasks/[id]` adalah halaman. Di desktop, detail dapat tampil sebagai inspector 480px; di mobile menjadi halaman penuh. | Final |
| V-13 | Route `/tasks/matrix` disebut “Eisenhower Matrix” di daftar halaman. | Label navigasi bisa berbeda. | Label navigasi “Matrix”; judul halaman “Eisenhower Matrix”. | Final |
| V-14 | “User Statistics” di admin bisa disalahartikan sebagai daftar pengguna. | Bertentangan dengan larangan akses data pribadi. | Halaman hanya menampilkan agregat. Tidak ada user directory, email, atau drill-down individual. | Final |
| V-15 | Ukuran PWA icons tidak ditetapkan. | Implementasi manifest bisa tidak lengkap. | Tetapkan 192, 512, maskable 512, apple-touch 180, favicon 32, dan SVG. | Final |
| V-16 | “Today” bergantung pada zona waktu, tetapi timezone disimpan di preferences. | Batas hari bisa berbeda dari browser. | Gunakan timezone pengguna; jika belum diatur, gunakan zona waktu browser. Tampilkan tanggal lokal di header Today. | Final |
| V-17 | Support ada di secondary navigation user, tetapi route-nya public. | Shell user membuka halaman public. | Dipertahankan; Support dibuka di tab/route public dengan header public. Kembali ke aplikasi tersedia jika sesi aktif. | Final |
| V-18 | Tidak ada spesifikasi loading, empty, error, dan success di PRD. | Kualitas pengalaman tidak konsisten. | DESIGN.md menetapkan pola global dan state per halaman. | Final |
| V-19 | Tidak ada route 403/404 yang eksplisit. | Perlu state untuk akses ditolak dan data tidak ditemukan. | Tambahkan utility pages 403 dan 404 di dalam shell; bukan fitur produk baru. | Final |
| V-20 | Recurring Tasks, reminders, dan browser notifications adalah Could Have. | Desain bisa keluar scope. | Ditandai Deferred. Tidak ada UI aktif pada v1.0.0 sampai diimplementasikan. | Deferred |

### 1.3 Guardrail Scope

Desain **tidak boleh** memperkenalkan:

- Nature sounds, audio mixer, grounding, meditation library, sleep tracker, habit tracker, mood tracker, kuis, academy.
- AI chatbot, AI task generator, AI journal analysis, sentiment analysis.
- Mental health scoring, productivity score, diagnosis, therapy, counseling.
- Team collaboration, shared workspace, social feed, leaderboard, achievement, streak punitive.
- Payment, subscription, advertising, trial.
- Session replay, keystroke recording, atau analytics berisi isi task/jurnal.
- Role selain `user` dan `admin`.

Jika sebuah ide visual membutuhkan fitur baru, ide tersebut ditolak atau ditandai Pending owner.

### 1.4 Hierarki Produk

| Lapisan | Peran | Karakter visual |
|---|---|---|
| Task Management | Fitur utama | Utilitarian, cepat, tenang, list-first. |
| Today Dashboard | Hub harian | Editorial, personal, satu fokus utama. |
| Focus | Pendukung utama | Immersive, minim chrome, sangat fokus. |
| Journal | Pendukung | Seperti kertas catatan pribadi. |
| Breathe | Pendukung | Organik, lembut, tanpa distraksi. |
| Calendar / Weekly Review | Pendukung sekunder | Tenang, informatif, tanpa kompetisi. |
| Settings / Feedback | Utilitarian | Jelas, aman, tidak menakutkan. |
| Admin | Operasional | Profesional, padat, data-oriented. |
| Public | Akuisisi dan informasi | Naratif, editorial, hangat. |

---

## 2. Product Identity & Experience Principles

### 2.1 Brand Core

**Daynest** adalah tempat yang tenang untuk memulai hari. Produk tidak mendorong kecepatan maksimal, tetapi membantu pengguna memilih satu hal, mengerjakannya, lalu berhenti dengan lega.

- **Tagline**: *Plan your day. Find your peace.*
- **Value proposition**: Plan, prioritize, focus, reflect, and breathe.
- **Metafora**: sarang burung — tempat yang aman, hangat, terorganisir secara alami, bukan kandang.
- **Rasa yang dituju**: seperti buku catatan bagus di meja kayu dekat jendela pada pagi hari.

### 2.2 Personality

| Dimensi | Ekspresi |
|---|---|
| Tenang | Tidak berteriak; whitespace cukup; warna tidak menusuk. |
| Hangat | Kertas, kayu, dedaunan; bahasa “kamu”, bukan korporat. |
| Jujur | Tidak memanipulasi, tidak toxic positivity, tidak mengklaim lebih dari yang terbukti. |
| Terarah | Satu tindakan utama per layar; hierarki jelas. |
| Pribadi | Jurnal terasa privat; tidak ada feed sosial atau perbandingan. |
| Cakap | Task management cepat; admin efisien; bukan sekadar cantik. |

### 2.3 Tujuh Prinsip Pengalaman

1. **One thing at a time.** Setiap layar punya satu aksi utama. Today memprioritaskan task list, bukan dashboard statistik.
2. **Task first.** Fitur pendukung tidak boleh mengalahkan kecepatan membuat dan menyelesaikan task.
3. **Quiet by default.** Animasi, warna, dan suara hanya muncul saat punya tujuan.
4. **Private by design.** Jurnal dan Brain Dump terasa dan benar-benar privat; admin tidak melihatnya.
5. **Show, don’t score.** Tidak ada productivity score, ranking, atau streak yang menghukum.
6. **Recoverable.** Undo, konfirmasi, dan autosave yang jujur. Pengguna tidak boleh kehilangan tulisan.
7. **Accessible calm.** Ketenangan tidak boleh dicapai dengan mengorbankan kontras, keyboard, atau reduced motion.

### 2.4 Ketegangan Desain yang Harus Dijaga

| Ketegangan | Keputusan |
|---|---|
| Editorial vs utility | Fraunces untuk momen personal; DM Sans untuk kerja. Jangan memakai serif di tabel atau tombol. |
| Hangat vs efisien | Warm Paper dan tekstur halus untuk user; admin memakai permukaan lebih netral dan padat. |
| Tenang vs responsif | Animasi pendek dan interruptible; tidak ada transisi yang menunda input. |
| Luang vs padat | User shell lapang; admin shell padat; keduanya memakai spacing scale yang sama. |
| Personal vs aman | Bahasa hangat, tetapi klaim privasi faktual dan tidak berlebihan. |

### 2.5 Anti AI-Slop Rules

**Dilarang:**

- Gradient ungu–biru, neon, atau “SaaS glow”.
- Glassmorphism berlebihan, blur dekoratif, dan panel transparan bertumpuk.
- Grid kartu statistik di Today; kartu untuk setiap bagian halaman.
- Sudut membulat besar pada semua elemen; maksimal `radius-lg` (12px) untuk surface user.
- Shadow tebal dan berlapis; bayangan hanya untuk overlay.
- Badge dekoratif, emoji di UI, ikon 3D, ilustrasi AI generik.
- Heading raksasa yang mendorong konten keluar layar.
- Layout halaman yang identik tanpa karakter fungsi.
- Parallax, autoplay carousel, confetti, atau animasi yang mengejutkan.
- Klaim “AI-powered”, “mengubah hidup”, atau testimoni palsu.

**Pengganti:**

- Hierarki lewat ukuran huruf, ruang, garis tipis, dan satu aksen.
- Ilustrasi garis botanis original yang sederhana.
- Warna alam dengan kontras yang diverifikasi.
- Satu momen visual per halaman; sisanya ketenangan.

### 2.6 Karakter Visual per Area

| Area | Karakter | Elemen pembeda |
|---|---|---|
| Today | Editorial home | Greeting Fraunces, tanggal, Top Three bernomor, task list dengan garis pemisah. |
| Tasks | Quiet utility | Toolbar ringkas, list padat, filter sebagai chip, tanpa kartu. |
| Focus | Immersive | Deep forest canvas, timer ring, tanpa sidebar, hanya kontrol esensial. |
| Journal | Paper | Lembar tulis hangat, tipografi serif, chrome menghilang saat menulis. |
| Breathe | Organic | Orb lingkaran lembut, moss/olive, fase napas, tanpa suara alam. |
| Calendar | Grid tenang | Grid bulan, titik kategori, panel hari terpilih. |
| Weekly Review | Editorial data | Angka tabular, grafik sederhana, tanpa skor. |
| Settings | Jelas dan aman | Subnav, form tenang, destructive action terisolasi. |
| Admin | Professional | Sidebar forest gelap, tabel padat, grafik datar, tanpa ilustrasi dekoratif. |
| Public | Naratif | Hero asimetris, ilustrasi botanis, ritme section editorial. |

---

## 3. Brand & Visual Identity

### 3.1 Logo

**Konsep “Nest + Sun”.** Simbol dibentuk dari tiga lengkung horizontal yang saling menumpuk seperti sarang, dengan satu lingkaran kecil (telur/matahari) di tengahnya. Negative space antar lengkung membentuk daun abstrak. Tidak ada gradient, bayangan, atau detail 3D.

- **Wordmark**: `daynest` huruf kecil, Fraunces 600, tracking `-0.02em`. Nama produk dalam teks tetap “Daynest”.
- **Symbol**: dapat berdiri sendiri untuk favicon, PWA, dan collapsed sidebar.
- **Lockup horizontal**: symbol 28px + jarak 10px + wordmark.
- **Lockup vertikal**: untuk landing/footer dan splash.
- **Monokrom**: forest di atas paper, paper di atas forest, atau charcoal.
- **Clear space**: minimal 0,5× tinggi kapital wordmark di semua sisi.
- **Ukuran minimum**: symbol 20px; wordmark 96px lebar; lockup horizontal 120px lebar.

**Do:** gunakan SVG asli; pertahankan proporsi; gunakan versi monokrom pada foto/ilustrasi sibuk.
**Don’t:** memutar, memberi gradient, menambahkan outline, menempatkan di atas warna dengan kontras rendah, atau mengganti font wordmark.

### 3.2 Favicon dan PWA Icons

| Aset | Ukuran | Isi | Catatan |
|---|---|---|---|
| `favicon.svg` | vektor | Symbol forest di atas paper | Prioritas utama. |
| `favicon-32.png` | 32×32 | Symbol sederhana | Fallback. |
| `apple-touch-icon-180.png` | 180×180 | Forest background, paper symbol | Tanpa transparansi. |
| `pwa-192.png` | 192×192 | Forest background, paper symbol | Manifest `any`. |
| `pwa-512.png` | 512×512 | Forest background, paper symbol | Manifest `any`. |
| `pwa-maskable-512.png` | 512×512 | Forest full-bleed, symbol dalam safe zone 20% | Manifest `maskable`. |
| `pwa-monochrome-512.png` | 512×512 | Satu warna paper | Opsional, untuk themed icon Android. |

- `theme_color`: `#354839`.
- `background_color`: `#F5F3EB`.
- `display`: `standalone`.
- Icons tidak boleh berisi teks kecil; symbol harus terbaca pada 32px.

### 3.3 Ilustrasi

- **Gaya**: line art organik, stroke 1,5–2px, ujung membulat, fill flat moss/olive/sun, tanpa gradient.
- **Motif**: sarang, ranting daun, matahari pagi, bukit lembut, biji/benih.
- **Komposisi**: asimetris, banyak ruang kosong, tidak simetris kaku.
- **Penggunaan**: hero landing, halaman auth, empty state, offline, 403/404. Tidak dipakai di setiap halaman.
- **Aksesibilitas**: ilustrasi dekoratif `aria-hidden="true"`; ilustrasi yang menyampaikan informasi memiliki alt text.
- **Ukuran**: empty state 120–160px; hero 320–520px; tetap ringan (<20KB per SVG).

### 3.4 Tekstur

Tekstur kertas halus boleh dibuat dengan CSS (noise SVG inline atau repeating radial), opacity 2–4%, hanya pada background besar. Tidak boleh mengganggu teks, tidak boleh menjadi gambar berat, dan dimatikan pada reduced motion? Tekstur statis tidak perlu dimatikan, tetapi harus bisa dimatikan via `prefers-reduced-data` atau setting performa jika perlu. Tidak ada tekstur pada admin table.

### 3.5 Fotografi dan Aset Eksternal

Tidak ada fotografi pada v1.0.0. Tidak ada aset eksternal yang diunduh tanpa persetujuan. Font dan ikon memakai lisensi terbuka yang dicatat di §12.

---

## 4. Design Tokens

### 4.1 Naming Convention

```text
Primitive : --dn-{color}-{step}          contoh: --dn-forest-700
Semantic  : --dn-{role}-{property}-{state}
Component : --dn-{component}-{property}-{state}
```

Aturan:

- Komponen hanya memakai semantic token, bukan primitive langsung, kecuali untuk ilustrasi.
- State minimal: `default`, `hover`, `active`, `focus`, `disabled`, `selected`, `error`.
- Jangan membuat token baru untuk satu halaman; gunakan token yang ada.
- Nilai light/dark didefinisikan pada level semantic, bukan dengan filter atau invert.

### 4.2 Primitive Palette

Warna brand dari PRD dipertahankan. Turunan gelap/terang ditambahkan untuk aksesibilitas.

| Token | Hex | Peran | Catatan kontras |
|---|---|---|---|
| `forest-900` | `#243128` | Deep forest, focus canvas | Teks paper di atasnya sangat kuat. |
| `forest-800` | `#2C3D30` | Hover primary, focus surface | Aman untuk teks terang. |
| `forest-700` | `#354839` | Brand Forest Green, primary | 9,83:1 dengan putih. |
| `forest-600` | `#3F5745` | Primary alt, chart | Aman untuk teks putih. |
| `forest-500` | `#4F6B55` | Secondary data, icon | Bukan untuk teks kecil di paper. |
| `olive-700` | `#5E6E4F` | Teks/ikon olive yang aksesibel | Aman di paper. |
| `olive-600` | `#74855F` | Hover olive | Gunakan untuk fill/ikon. |
| `olive-500` | `#8B9D77` | Brand Olive Leaf | Dekoratif/fill; 2,63:1 di paper. |
| `olive-300` | `#B7C4A6` | Border/tint olive | Non-teks. |
| `olive-100` | `#E7ECDF` | Tint olive | Background chip. |
| `moss-500` | `#DCE3D3` | Brand Soft Moss | Wash organik, seleksi teks; teks charcoal 10,4:1. |
| `paper-50` | `#FBFAF5` | Raised surface | Lebih terang dari canvas. |
| `paper-100` | `#F5F3EB` | Brand Warm Paper, canvas | Background utama light. |
| `paper-200` | `#EFEBDF` | Subtle background | Section alternation. |
| `paper-300` | `#E7E2D5` | Muted surface | Hover list, disabled surface. |
| `paper-400` | `#D8D3C3` | Default border | Dekoratif; bukan batas kontrol. |
| `clay-700` | `#8F5B43` | Teks terracotta aksesibel | 5,05:1 di paper. |
| `clay-600` | `#A86D52` | Hover accent | Aman untuk teks putih besar. |
| `clay-500` | `#C58F76` | Brand Terracotta | Dekoratif/fill; 2,50:1 di paper. |
| `clay-300` | `#E3C0AF` | Border/tint clay | Non-teks. |
| `clay-100` | `#F3E2DA` | Tint clay | Background P1. |
| `sun-700` | `#7A5C1F` | Teks sun aksesibel | 5,60:1 di paper. |
| `sun-500` | `#D8BE83` | Chart/fill | Non-teks. |
| `sun-300` | `#E6D5A9` | Brand Morning Sun | Dekoratif/fill. |
| `sun-100` | `#F4EAD3` | Tint sun | Background P3. |
| `ink-900` | `#292F29` | Brand Charcoal, text primary | 12,33:1 di paper. |
| `ink-700` | `#3A423A` | Strong secondary text | Aman di paper. |
| `ink-500` | `#5E665C` | Text secondary | 5,35:1 di paper. |
| `ink-400` | `#667065` | Text muted | 4,64:1 di paper. |
| `ink-300` | `#8A9188` | Disabled/decorative text | Tidak untuk teks informatif. |
| `night-950` | `#161B17` | Dark canvas alt | Background dark. |
| `night-900` | `#1B211C` | Dark canvas | Background utama dark. |
| `night-850` | `#222A23` | Dark surface | Surface utama dark. |
| `night-800` | `#2A332B` | Dark raised surface | Input, card. |
| `night-700` | `#3A453B` | Dark border subtle | Dekoratif. |
| `night-600` | `#4A554B` | Dark border | Dekoratif. |
| `night-500` | `#5E6A5F` | Dark border strong alt | Non-teks. |

### 4.3 Semantic Color — Light

| Token | Nilai | Penggunaan | Kontras diverifikasi |
|---|---|---|---|
| `bg-canvas` | `paper-100` `#F5F3EB` | Background halaman | — |
| `bg-subtle` | `paper-200` `#EFEBDF` | Section alternation, zebra ringan | — |
| `bg-raised` | `paper-50` `#FBFAF5` | Surface, editor, modal | — |
| `bg-muted` | `paper-300` `#E7E2D5` | Hover list, disabled surface | — |
| `bg-inverse` | `forest-900` `#243128` | Footer, focus canvas, admin sidebar | Paper di atasnya 9,8:1+ |
| `text-primary` | `ink-900` `#292F29` | Body, judul, task title | 12,33:1 di canvas |
| `text-secondary` | `ink-500` `#5E665C` | Metadata, deskripsi | 5,35:1 di canvas |
| `text-muted` | `ink-400` `#667065` | Timestamp, helper | 4,64:1 di canvas |
| `text-inverse` | `paper-50` `#FBFAF5` | Teks di atas forest | 9,8:1+ |
| `border-subtle` | `#E3DDCC` | Garis dekoratif | Non-teks |
| `border-default` | `paper-400` `#D8D3C3` | Separator, card border | Non-teks |
| `border-strong` | `#8C8878` | Border input, kontrol | 3,20:1 di canvas |
| `primary` | `forest-700` `#354839` | Tombol utama, active nav | Putih 9,83:1 |
| `primary-hover` | `forest-800` `#2C3D30` | Hover primary | Putih 11,56:1 |
| `primary-active` | `forest-900` `#243128` | Pressed primary | Putih 12,7:1 |
| `on-primary` | `paper-50` `#FBFAF5` | Teks tombol primary | 9,83:1 |
| `secondary` | `olive-500` `#8B9D77` | Fill dekoratif, tint | Charcoal 4,69:1 |
| `secondary-strong` | `olive-700` `#5E6E4F` | Teks/ikon olive | Aman di canvas |
| `on-secondary` | `ink-900` `#292F29` | Teks di olive | 4,69:1 |
| `accent` | `clay-500` `#C58F76` | Aksen, P1 fill | Charcoal 4,93:1 |
| `accent-strong` | `clay-700` `#8F5B43` | Teks/ikon terracotta | 5,05:1 di canvas |
| `on-accent` | `ink-900` `#292F29` | Teks di clay | 4,93:1 |
| `success` | `#3E6B4A` | Status sukses | 5,55:1 di canvas |
| `success-bg` | `#E8F0E7` | Background sukses | Teks success 5,30:1 |
| `warning` | `#8A5A1F` | Peringatan | 5,31:1 di canvas |
| `warning-bg` | `#F7EDDA` | Background peringatan | Teks warning 5,07:1 |
| `error` | `#A8433A` | Error, destructive | 5,36:1 di canvas |
| `error-bg` | `#FBEAE7` | Background error | Teks error 5,11:1 |
| `info` | `#3F5B58` | Informasi | Aman untuk teks |
| `info-bg` | `#E6EEEC` | Background info | Aman untuk teks |
| `focus-ring` | `#4F6649` | Ring fokus | 5,68:1 di canvas; 4,80:1 di moss |
| `overlay` | `rgba(41,47,41,0.48)` | Scrim modal/drawer | — |
| `selection-bg` | `#DCE3D3` | Seleksi teks | Charcoal 10,4:1 |
| `selection-text` | `#292F29` | Teks terpilih | 10,4:1 |

**Catatan penting:** `olive-500` dan `clay-500` tidak boleh dipakai sebagai warna teks di paper. Gunakan `olive-700`/`clay-700`. `sun-300` hanya background/fill dengan teks charcoal (9,43:1).

### 4.4 Semantic Color — Dark

| Token | Nilai | Penggunaan | Kontras diverifikasi |
|---|---|---|---|
| `bg-canvas` | `night-900` `#1B211C` | Background halaman | — |
| `bg-subtle` | `night-950` `#161B17` | Section dalam | — |
| `bg-raised` | `night-850` `#222A23` | Surface, modal, card | — |
| `bg-muted` | `night-800` `#2A332B` | Input, hover | — |
| `bg-inverse` | `paper-100` `#F5F3EB` | Inversi | Charcoal 12,33:1 |
| `text-primary` | `#ECEAE0` | Body, judul | 13,59:1 di canvas |
| `text-secondary` | `#C3CBBF` | Metadata | >10:1 di canvas |
| `text-muted` | `#A6B0A3` | Timestamp, helper | 7,31:1 di canvas |
| `text-subtle` | `#8C978A` | Non-esensial | 5,39:1 di canvas |
| `text-inverse` | `#1B211C` | Teks di atas paper | 13,59:1 |
| `border-subtle` | `#303A31` | Garis dekoratif | Non-teks |
| `border-default` | `#3A453B` | Separator | Non-teks |
| `border-strong` | `#7C8A7E` | Border input/kontrol | 3,61:1 di surface |
| `primary` | `#B3C4A1` | Tombol utama dark | 8,84:1 di canvas |
| `primary-hover` | `#C2D1B2` | Hover | >9:1 |
| `primary-active` | `#9FB18E` | Pressed | >7:1 |
| `on-primary` | `#1B211C` | Teks tombol | 8,84:1 |
| `secondary` | `#93A57E` | Fill/aksen | 6,19:1 di canvas |
| `on-secondary` | `#1B211C` | Teks di olive | 6,19:1 |
| `accent` | `#DBA78E` | Aksen/P1 | 7,75:1 di canvas |
| `on-accent` | `#1B211C` | Teks di accent | 7,75:1 |
| `success` | `#9CC7A4` | Sukses | 8,68:1 di canvas |
| `success-bg` | `#24332A` | Background sukses | Aman |
| `warning` | `#E5C07A` | Peringatan | 9,49:1 di canvas |
| `warning-bg` | `#3A3322` | Background peringatan | Aman |
| `error` | `#E5A096` | Error | 7,65:1 di canvas |
| `error-bg` | `#3A2624` | Background error | Aman |
| `info` | `#9FC4BF` | Informasi | Aman |
| `info-bg` | `#223330` | Background info | Aman |
| `focus-ring` | `#B7C8A4` | Ring fokus | 9,22:1 di canvas |
| `overlay` | `rgba(0,0,0,0.64)` | Scrim | — |
| `selection-bg` | `#3A4A3C` | Seleksi | Teks primary aman |
| `selection-text` | `#ECEAE0` | Teks terpilih | Aman |

### 4.5 Priority Tokens

Prioritas **tidak boleh** dibedakan hanya dengan warna. Setiap indikator menampilkan huruf P1–P4 atau tanda “–”, label aksesibel, dan bentuk/ikon yang konsisten.

| Priority | Label | Light fg | Light bg | Light border | Dark fg | Dark bg | Dark border |
|---|---|---|---|---|---|---|---|
| P1 | Do First | `#8F4632` | `#F3E2DA` | `#E3C0AF` | `#E7A98F` | `#3A2A24` | `#5E3B30` |
| P2 | Schedule | `#4F6B4F` | `#E4EADF` | `#C7D4BC` | `#B4C9A5` | `#2A362B` | `#455A46` |
| P3 | Delegate | `#7C5F28` | `#F4EAD3` | `#E2D0A8` | `#E4C98C` | `#3A3322` | `#5E5230` |
| P4 | Eliminate | `#5D675D` | `#E9ECE7` | `#CBD2C8` | `#B2BAB0` | `#303631` | `#4A554B` |
| — | Unprioritized | `#667065` | transparan | `#8C8878` | `#A6B0A3` | transparan | `#5E6A5F` |

Kontras teks prioritas di background tint: P1 5,41:1; P2 4,83:1; P3 4,98:1; P4 4,94:1; unprioritized 4,64:1. Dark mode: 6,21–7,77:1.

### 4.5.1 State Tokens

| Token | Light | Dark | Penggunaan |
|---|---|---|---|
| `state-hover-overlay` | `rgba(41,47,41,0.04)` | `rgba(236,234,224,0.06)` | Hover pada row, menu item, ghost button. |
| `state-pressed-overlay` | `rgba(41,47,41,0.08)` | `rgba(236,234,224,0.10)` | Active/pressed. |
| `state-selected-bg` | `moss-500` `#DCE3D3` | `#3A4A3C` | Item terpilih, baris aktif. |
| `state-disabled-bg` | `paper-300` `#E7E2D5` | `#2A332B` | Kontrol disabled. |
| `state-disabled-text` | `ink-300` `#8A9188` | `#5E6A5F` | Teks disabled; bukan untuk informasi. |
| `state-disabled-opacity` | `0.48` | `0.56` | Ikon/fill disabled. |
| `state-loading-overlay` | `rgba(245,243,235,0.64)` | `rgba(27,33,28,0.64)` | Blocking load pada panel, bukan halaman. |

Aturan: disabled harus tetap terbaca sebagai disabled, tetapi tidak boleh menjadi satu-satunya cara menyampaikan alasan; sertakan teks/tooltip. Selected tidak boleh mengandalkan warna saja; gunakan check/ikon/aria.

### 4.6 Typography

#### Families

| Family | Peran | Weight | Fallback |
|---|---|---|---|
| **Fraunces** | Greeting, editorial heading, reflection, journal title/body, brand wordmark | 300, 400, 500, 600; italic 400 | Georgia, “Times New Roman”, serif |
| **DM Sans** | Navigation, task list, form, button, body UI, admin, table | 400, 500, 600, 700 | system-ui, -apple-system, “Segoe UI”, Roboto, sans-serif |

- Fraunces memakai `font-optical-sizing: auto`; untuk heading besar gunakan optical size tinggi, untuk journal body gunakan optical size menengah.
- DM Sans untuk semua kontrol interaktif. Jangan memakai Fraunces pada tombol, input, tabel, atau label.
- Angka timer, statistik, tanggal tabel, dan grafik memakai `font-variant-numeric: tabular-nums lining-nums`.
- Line length: body 55–75ch; journal 60–68ch; landing 45–70ch; admin table bebas selama kolom terbaca.
- Tidak ada justified text. Tidak ada letter-spacing negatif pada body.

#### Type Scale

| Token | Family | Size / Line | Weight | Tracking | Penggunaan |
|---|---|---|---|---|---|
| `display-xl` | Fraunces | `clamp(40px, 6vw, 64px)` / 1.06 | 300 | -0.02em | Landing hero. |
| `display-l` | Fraunces | `clamp(36px, 5vw, 48px)` / 1.1 | 300 | -0.02em | Hero sekunder, CTA besar. |
| `h1` | Fraunces | `clamp(32px, 4vw, 40px)` / 1.12 | 400 | -0.015em | Judul halaman user. |
| `h2` | Fraunces | `clamp(28px, 3vw, 32px)` / 1.18 | 400 | -0.01em | Section editorial, journal title. |
| `h3` | Fraunces | `24px` / 1.25 | 500 | 0 | Subsection editorial, refleksi. |
| `h4` | DM Sans | `20px` / 1.3 | 600 | 0 | Judul panel, modal. |
| `title` | DM Sans | `18px` / 1.33 | 600 | 0 | Judul kartu/list, task detail. |
| `body-l` | DM Sans | `18px` / 1.55 | 400 | 0 | Body landing, onboarding. |
| `body` | DM Sans | `16px` / 1.5 | 400 | 0 | Body UI default. |
| `body-s` | DM Sans | `14px` / 1.43 | 400 | 0 | Metadata, helper. |
| `label` | DM Sans | `14px` / 1.3 | 500 | 0.005em | Label form, tombol. |
| `caption` | DM Sans | `12px` / 1.33 | 500 | 0.01em | Timestamp, caption. |
| `overline` | DM Sans | `11px` / 1.45 | 600 | 0.12em | Label kategori section, uppercase. |
| `journal-title` | Fraunces | `32px` / 1.2 | 400 | -0.01em | Judul jurnal. |
| `journal-body` | Fraunces | `19px` / 1.68 | 400 | 0 | Isi jurnal dan refleksi. |
| `timer-xl` | DM Sans | `clamp(64px, 18vw, 160px)` / 1 | 300 | -0.02em | Fokus timer. |
| `timer-l` | DM Sans | `56px` / 1 | 400 | -0.01em | Timer sekunder, stopwatch mobile. |
| `stat` | DM Sans | `32px` / 1.12 | 500 | -0.01em | Angka Weekly Review/admin. |
| `stat-s` | DM Sans | `20px` / 1.2 | 500 | 0 | Angka ringkas. |
| `table` | DM Sans | `14px` / 1.43 | 400 | 0 | Admin table. |
| `table-head` | DM Sans | `12px` / 1.33 | 600 | 0.04em | Header tabel. |

#### Aturan Tipografi

- Maksimal dua family per layar. Fraunces tidak dipakai untuk lebih dari 3 blok teks di halaman utilitas.
- Jangan memakai font-size di bawah 12px untuk teks informatif. 11px hanya untuk overline non-esensial.
- Heading tidak boleh lebih dari 2 baris di mobile; gunakan copy yang lebih pendek.
- Journal body memakai `max-width: 68ch`; editor desktop 680px.
- Angka timer tidak boleh memakai animasi digit per digit; perbarui langsung setiap detik agar tidak goyang.
- `text-wrap: balance` hanya untuk heading; `pretty` untuk paragraf pendek.

### 4.7 Spacing Scale

Basis 4px. Tidak ada nilai acak.

| Token | px | Penggunaan |
|---|---|---|
| `space-0` | 0 | Reset. |
| `space-1` | 4 | Ikon–teks, gap mikro. |
| `space-2` | 8 | Padding chip, gap tombol. |
| `space-3` | 12 | Gap form, padding list row mobile. |
| `space-4` | 16 | Padding halaman mobile, gap default. |
| `space-5` | 20 | Padding card kecil. |
| `space-6` | 24 | Section gap, padding card. |
| `space-8` | 32 | Section gap besar, padding desktop. |
| `space-10` | 40 | Jarak antar-blok editorial. |
| `space-12` | 48 | Section landing, page top. |
| `space-16` | 64 | Hero padding, section besar. |
| `space-20` | 80 | Landing section. |
| `space-24` | 96 | Hero landing desktop. |

Semantic spacing: `page-x` 16/24/32/48; `page-y` 24/32/40; `section-gap` 32/48; `list-row-y` 12/14; `form-gap` 20; `field-gap` 8.

### 4.8 Radius

| Token | px | Penggunaan |
|---|---|---|
| `radius-xs` | 4 | Checkbox, tag kecil. |
| `radius-sm` | 6 | Input kecil, chip. |
| `radius-md` | 8 | Tombol, input, select. |
| `radius-lg` | 12 | Card, modal, panel. |
| `radius-xl` | 16 | Surface besar, focus completion card. |
| `radius-2xl` | 20 | Bottom sheet hanya sudut atas. |
| `radius-full` | 9999 | Avatar, orb, switch, dot. |

Aturan: user surface maksimal 12px; admin 8px; tidak semua elemen harus membulat. Tombol tidak memakai pill kecuali chip filter.

### 4.9 Elevation

| Token | Nilai | Penggunaan |
|---|---|---|
| `shadow-0` | none | Default; gunakan border/garis. |
| `shadow-1` | `0 1px 2px rgba(41,47,41,0.06)` | Sticky header, raised row. |
| `shadow-2` | `0 4px 12px rgba(41,47,41,0.08)` | Dropdown, popover, task drag. |
| `shadow-3` | `0 12px 32px rgba(41,47,41,0.12)` | Modal, drawer. |
| `shadow-focus` | `0 0 0 2px var(--dn-focus-ring-offset), 0 0 0 4px var(--dn-focus-ring)` | Focus ring. |

Dark mode: shadow dikurangi; gunakan `bg-raised` + `border-subtle` untuk pemisahan. Tidak ada shadow pada card biasa.

### 4.10 Motion Tokens

| Token | Nilai | Penggunaan |
|---|---|---|
| `duration-instant` | 80ms | Press, checkbox. |
| `duration-fast` | 140ms | Hover, warna, tooltip. |
| `duration-base` | 220ms | Row, modal, drawer, page. |
| `duration-slow` | 320ms | Focus completion, section. |
| `duration-deliberate` | 480ms | Break transition, landing reveal. |
| `duration-breath` | 4000ms / 6000ms | Orb inhale/exhale. |
| `ease-standard` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Default. |
| `ease-enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | Masuk. |
| `ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Keluar. |
| `ease-linear` | `linear` | Progress timer/ring. |
| `ease-breath` | `cubic-bezier(0.37, 0, 0.63, 1)` | Orb. |

### 4.11 Breakpoints & Containers

| Token | Range | Shell |
|---|---|---|
| `xs` | 0–479px | Mobile kecil; bottom nav; single column. |
| `sm` | 480–767px | Mobile besar; bottom nav; form full width. |
| `md` | 768–1023px | Tablet; sidebar icon/drawer; content 100%. |
| `lg` | 1024–1279px | Desktop kecil; sidebar expanded; right rail conditional. |
| `xl` | 1280–1535px | Desktop; right rail Today; admin tables penuh. |
| `2xl` | 1536px+ | Desktop lebar; max width tetap. |

Container: `prose` 680px; `content` 1120px; `wide` 1280px; `admin` 1440px; `landing` 1200px. Page padding: 16 / 24 / 32 / 48px.

### 4.12 Z-Index

| Layer | Nilai |
|---|---|
| Base | 0 |
| Sticky header/group | 10 |
| Sidebar | 20 |
| Header | 30 |
| Dropdown/popover | 40 |
| Drawer | 50 |
| Modal | 60 |
| Toast | 70 |
| Tooltip | 80 |
| Fullscreen/Focus | 90 |
| Skip link | 100 |

### 4.13 Iconography

- Lucide React, stroke 1,5px, ukuran 16/20/24/28.
- Ikon mengikuti warna teks; ikon status memakai semantic color.
- Ikon-only button wajib `aria-label` dan tooltip.
- Prioritas memakai huruf P1–P4, bukan hanya ikon/warna.
- Jangan memakai emoji sebagai ikon UI.
- Ikon dekoratif `aria-hidden="true"`; ikon fungsional memiliki label.

### 4.14 Data Visualization

| Series | Light | Dark | Catatan |
|---|---|---|---|
| Series 1 | `#354839` | `#B3C4A1` | Forest. |
| Series 2 | `#8B9D77` | `#93A57E` | Olive; gunakan pola jika berdampingan dengan forest. |
| Series 3 | `#C58F76` | `#DBA78E` | Terracotta. |
| Series 4 | `#D8BE83` | `#E6D5A9` | Sun. |
| Series 5 | `#6E7B76` | `#9FB0AB` | Slate. |
| Series 6 | `#9C6B52` | `#D3A28A` | Clay. |

- Grid line: `#E3DDCC` light / `#3A453B` dark; axis text `text-muted`.
- Line 2px; marker 8px; bar max 24px; radius bar 4px.
- Tidak ada 3D, gradient, shadow, atau animasi bounce.
- Setiap chart memiliki judul, unit, periode, legend, dan ringkasan teks.
- Sediakan toggle “Lihat tabel” untuk screen reader dan pengguna yang tidak bisa membaca warna.
- Jangan memakai warna saja untuk membedakan series; gunakan label langsung atau pola.

### 4.15 CSS Variable Reference

```css
:root {
  color-scheme: light;

  --dn-bg-canvas: #F5F3EB;
  --dn-bg-subtle: #EFEBDF;
  --dn-bg-raised: #FBFAF5;
  --dn-bg-muted: #E7E2D5;
  --dn-bg-inverse: #243128;

  --dn-text-primary: #292F29;
  --dn-text-secondary: #5E665C;
  --dn-text-muted: #667065;
  --dn-text-inverse: #FBFAF5;

  --dn-border-subtle: #E3DDCC;
  --dn-border-default: #D8D3C3;
  --dn-border-strong: #8C8878;

  --dn-primary: #354839;
  --dn-primary-hover: #2C3D30;
  --dn-primary-active: #243128;
  --dn-on-primary: #FBFAF5;

  --dn-secondary: #8B9D77;
  --dn-secondary-strong: #5E6E4F;
  --dn-on-secondary: #292F29;

  --dn-accent: #C58F76;
  --dn-accent-strong: #8F5B43;
  --dn-on-accent: #292F29;

  --dn-success: #3E6B4A;
  --dn-success-bg: #E8F0E7;
  --dn-warning: #8A5A1F;
  --dn-warning-bg: #F7EDDA;
  --dn-error: #A8433A;
  --dn-error-bg: #FBEAE7;
  --dn-info: #3F5B58;
  --dn-info-bg: #E6EEEC;

  --dn-focus-ring: #4F6649;
  --dn-focus-ring-offset: #F5F3EB;
  --dn-overlay: rgba(41, 47, 41, 0.48);
  --dn-selection-bg: #DCE3D3;
  --dn-selection-text: #292F29;
}

[data-theme="dark"] {
  color-scheme: dark;

  --dn-bg-canvas: #1B211C;
  --dn-bg-subtle: #161B17;
  --dn-bg-raised: #222A23;
  --dn-bg-muted: #2A332B;
  --dn-bg-inverse: #F5F3EB;

  --dn-text-primary: #ECEAE0;
  --dn-text-secondary: #C3CBBF;
  --dn-text-muted: #A6B0A3;
  --dn-text-inverse: #1B211C;

  --dn-border-subtle: #303A31;
  --dn-border-default: #3A453B;
  --dn-border-strong: #7C8A7E;

  --dn-primary: #B3C4A1;
  --dn-primary-hover: #C2D1B2;
  --dn-primary-active: #9FB18E;
  --dn-on-primary: #1B211C;

  --dn-secondary: #93A57E;
  --dn-secondary-strong: #A9BC93;
  --dn-on-secondary: #1B211C;

  --dn-accent: #DBA78E;
  --dn-accent-strong: #E7BBA5;
  --dn-on-accent: #1B211C;

  --dn-success: #9CC7A4;
  --dn-success-bg: #24332A;
  --dn-warning: #E5C07A;
  --dn-warning-bg: #3A3322;
  --dn-error: #E5A096;
  --dn-error-bg: #3A2624;
  --dn-info: #9FC4BF;
  --dn-info-bg: #223330;

  --dn-focus-ring: #B7C8A4;
  --dn-focus-ring-offset: #1B211C;
  --dn-overlay: rgba(0, 0, 0, 0.64);
  --dn-selection-bg: #3A4A3C;
  --dn-selection-text: #ECEAE0;
}

/* Immersive Focus canvas, independen dari theme aplikasi */
[data-surface="focus"] {
  --dn-bg-canvas: #243128;
  --dn-bg-raised: #2C3D30;
  --dn-text-primary: #F5F3EB;
  --dn-text-secondary: #C3CBBF;
  --dn-text-muted: #B7C4A6;
  --dn-border-subtle: #3A4A3C;
  --dn-focus-ring: #B7C4A6;
  --dn-focus-ring-offset: #243128;
}
```

---

## 5. Accessibility Standard

Target: **WCAG 2.2 Level AA** pada alur dan komponen yang relevan. Accessibility bukan fase akhir; keputusan harus diterapkan sejak Phase 1.

### 5.1 Kontras

| Elemen | Minimum | Implementasi |
|---|---|---|
| Body text | 4,5:1 | `text-primary`, `text-secondary`, `text-muted` di canvas. |
| Large text (≥24px atau ≥19px bold) | 3:1 | Heading dan angka besar. |
| UI component boundary | 3:1 | `border-strong` untuk input/control. |
| Focus indicator | 3:1 terhadap background dan elemen | Ring 2px + offset 2px. |
| Icon informatif | 3:1 | Ikon status dengan label teks. |
| Placeholder | Tidak boleh satu-satunya label | Gunakan label persisten. |

**Terlarang:** teks olive/terracotta asli di paper; teks putih di olive; teks putih di morning sun; teks abu muda di paper. Gunakan token yang sudah diverifikasi.

### 5.2 Keyboard & Fokus

- Semua fungsi dapat dicapai dengan keyboard, kecuali drag-and-drop yang selalu memiliki alternatif non-drag.
- Urutan fokus mengikuti urutan visual dan DOM.
- `:focus-visible` selalu terlihat; jangan menghapus outline tanpa pengganti.
- `Escape` menutup modal, drawer, dropdown, tooltip, dan fullscreen.
- `Enter`/`Space` mengaktifkan tombol dan checkbox. `Space` tidak boleh men-scroll saat fokus pada kontrol.
- Arrow keys untuk tab, radio group, menu, calendar, dan matrix move menu.
- Fokus dipindahkan ke heading/field pertama saat membuka modal, halaman detail, atau langkah refleksi.
- Saat modal ditutup, fokus kembali ke pemicu.
- Skip link “Lewati ke konten utama” adalah elemen pertama.
- Shortcut opsional: `N` untuk Quick Add dan `/` untuk search, tidak aktif saat fokus di input/editor. Tidak ada shortcut global yang mengejutkan.

### 5.3 Screen Reader

- Satu `h1` per halaman; heading berurutan.
- Form: `<label>` persisten, `aria-describedby` untuk helper/error, `aria-invalid`, error summary di atas form.
- Live region:
  - Autosave: `polite`, hanya saat status berubah (“Tersimpan”, “Tidak dapat menyimpan”).
  - Timer: umumkan milestone 5 menit, 1 menit, 30 detik, dan selesai; jangan mengumumkan setiap detik.
  - Breathing: umumkan perubahan fase (“Tarik napas”, “Hembuskan”) dan selesai; bukan hitungan per detik.
  - Toast: `polite`; error kritis `assertive` hanya jika perlu.
- Progress: gunakan `role="progressbar"` dengan `aria-valuenow/min/max` dan teks “2 dari 5 tugas selesai”.
- Priority: `aria-label="Prioritas P1, Do First"`; jangan hanya “merah”.
- Chart: ringkasan teks + tabel alternatif.
- Gambar dekoratif `alt=""` atau `aria-hidden`; ilustrasi informatif punya alt deskriptif.
- `lang="id"` pada root.

### 5.4 Form & Error

- Validasi setelah blur dan saat submit; jangan memarahi saat mengetik.
- Error menjelaskan apa yang salah dan cara memperbaiki, tanpa menyalahkan pengguna.
- Nilai yang sudah diisi dipertahankan saat error.
- Tombol submit memiliki state loading dan mencegah double submit.
- Password memiliki show/hide dengan label yang berubah.
- Konfirmasi destruktif menggunakan dialog, bukan `window.confirm`.
- Autosave tidak boleh mengklaim “Tersimpan” sebelum server mengonfirmasi.

### 5.5 Motion & Sensorik

- Hormati `prefers-reduced-motion` dan setting “Kurangi gerakan”.
- Saat reduced motion: hilangkan translate/scale, pertahankan fade singkat (≤80ms) atau langsung; orb menjadi lingkaran statis dengan teks fase dan hitungan.
- Tidak ada flashing >3 kali per detik; tidak ada strobo.
- Tidak ada autoplay audio. Timer sound hanya setelah interaksi pengguna.
- Tidak ada parallax, shake, atau animasi yang menunda input.
- Timer dan breathing tetap dapat digunakan tanpa audio dan tanpa animasi.

### 5.6 Target Size & Reflow

- Target sentuh minimal 44×44px; ikon 20–24px di dalam area 44px.
- Jarak antar target minimal 8px.
- Layout tetap berfungsi pada 320px lebar dan zoom 200%.
- Tidak ada horizontal scroll pada user pages. Admin table boleh menjadi stacked list, bukan scroll horizontal.
- Teks tidak terpotong saat font diperbesar; gunakan wrapping, bukan ellipsis untuk informasi penting.
- Safe area iOS diperhitungkan pada bottom nav dan sheet.

### 5.7 Aksesibilitas Fitur Khusus

| Fitur | Kewajiban |
|---|---|
| Task list | Checkbox memiliki label task; status selesai diumumkan; undo tersedia. |
| Matrix | Setiap quadrant adalah region berlabel; drag punya alternatif “Pindahkan ke…”; urutan keyboard. |
| Focus | Timer dapat dimulai/dihentikan dengan keyboard; completion punya visual + teks; sound opsional. |
| Journal | Editor memiliki label; autosave diumumkan; pilihan teks dapat dibuat task via tombol/menu, bukan hanya mouse. |
| Brain Dump | Peringatan sebelum membuang tulisan; fokus tidak terperangkap. |
| Breathing | Teks guidance selalu ada; stop selalu terlihat; tidak memaksa tahan napas; safety note. |
| Calendar | Grid dapat dinavigasi keyboard; tanggal dan event diumumkan; warna bukan satu-satunya penanda. |
| Admin chart | Tabel alternatif; legend; tidak hanya warna. |
| Settings | Slider memiliki nilai teks; switch memiliki label; destructive action terpisah. |

---

## 6. Layout & Application Shell

### 6.1 Prinsip Shell

- Satu shell untuk user, satu untuk admin, satu untuk public/auth, satu immersive untuk Focus/Breathe.
- Navigasi tidak boleh berubah posisi antar halaman user.
- Header konsisten; action kontekstual berada di header halaman, bukan floating acak.
- Konten utama memiliki max-width; whitespace adalah bagian dari desain.
- Sidebar dan bottom nav hanya berisi navigasi, bukan statistik atau iklan.
- Tidak ada nested scroll kecuali panel detail dan sidebar.

### 6.2 Desktop User Shell

```text
┌──────────────┬──────────────────────────────────────────────────────────┐
│ Sidebar 264  │ Header 64: judul halaman · search · + Tugas · tema · user │
│              ├──────────────────────────────────────────────────────────┤
│ Logo         │                                                          │
│ Today        │  Main content (max 1120)          Right rail 320 (xl)    │
│ Tasks        │  ┌────────────────────────────┐   ┌───────────────────┐  │
│ Focus        │  │ Page-specific content      │   │ Top Three / Focus │  │
│ Journal      │  │                            │   │ Upcoming / Journal│  │
│ Breathe      │  │                            │   │ Breathe           │  │
│              │  └────────────────────────────┘   └───────────────────┘  │
│ Calendar     │                                                          │
│ Weekly Review│                                                          │
│              │                                                          │
│ Settings     │                                                          │
│ Feedback     │                                                          │
│ Support      │                                                          │
│ User menu    │                                                          │
└──────────────┴──────────────────────────────────────────────────────────┘
```

- Sidebar expanded 264px; collapsed 76px. Collapse dipicu tombol di header sidebar; preferensi disimpan lokal.
- Sidebar memiliki scroll independen; logo dan user menu tetap.
- Active state: background `bg-muted`, teks `text-primary`, indikator 3px forest di kiri. Tidak memakai badge.
- Header 64px: judul halaman (DM Sans 18/600), breadcrumb hanya di Task Detail/Admin, search (desktop), Quick Add, theme toggle, avatar.
- Main content 1120px; padding 32px; right rail 320px hanya pada `xl` dan halaman yang membutuhkan.
- Header sticky dengan `bg-canvas/95` + border bottom; tidak memakai blur berlebihan.
- Sidebar mobile menjadi drawer dari kiri, lebar 280px, dengan scrim.

### 6.3 Mobile User Shell

```text
┌──────────────────────────────────────┐
│ Header 56: logo/judul · avatar       │
├──────────────────────────────────────┤
│                                      │
│ Content (padding 16)                 │
│                                      │
│                                      │
├──────────────────────────────────────┤
│ Today  Tasks  Focus  Journal  Breathe│ 64 + safe area
└──────────────────────────────────────┘
```

- Bottom navigation 5 item; ikon 24px + label 11px; active memakai ikon terisi/aksen dan indikator titik 4px.
- Bottom nav memiliki background `bg-raised`, border top, dan safe-area padding.
- Secondary navigation (Calendar, Weekly Review, Settings, Feedback, Support, Admin, Logout) berada di avatar menu / bottom sheet “Akun”.
- Quick Add: tombol “+ Tugas” di header halaman dan inline composer di Today/Tasks. Tidak memakai FAB melayang agar tidak menutupi konten.
- Form panjang (Settings, Task Detail) memakai halaman penuh, bukan sheet.
- Filter, date picker, priority picker, category picker, dan account menu memakai bottom sheet.
- Tidak ada horizontal scroll. Tabel admin berubah menjadi stacked list.

### 6.4 Tablet Shell

- 768–1023px: sidebar menjadi rail 76px atau drawer; konten full width; right rail turun ke bawah konten.
- Today: Top Three tampil setelah greeting, sebelum task list.
- Matrix: 2×2 tetap, card lebih ringkas; jika tidak muat, gunakan tabs per quadrant.
- Calendar: grid bulan + agenda hari terpilih di bawah.
- Focus/Breathe: tetap immersive, kontrol di bawah timer/orb.

### 6.5 Admin Shell

```text
┌──────────────┬──────────────────────────────────────────────────────────┐
│ Sidebar 248  │ Topbar 64: breadcrumb · date range · refresh · admin      │
│ forest-900   ├──────────────────────────────────────────────────────────┤
│ Daynest Admin│                                                          │
│ Overview     │  Content (max 1440, padding 32)                          │
│ Traffic      │  KPI row · charts · tables · filters                     │
│ Users        │                                                          │
│ Features     │                                                          │
│ Feedback     │                                                          │
│ System       │                                                          │
│              │                                                          │
│ Buka ruang   │                                                          │
│ kerja        │                                                          │
│ Admin menu   │                                                          │
└──────────────┴──────────────────────────────────────────────────────────┘
```

- Admin memakai sidebar forest gelap `#243128` dengan teks paper; ini membedakan wilayah operasional dari ruang personal.
- Konten admin memakai background `#F2F1EA`, surface `#FBFAF5`, border `#D8D3C3`, teks charcoal. Tidak memakai ilustrasi dekoratif.
- Tipografi: DM Sans untuk semua data; Fraunces hanya judul halaman 28–32px.
- Row height table 44px; padding 12–16px; density lebih tinggi dari user.
- Date range filter berada di topbar halaman (Today, 7 hari, 30 hari, custom), bukan di sidebar.
- Admin menu: avatar + role label “Admin”, Settings pribadi, Logout, dan “Buka ruang kerja” ke `/today`.
- Tidak ada menu Tasks/Journal milik pengguna lain. Admin yang ingin memakai fitur personal membuka user shell miliknya sendiri.

### 6.6 Public Shell

- Header 72px: `daynest` logo, nav “Fitur”, “Focus”, “Breathe”, “Support”, lalu “Masuk” dan CTA “Mulai”.
- Mobile: logo + menu button; menu sheet berisi nav, Masuk, Mulai.
- Header transparan di atas hero lalu menjadi `bg-canvas` dengan border setelah scroll 24px; transisi 140ms.
- Container 1200px; hero 12-column grid; section padding 64–96px.
- Footer: logo, tagline, kolom Produk, Sumber, Legal, dan copyright. Tidak ada social link palsu.
- Public Focus/Breathe memakai immersive shell dengan header minimal “Kembali” dan CTA login.

### 6.7 Auth Shell

- Desktop: split 55/45. Kiri form pada paper; kanan ilustrasi botanis besar + kutipan produk singkat (bukan testimoni palsu). Di bawah 768px, ilustrasi disembunyikan dan form menjadi satu kolom.
- Form max-width 400px; logo di atas; heading Fraunces 32; body DM Sans.
- Auth shell tidak memakai sidebar atau bottom nav.
- Link “Kembali ke beranda” di kiri atas.
- Error summary di atas form; fokus otomatis ke heading, bukan ke field pertama.
- Tidak ada role selector, social login, atau “remember me”.

### 6.8 Immersive Shell — Focus & Breathe

- Tanpa sidebar/header aplikasi. Hanya exit, sound/fullscreen (Focus), dan kontrol utama.
- Focus canvas: `#243128`; teks paper; ring olive; aksen morning sun.
- Breathe canvas: warm paper + moss radial wash tipis; orb olive/forest; teks charcoal.
- Exit mengembalikan ke halaman asal; jika dibuka public, kembali ke landing.
- Fullscreen memakai Fullscreen API; `Esc` keluar; fokus tetap pada kontrol exit.
- Safe area dan orientasi landscape didukung; timer/orb tetap center.
- Tidak ada notifikasi aplikasi lain di dalam layar; toast tetap muncul di atas kontrol.

### 6.9 Navigation Map

| Route | Label | Akses | Desktop | Mobile |
|---|---|---|---|---|
| `/today` | Today | Auth | Sidebar primary | Bottom nav |
| `/tasks` | Tasks | Auth | Sidebar primary | Bottom nav |
| `/tasks/inbox` | Inbox | Auth | Subnav Tasks | Tab Tasks |
| `/tasks/upcoming` | Upcoming | Auth | Subnav Tasks | Tab Tasks |
| `/tasks/completed` | Completed | Auth | Subnav Tasks | Tab Tasks |
| `/tasks/matrix` | Matrix | Auth | Subnav Tasks | Tab Tasks |
| `/calendar` | Calendar | Auth | Sidebar secondary | Avatar menu |
| `/focus` | Focus | Public | Sidebar primary | Bottom nav |
| `/focus/history` | Focus History | Auth | Subnav Focus | Tab Focus |
| `/journal` | Journal | Auth | Sidebar primary | Bottom nav |
| `/journal/new` | New Journal | Auth | Action | Action |
| `/journal/brain-dump` | Brain Dump | Auth | Action | Action |
| `/breathe` | Breathe | Public | Sidebar primary | Bottom nav |
| `/review` | Weekly Review | Auth | Sidebar secondary | Avatar menu |
| `/settings` | Settings | Auth | Sidebar bottom | Avatar menu |
| `/feedback` | Feedback | Auth | Sidebar bottom | Avatar menu |
| `/support` | Support | Public | Sidebar bottom | Avatar menu |
| `/admin` | Admin | Admin | Admin sidebar | Admin menu |
| `/admin/traffic` | Traffic | Admin | Admin sidebar | Admin menu |
| `/admin/users` | Users | Admin | Admin sidebar | Admin menu |
| `/admin/features` | Features | Admin | Admin sidebar | Admin menu |
| `/admin/feedback` | Feedback | Admin | Admin sidebar | Admin menu |
| `/admin/system` | System | Admin | Admin sidebar | Admin menu |

### 6.10 Aturan Navigasi

- Primary navigation selalu lima item; jangan menambah item ke bottom nav.
- Item secondary yang belum aktif (Calendar/Weekly Review saat fase awal) disembunyikan, bukan dinonaktifkan permanen.
- Admin link hanya muncul untuk role admin di user menu, tidak di sidebar utama.
- Breadcrumb hanya untuk Task Detail, Journal Editor, dan admin. Halaman utama tidak memakai breadcrumb.
- Halaman detail memiliki tombol kembali yang jelas; `Esc` tidak menutup halaman, hanya overlay.
- Scroll position dipertahankan saat kembali dari detail ke list.
- URL menyimpan state filter/search/sort agar bisa di-refresh dan dibagikan secara aman (tanpa data sensitif).
- Tidak ada tab baru paksa; link eksternal (Privacy/Terms/Support) dapat dibuka di tab yang sama.

---

## 7. Page Design Specifications

### 7.0 Inventaris Halaman

Total **33 halaman**: 9 public, 18 user, 6 admin. Utility 403/404 dibahas sebagai state di §7.0.1 dan §9.24; bukan halaman produk baru.

| Kelompok | Halaman |
|---|---|
| Public (9) | Landing, Login, Register, Forgot Password, Reset Password, Support, Privacy, Terms, Offline |
| User (18) | Today, All Tasks, Inbox, Upcoming, Completed, Task Detail, Matrix, Calendar, Focus, Focus History, Journal, Journal Editor, Brain Dump, Daily Reflection, Breathe, Weekly Review, Settings, Feedback |
| Admin (6) | Overview, Traffic, User Statistics, Feature Usage, Feedback Management, System Monitoring |

### 7.0.1 Pola State Global

Semua halaman memakai pola berikut; detail per halaman hanya menambahkan kekhususan.

| State | Pola |
|---|---|
| **Loading** | Skeleton yang meniru layout akhir (bukan spinner penuh). Tinggi blok dikunci untuk mencegah layout shift. Untuk aksi, tombol berubah menjadi loading dan disabled. Tidak ada artificial delay. |
| **Empty** | Ilustrasi garis 120–160px + satu kalimat tenang + satu aksi utama. Tidak ada emoji, tidak ada rasa bersalah. |
| **Error** | Pesan faktual “Tidak dapat memuat…” + penyebab singkat jika aman + tombol “Coba lagi”. Form mempertahankan input. Tidak menampilkan stack trace, token, atau data sensitif. |
| **Success** | Konfirmasi inline atau toast; untuk aksi destruktif sediakan Undo. Tidak ada confetti. |
| **Offline** | Banner tipis “Kamu sedang offline.” + aksi yang tersedia. Data privat tidak dijanjikan tersedia. |
| **403** | “Halaman ini tidak tersedia untuk akunmu.” + kembali ke Today/Admin. Tidak membocorkan isi. |
| **404** | “Halaman atau data ini tidak ditemukan.” + kembali. Untuk data milik pengguna lain, gunakan 404 agar tidak membocorkan keberadaan. |

Skeleton memakai `bg-muted` dengan pulse opacity 1→0,55→1 selama 1,6s; reduced motion statis. Jangan memakai shimmer terang.

---

### 7.1 Landing Page (`/`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Public. FR-01. |
| **Tujuan** | Menjelaskan Daynest dalam 10 detik, membangun rasa tenang, mengarahkan ke Register/Login, dan membuka Focus/Breathe tanpa login. |
| **Layout hierarchy** | 1) Header publik. 2) Hero asimetris 7/5: headline Fraunces “Plan your day. Find your peace.”, subcopy Indonesia, CTA utama “Mulai dengan tenang”, CTA sekunder “Coba Focus Timer”, ilustrasi sarang/matahari. 3) Ritme tiga langkah: Rencanakan → Fokus → Refleksi (baris editorial, bukan kartu). 4) Feature rows bergantian: Today, Tasks, Focus, Journal, Breathe. 5) Privacy strip. 6) Final CTA. 7) Footer. |
| **Komponen utama** | PublicHeader, Hero, BotanicalIllustration, CTAButton, RhythmStep, FeatureRow, PrivacyNote, Footer. |
| **Aksi primer** | Register. |
| **Aksi sekunder** | Login, public Focus, public Breathe, Support, Privacy, Terms. |
| **Interaksi** | Anchor scroll halus; header berubah setelah scroll; tidak ada carousel/autoplay; theme mengikuti sistem. CTA “Coba Focus Timer” membuka `/focus` guest. |
| **Responsive** | Hero menjadi satu kolom di <1024px; ilustrasi di bawah headline; CTA full width di mobile; feature rows hanya bergantian di ≥lg. Header menjadi menu sheet. |
| **Loading** | Statis; font swap; ilustrasi lazy; tidak ada skeleton. Jika fitur belum aktif, section disembunyikan. |
| **Empty** | Tidak berlaku. |
| **Error** | Error boundary halaman dengan “Muat ulang halaman”; jika ilustrasi gagal, tampilkan bentuk CSS sederhana, bukan broken image. |
| **Success** | CTA navigasi ke Register/Login; tidak ada state transaksional. |
| **Accessibility** | Satu `h1`; heading berurutan; skip link; alt text ilustrasi informatif; focus ring; menu keyboard; kontras diverifikasi. |
| **Motion** | Hero fade + rise 8px, 320ms, sekali; section reveal 200ms saat masuk viewport; reduced motion langsung tampil. Tidak ada parallax. |

**Microcopy hero:** “Ruang tenang untuk merencanakan hari, mengerjakan satu hal, dan berhenti tanpa rasa bersalah.” Jangan memakai klaim “meningkatkan produktivitas 10x”.

---

### 7.2 Login (`/login`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Public. FR-02, FR-7.8. |
| **Tujuan** | Autentikasi dan redirect berdasarkan role server-side. |
| **Layout hierarchy** | Auth split. Kiri: logo, “Selamat datang kembali.”, subcopy, form email/password, forgot link, submit, link register, error summary. Kanan: ilustrasi botanis + satu kalimat tenang. |
| **Komponen utama** | AuthShell, Input, PasswordInput, Button, FormError, AuthIllustration. |
| **Aksi primer** | Masuk. |
| **Aksi sekunder** | Lupa password, daftar, kembali ke beranda. |
| **Interaksi** | Validasi blur/submit; show/hide password; Enter submit; tombol loading mencegah double submit; redirect `/today` atau `/admin` dari role server. Tidak ada role selector. |
| **Responsive** | <768px: satu kolom, ilustrasi disembunyikan, form max 400px. |
| **Loading** | Tombol “Masuk…” dengan spinner 16px; form tetap terlihat; tidak ada full-page spinner. |
| **Empty** | Tidak berlaku. |
| **Error** | Kredensial salah: pesan generik “Email atau password tidak sesuai.” Email belum verifikasi: tampilkan resend verification. Gangguan jaringan: “Tidak dapat terhubung. Coba lagi.” Profil/role tidak valid: pesan aman + aksi hubungi support. |
| **Success** | Redirect singkat; tidak menampilkan toast sukses yang menunda. |
| **Accessibility** | Label persisten; `autocomplete="email"` dan `current-password`; error summary fokus; `aria-live`; tombol show/hide berlabel. |
| **Motion** | Form fade 200ms; error muncul tanpa shake; reduced motion langsung. |

**Catatan keamanan UX:** jangan membedakan “email tidak terdaftar” dan “password salah”. Jangan menampilkan role di halaman login sebelum autentikasi.

---

### 7.3 Register (`/register`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Public. FR-02, FR-7.5, FR-7.6. |
| **Tujuan** | Membuat akun dengan role `user`; memulai verifikasi email. |
| **Layout hierarchy** | Auth split. Form: display name (opsional), email, password, consent checkbox, submit, link login. Tidak ada role selector. |
| **Komponen utama** | AuthShell, Input, PasswordInput, PasswordRequirements, Checkbox, Button, LegalNote. |
| **Aksi primer** | Buat akun. |
| **Aksi sekunder** | Masuk, baca Privacy/Terms, kembali. |
| **Interaksi** | Validasi email/password; indikator kekuatan password (bukan skor gamifikasi); consent wajib; loading; setelah submit tampil state “Periksa emailmu” dengan resend dan ubah email. |
| **Responsive** | Satu kolom di mobile; form full width; password requirements dapat dilipat. |
| **Loading** | Tombol loading; state verifikasi memiliki skeleton singkat. |
| **Empty** | Tidak berlaku. |
| **Error** | Email sudah digunakan (tanpa mengungkap detail akun lain), password lemah, consent belum dicentang, rate limit, jaringan. |
| **Success** | State verifikasi: “Kami mengirim tautan verifikasi ke emailmu.” + “Kirim ulang” + “Ubah email”. Jika verifikasi tidak diwajibkan pada environment, arahkan ke login dengan pesan. |
| **Accessibility** | `autocomplete="email"`, `new-password`; requirements terbaca; consent label jelas; error summary; fokus ke state verifikasi. |
| **Motion** | Transisi form → verifikasi 220ms fade; reduced motion langsung. |

**Catatan:** role tidak boleh diambil dari metadata registrasi. UI tidak boleh menampilkan pilihan admin.

---

### 7.4 Forgot Password (`/forgot-password`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Public. FR-02. |
| **Tujuan** | Meminta tautan reset password tanpa mengungkap keberadaan akun. |
| **Layout hierarchy** | Auth split minimal. Heading “Lupa password?”, penjelasan singkat, input email, submit, kembali ke login. |
| **Komponen utama** | AuthShell, Input, Button, FormError. |
| **Aksi primer** | Kirim tautan reset. |
| **Aksi sekunder** | Kembali ke login, Support. |
| **Interaksi** | Validasi email; submit loading; selalu tampil sukses generik setelah request, baik email terdaftar atau tidak. |
| **Responsive** | Satu kolom; form max 400px. |
| **Loading** | Tombol loading. |
| **Empty** | Tidak berlaku. |
| **Error** | Rate limit: “Terlalu banyak percobaan. Coba lagi nanti.” Jaringan: retry. Jangan mengungkap apakah email terdaftar. |
| **Success** | “Jika email tersebut terdaftar, kami telah mengirim tautan reset.” + kembali ke login. |
| **Accessibility** | Label, autocomplete email, error summary, live region. |
| **Motion** | Fade 200ms; reduced motion off. |

---

### 7.5 Reset Password (`/reset-password`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Public, membutuhkan token valid. FR-02. |
| **Tujuan** | Menetapkan password baru. |
| **Layout hierarchy** | Auth shell minimal; heading; new password + show/hide; requirements; submit; link minta tautan baru. |
| **Komponen utama** | AuthShell, PasswordInput, PasswordRequirements, Button, FormError. |
| **Aksi primer** | Simpan password baru. |
| **Aksi sekunder** | Minta tautan baru, kembali ke login. |
| **Interaksi** | Validasi token saat load; password requirements; submit; setelah sukses arahkan ke login dengan pesan. |
| **Responsive** | Satu kolom. |
| **Loading** | Skeleton form saat memvalidasi token; tombol loading saat submit. |
| **Empty** | Tidak berlaku. |
| **Error** | Token kedaluwarsa/tidak valid: state khusus + “Minta tautan baru”. Password lemah: field error. Jaringan: retry. |
| **Success** | “Password berhasil diperbarui. Silakan masuk.” + tombol Masuk. |
| **Accessibility** | Label, autocomplete new-password, error summary, focus ke error. |
| **Motion** | Fade 200ms. |

---

### 7.6 Support (`/support`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Public. FR-01, §10.1. |
| **Tujuan** | Membantu pengguna memahami aplikasi, keamanan, dan batasan; mengarahkan ke feedback. |
| **Layout hierarchy** | Public header; prose 720px; judul “Support”; intro; daftar topik (Akun, Tasks, Focus, Journal, Breathe, Data & Privasi); safety note; tautan Privacy/Terms; CTA Feedback. |
| **Komponen utama** | PublicHeader, Prose, Accordion/FAQ, SafetyNote, FeedbackCTA, Footer. |
| **Aksi primer** | Buka Feedback (login required). |
| **Aksi sekunder** | Baca Privacy, Terms; kembali ke beranda; login. |
| **Interaksi** | FAQ accordion; anchor link; CTA feedback mengarah ke login dengan `next=/feedback` jika belum masuk. |
| **Responsive** | Satu kolom; accordion full width; TOC disembunyikan di mobile atau dilipat. |
| **Loading** | Statis. |
| **Empty** | Tidak berlaku. |
| **Error** | Error boundary; tautan rusak harus dihindari. Tidak ada form kontak jika kanal belum ditetapkan. |
| **Success** | Navigasi ke feedback/privacy/terms. |
| **Accessibility** | Heading hierarkis; accordion dengan `aria-expanded`; link jelas; bahasa sederhana. |
| **Motion** | Accordion 180ms height/opacity; reduced motion instant. |

**Blocker:** kanal kontak resmi belum ditetapkan (V-11). Jangan mengarang email atau live chat. Untuk saat ini, satu-satunya kanal adalah Feedback setelah login.

---

### 7.7 Privacy Policy (`/privacy`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Public. FR-29. |
| **Tujuan** | Menjelaskan data yang dikumpulkan, tujuan, akses admin, retensi, ekspor, penghapusan, dan hak pengguna. |
| **Layout hierarchy** | Public header; prose 720px; tanggal pembaruan; daftar isi sticky di desktop; section legal; catatan kontak. |
| **Komponen utama** | PublicHeader, Prose, TOC, LastUpdated, Footer. |
| **Aksi primer** | Baca; tidak ada CTA transaksional. |
| **Aksi sekunder** | Terms, Support, kembali. |
| **Interaksi** | Anchor TOC; print-friendly; tidak ada form. |
| **Responsive** | TOC menjadi accordion di atas konten pada mobile; prose full width. |
| **Loading** | Statis; konten tidak boleh berkedip. |
| **Empty** | Tidak berlaku. |
| **Error** | Error boundary; jangan menampilkan halaman kosong. |
| **Success** | Tidak berlaku. |
| **Accessibility** | Heading, TOC, bahasa jelas, kontras, daftar semantik; `lang="id"`. |
| **Motion** | Tidak ada animasi konten. |

**Guardrail:** jangan mengklaim “end-to-end encryption”, “100% aman”, atau “patuh penuh UU PDP” sebelum diverifikasi. Jelaskan bahwa administrator infrastruktur database secara teknis dapat memiliki akses lebih luas, sesuai PRD §16.5. Konten final memerlukan peninjauan hukum.

---

### 7.8 Terms of Service (`/terms`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Public. FR-01. |
| **Tujuan** | Menetapkan aturan penggunaan, kepemilikan konten, batasan layanan, dan perubahan ketentuan. |
| **Layout hierarchy** | Public header; prose 720px; ringkasan; section; tanggal; footer. |
| **Komponen utama** | PublicHeader, Prose, TOC, LastUpdated, Footer. |
| **Aksi primer** | Baca. |
| **Aksi sekunder** | Privacy, Support. |
| **Interaksi** | Anchor; print; tidak ada form. |
| **Responsive** | Satu kolom; TOC accordion. |
| **Loading** | Statis. |
| **Empty** | Tidak berlaku. |
| **Error** | Error boundary. |
| **Success** | Tidak berlaku. |
| **Accessibility** | Heading hierarkis, daftar, kontras, bahasa jelas. |
| **Motion** | Tidak ada. |

**Guardrail:** nyatakan Daynest bukan pengganti layanan kesehatan profesional; bukan layanan darurat; tidak menjanjikan ketersediaan tanpa batas. Konten final memerlukan peninjauan hukum.

---

### 7.9 Offline Page (`/offline`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Public, service worker fallback. FR-30. |
| **Tujuan** | Menjelaskan kondisi offline dan memberi akses ke fitur publik yang tersimpan. |
| **Layout hierarchy** | Center; ilustrasi kecil; “Kamu sedang offline.”; penjelasan singkat; tombol “Coba lagi”, “Buka Focus Timer”, “Breathe”; catatan bahwa task/jurnal tidak tersedia offline. |
| **Komponen utama** | OfflineIllustration, Button, OfflineNote. |
| **Aksi primer** | Coba lagi. |
| **Aksi sekunder** | Public Focus, Breathe, kembali. |
| **Interaksi** | Deteksi online/offline; reconnect otomatis menampilkan “Koneksi kembali.”; tombol retry memuat ulang route asal jika aman. |
| **Responsive** | Center, max-width 480px; tombol stacked di mobile. |
| **Loading** | Tidak ada; halaman langsung tampil dari cache. |
| **Empty** | Tidak berlaku. |
| **Error** | Jika cache gagal, tampilkan pesan statis tanpa dependency jaringan. |
| **Success** | Kembali online: banner hijau lembut + aksi kembali. |
| **Accessibility** | `role="status"` untuk perubahan koneksi; fokus ke heading; tombol jelas; kontras. |
| **Motion** | Ilustrasi statis; reconnect fade 160ms; reduced motion off. |

**Guardrail:** offline hanya untuk public shell, Focus, Breathe, ilustrasi publik, dan audio timer jika tersedia. Tidak ada cache task, jurnal, auth, profile, atau API privat.

---

### 7.10 Today Dashboard (`/today`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated. FR-03, FR-09, FR-10, FR-22. |
| **Tujuan** | Menjadi rumah harian: menyapa, menunjukkan tanggal, membantu memilih maksimal tiga hal utama, lalu menyelesaikan task. |
| **Layout hierarchy** | 1) Greeting Fraunces + tanggal + contextual message. 2) Progress line tipis + teks “2 dari 5 selesai”. 3) Daily Top Three (paling menonjol). 4) “Hari ini” task list. 5) “Terlambat” collapsible. 6) “Selesai hari ini” collapsible. 7) Right rail `xl`: Quick Focus, Upcoming deadlines, Journal prompt, Breathe. |
| **Komponen utama** | GreetingBlock, DayProgress, TopThreeList, QuickAdd, TaskList, OverdueGroup, CompletedGroup, QuickFocus, UpcomingList, ReflectionCard, BreatheCard. |
| **Aksi primer** | Tambah task / selesaikan task hari ini. |
| **Aksi sekunder** | Mulai fokus, pilih Top Three, buka jurnal, breathe, lihat semua task. |
| **Interaksi** | Quick Add inline (judul saja); checkbox selesai optimistic; undo 5s; Top Three pilih/reorder/hapus; klik task membuka detail; contextual greeting berdasarkan waktu lokal; overdue dan due-today tidak dihitung dua kali (dedupe by task id). |
| **Responsive** | Mobile: satu kolom; Top Three setelah greeting; right rail turun ke bawah task list; Quick Add di header + inline; tidak ada kartu statistik. Tablet: Top Three + task list; right rail di bawah. Desktop `xl`: main 2/3 + rail 1/3. |
| **Loading** | Skeleton greeting 1 baris, progress 8px, Top Three 3 baris, task list 4 baris. Tidak ada spinner penuh. |
| **Empty** | “Belum ada rencana hari ini. Mulai dari satu hal kecil.” + Quick Add + “Coba pilih Top Three nanti.” Jika tidak ada Top Three: tiga slot kosong bergaris putus-putus dengan ajakan memilih. |
| **Error** | Section-level: “Tidak dapat memuat tugas hari ini.” + Coba lagi. Greeting tetap tampil. Jika seluruh data gagal, page error dengan refresh. Jangan menampilkan data lama sebagai data baru. |
| **Success** | Task selesai: checkbox, coret judul, progress update, toast “Satu hal sudah selesai.” + Undo. Semua selesai: “Semua yang direncanakan sudah selesai. Sisakan ruang untuk istirahat.” |
| **Accessibility** | Heading h1; progress text; list semantics; checkbox label; Top Three sebagai ordered list; undo dapat diakses keyboard; tidak mengumumkan setiap perubahan kecil. |
| **Motion** | Greeting fade 200ms; progress width 320ms; task complete 220ms; row collapse 220ms; reduced motion langsung. |

**Aturan Today:** task list adalah elemen terbesar. Jangan menambahkan grid statistik, streak, atau quote harian. Greeting tidak boleh lebih dari dua baris di mobile.

---

### 7.11 All Tasks (`/tasks`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated. FR-04, FR-09. |
| **Tujuan** | Pusat pengelolaan seluruh task: cari, filter, sort, buka detail, dan kelola kategori. |
| **Layout hierarchy** | Header “Tasks” + jumlah + Quick Add. Toolbar: search, filter chips, sort, “Kelola kategori”. Subnav: All, Inbox, Upcoming, Completed, Matrix. List task grouped by planned date atau priority. Desktop: detail inspector 480px saat task dipilih. |
| **Komponen utama** | TaskToolbar, SearchInput, FilterChips, SortMenu, TaskList, TaskRow, TaskDetailInspector, CategoryManager, Pagination. |
| **Aksi primer** | Tambah task. |
| **Aksi sekunder** | Cari, filter, sort, kelola kategori, buka matrix. |
| **Interaksi** | Quick Add; checkbox selesai; klik baris buka detail; filter di URL; clear all; pagination/load more; kategori dibuat/diedit/dihapus dari drawer; hapus kategori menjelaskan task menjadi uncategorized. Tidak ada bulk action (tidak diminta PRD). |
| **Responsive** | <1024px: detail menjadi halaman penuh; filter menjadi bottom sheet; sort di sheet; search full width. `lg+`: inspector. `xl`: list + inspector. |
| **Loading** | 8 skeleton rows + toolbar skeleton; jangan menggeser layout. |
| **Empty** | Belum ada task: “Belum ada task. Mulai dari satu judul.” + Tambah. Tidak ada hasil filter: “Tidak ada task yang cocok.” + Reset filter. |
| **Error** | List gagal: retry. Mutasi gagal: toast “Perubahan belum tersimpan.” + Coba lagi; kembalikan state. Kategori gagal: error di drawer. |
| **Success** | Optimistic update; toast untuk delete dengan Undo; task baru ditandai highlight moss 600ms; filter count update. |
| **Accessibility** | Toolbar landmark; search label; filter chip `aria-pressed`; hasil count live; list semantics; row action menu keyboard; inspector focus management. |
| **Motion** | Row enter 180ms; filter crossfade 140ms; inspector slide 220ms; reduced motion instant. |

**Default sort:** planned date ascending, lalu priority P1–P4, lalu created_at. Sort options: due date, planned date, priority, created, title. Tidak ada natural-language parsing pada Quick Add.

---

### 7.12 Inbox (`/tasks/inbox`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated. FR-09. |
| **Tujuan** | Menampung task tanpa planned date dan belum selesai. |
| **Layout hierarchy** | Header “Inbox” + penjelasan satu baris; Quick Add; list; setiap row memiliki aksi “Jadwalkan”. |
| **Komponen utama** | TaskToolbar (ringkas), QuickAdd, TaskList, SchedulePopover. |
| **Aksi primer** | Tambah task ke Inbox. |
| **Aksi sekunder** | Jadwalkan, set priority, buka detail, selesai. |
| **Interaksi** | Task baru tanpa tanggal masuk Inbox; jadwalkan memindahkan ke Upcoming/Today; prioritas dapat diatur tanpa membuka detail; selesai menghilang dari Inbox. |
| **Responsive** | Satu kolom; schedule memakai bottom sheet; row metadata ringkas. |
| **Loading** | 5 skeleton rows. |
| **Empty** | “Belum ada tugas di Inbox. Tugas tanpa tanggal akan muncul di sini.” + Tambah task. |
| **Error** | Retry list; mutasi gagal toast + revert. |
| **Success** | Task dijadwalkan: toast “Task dijadwalkan.” + Undo; task selesai: toast + Undo. |
| **Accessibility** | Penjelasan Inbox terbaca; checkbox; schedule button berlabel; urutan fokus. |
| **Motion** | Row keluar 180ms saat dijadwalkan; reduced motion instant. |

---

### 7.13 Upcoming (`/tasks/upcoming`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated. FR-09. |
| **Tujuan** | Menampilkan task dengan planned date atau deadline mendatang, dikelompokkan agar mudah dipindai. |
| **Layout hierarchy** | Header “Upcoming”; filter; grup “Besok”, “Minggu ini”, “Minggu depan”, “Lebih jauh”; setiap grup berisi task rows; tanggal dan deadline ditampilkan. |
| **Komponen utama** | TaskToolbar, DateGroup, TaskList, TaskRow. |
| **Aksi primer** | Tambah task dengan tanggal. |
| **Aksi sekunder** | Reschedule, buka detail, selesai, filter. |
| **Interaksi** | Grup dapat dilipat; reschedule via date picker; task tanpa tanggal tidak muncul; overdue tidak muncul (arahkan ke Today). |
| **Responsive** | Grup menjadi sticky header tipis; di mobile tanggal grup tetap terlihat; tidak ada horizontal scroll. |
| **Loading** | Skeleton per grup (3 grup). |
| **Empty** | “Belum ada tugas mendatang. Tugas dengan tanggal akan muncul di sini.” + Tambah. |
| **Error** | Retry per grup atau halaman. |
| **Success** | Reschedule memindahkan grup dengan animasi halus; toast. |
| **Accessibility** | Heading per grup; daftar; tanggal terbaca; tidak hanya warna. |
| **Motion** | Perpindahan grup 200ms; reduced motion instant. |

---

### 7.14 Completed (`/tasks/completed`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated. FR-09. |
| **Tujuan** | Meninjau task yang selesai, membuka kembali, atau menghapus. |
| **Layout hierarchy** | Header “Completed”; filter tanggal/kategori; search; grup berdasarkan tanggal penyelesaian; row menampilkan completed_at; aksi reopen/delete. |
| **Komponen utama** | TaskToolbar, CompletedGroup, TaskRow, EmptyState. |
| **Aksi primer** | Buka kembali task. |
| **Aksi sekunder** | Hapus, cari, filter, buka detail. |
| **Interaksi** | Reopen menghapus completed_at dan mengembalikan task ke view sebelumnya; delete dengan konfirmasi/undo; completed task tidak muncul di Today. |
| **Responsive** | Satu kolom; filter sheet; row metadata ringkas. |
| **Loading** | 6 skeleton rows. |
| **Empty** | “Belum ada tugas yang selesai. Tugas yang kamu selesaikan akan muncul di sini.” Tanpa nada menghakimi. |
| **Error** | Retry; reopen/delete gagal toast + revert. |
| **Success** | Reopen: toast “Task dibuka kembali.” + Undo. Delete: toast + Undo 5s. |
| **Accessibility** | Tanggal selesai terbaca; aksi menu berlabel; konfirmasi delete fokus. |
| **Motion** | Row remove 180ms; reduced motion instant. |

---

### 7.15 Task Detail (`/tasks/[id]`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Owner only. FR-04, FR-05, FR-06, FR-07. |
| **Tujuan** | Melihat dan mengedit satu task secara mendalam, termasuk subtask dan prioritas. |
| **Layout hierarchy** | Top bar: back, completed checkbox, title inline, menu (delete). Body: status, priority, category, planned date, due date/time, estimated duration, description, subtasks, metadata created/updated. Footer: “Mulai fokus” + save status. Desktop inspector 480px; mobile full page. |
| **Komponen utama** | TaskHeader, PrioritySelector, CategoryPicker, DateField, DurationInput, DescriptionEditor, SubtaskList, SubtaskProgress, SaveStatus, DeleteDialog, FocusCTA. |
| **Aksi primer** | Simpan perubahan / selesaikan task. |
| **Aksi sekunder** | Mulai fokus, tambah subtask, hapus task, buka kategori. |
| **Interaksi** | Title/description autosave debounce 800ms; select/date/priority langsung tersimpan; “Tersimpan” indicator; unsaved warning saat navigasi; subtask add inline, edit, complete, reorder via handle + menu; delete confirmation; reopen. |
| **Responsive** | Desktop inspector; mobile full page dengan sticky bottom action bar (selesaikan + simpan); date/priority/category memakai bottom sheet; description editor autosize. |
| **Loading** | Skeleton header + field rows; existing content tidak berkedip. |
| **Empty** | Subtask kosong: “Pecah tugas ini menjadi langkah kecil.” + Tambah subtask. |
| **Error** | 403/404: “Task ini tidak ditemukan.” tanpa membocorkan keberadaan. Save gagal: banner “Perubahan belum tersimpan.” + Coba lagi; konten dipertahankan. |
| **Success** | Save status “Tersimpan pukul 14.32”; subtask selesai progress update; task selesai toast + Undo; delete redirect + Undo. |
| **Accessibility** | Form label; priority radio group; date input; subtask list; error summary; focus ke header saat buka; drag subtask punya alternatif naik/turun. |
| **Motion** | Inspector slide 220ms; field save indicator fade 140ms; subtask add 180ms; reduced motion instant. |

**Aturan:** menyelesaikan semua subtask tidak otomatis menyelesaikan parent. Menghapus parent menghapus subtask. Task yang dihapus membuat referensi focus history menjadi null (bukan menghapus history).

---

### 7.16 Eisenhower Matrix (`/tasks/matrix`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated. FR-08. |
| **Tujuan** | Menentukan prioritas berdasarkan penting/tidak penting dan mendesak/tidak mendesak. |
| **Layout hierarchy** | Header “Eisenhower Matrix” + penjelasan singkat + filter. Grid 2×2: P1 Do First, P2 Schedule, P3 Delegate, P4 Eliminate. Setiap quadrant: label, arti, jumlah, tambah, daftar task card. Tray “Belum diprioritaskan” di bawah. |
| **Komponen utama** | MatrixGrid, Quadrant, TaskCard, PriorityIndicator, MoveMenu, FilterBar, UnprioritizedTray, DragOverlay. |
| **Aksi primer** | Pindahkan task ke quadrant yang tepat. |
| **Aksi sekunder** | Selesai, buka detail, filter kategori/tanggal, sembunyikan completed, tambah task. |
| **Interaksi** | Drag-and-drop desktop; menu “Pindahkan ke…” selalu tersedia; keyboard: pilih card → menu → quadrant; mobile memakai segmented control per quadrant; perubahan quadrant memperbarui priority; tidak membuat duplicate task. |
| **Responsive** | Desktop 2×2; tablet 2×2 ringkas; mobile satu quadrant pada satu waktu dengan selector lengket + daftar; tray unprioritized di akhir. |
| **Loading** | Skeleton 4 quadrant + card. |
| **Empty** | Per quadrant: “Belum ada task di sini.” + “Pindahkan task” atau “Tambah task”. Global: “Matrix masih kosong. Tambahkan task lalu tentukan prioritasnya.” |
| **Error** | Per quadrant retry; move gagal: card kembali ke posisi semula + toast “Prioritas belum berubah.” |
| **Success** | Card settle; priority indicator update; toast “Dipindahkan ke P1 · Do First.” + Undo. |
| **Accessibility** | Setiap quadrant `role="region"` berlabel; instruksi drag tersedia; alternatif non-drag; fokus pindah setelah move; prioritas tidak hanya warna. |
| **Motion** | Drag lift scale 1.02 + shadow 120ms; drop 200ms; layout 220ms; reduced motion tanpa scale/shadow, langsung. |

**Aturan:** deadline tidak otomatis menentukan importance; overdue tidak otomatis P1; P3 tidak membutuhkan delegasi ke akun lain; P4 tidak menghapus task.

---

### 7.17 Calendar (`/calendar`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated. FR-11. Should Have; tampil hanya jika aktif. |
| **Tujuan** | Melihat planned tasks dan deadline dalam konteks bulan; menambah dan menjadwalkan ulang task. |
| **Layout hierarchy** | Header: bulan + prev/next + “Hari ini” + filter kategori. Desktop: month grid 7 kolom + panel hari terpilih di kanan. Mobile: month grid ringkas + agenda hari terpilih di bawah. |
| **Komponen utama** | MonthNavigator, CalendarGrid, DayCell, TaskDot, DeadlineMarker, DayAgenda, AddTaskButton, ReschedulePopover. |
| **Aksi primer** | Tambah task pada tanggal terpilih. |
| **Aksi sekunder** | Navigasi bulan, pilih hari, buka task, reschedule, filter kategori. |
| **Interaksi** | Klik tanggal memilih hari; klik task membuka detail; drag task ke tanggal lain di desktop; menu “Pindahkan ke tanggal…” sebagai alternatif; tidak ada external calendar API. |
| **Responsive** | Mobile: agenda-first; grid bulan dapat dilipat; tidak ada horizontal scroll; event ditampilkan sebagai daftar. |
| **Loading** | Skeleton grid 6×7 + agenda 3 baris. |
| **Empty** | Hari kosong: “Tidak ada tugas untuk hari ini.” + Tambah. Bulan kosong: “Belum ada jadwal bulan ini.” |
| **Error** | Retry; reschedule gagal: task kembali + toast. |
| **Success** | Task baru muncul sebagai dot; reschedule update tanggal + toast; undo. |
| **Accessibility** | Grid/table semantics; arrow key navigation; bulan diumumkan; tanggal terpilih `aria-selected`; event count terbaca; warna bukan satu-satunya penanda (ada ikon/teks). |
| **Motion** | Bulan crossfade 160ms; panel slide 200ms; reduced motion instant. |

**Penanda:** planned task = dot penuh; deadline = cincin/outline; keduanya dapat muncul bersamaan. Kategori memakai dot warna + nama di agenda, bukan warna saja.

---

### 7.18 Focus Mode (`/focus`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Public; authenticated untuk task selection, history, dan penyimpanan. FR-13, FR-14. |
| **Tujuan** | Membantu pengguna mengerjakan satu hal tanpa distraksi, dengan timer yang akurat dan kontrol yang jelas. |
| **Layout hierarchy** | Immersive shell. Top: exit, mode selector (Pomodoro/Custom/Stopwatch), sound toggle, fullscreen. Center: session label, timer ring + digits, task selector, session dots (Pomodoro). Bottom: controls Start/Pause/Resume/Reset/Stop + hint. Completion overlay. |
| **Komponen utama** | FocusShell, ModeTabs, TimerRing, TimerDigits, SessionDots, TaskPicker, TimerControls, SoundControl, FullscreenButton, CompletionOverlay, BreakTransition, GuestBanner. |
| **Aksi primer** | Start / Pause / Resume. |
| **Aksi sekunder** | Pilih task, reset, stop, skip break, fullscreen, sound, breathe, mark task done. |
| **Interaksi** | Timer timestamp-based (`endAt`/`elapsed`); pause menyimpan akumulasi pause; background tab tetap akurat; refresh restore jika didukung; hanya satu active session; completion event dedupe; stopwatch tanpa completion sound. |
| **Responsive** | Timer digits `clamp(64px,18vw,160px)`; ring max 420px; controls 48px; mobile controls di bawah, task picker bottom sheet; landscape tetap center; safe area. |
| **Loading** | Bukan loading halaman; task picker memiliki skeleton; session restoration menampilkan “Memulihkan sesi…” singkat. |
| **Empty** | Tanpa task: “Fokus tanpa task” tetap bisa dimulai. Task picker kosong: “Belum ada task untuk dipilih. Kamu tetap bisa fokus tanpa task.” |
| **Error** | Audio gagal: lanjut visual, toast “Suara tidak tersedia. Sesi tetap selesai.” Timer engine error: hentikan sesi, simpan durasi aktual, tampilkan “Sesi dihentikan karena masalah teknis.” Task link gagal: tampilkan “Task tidak tersedia” tanpa crash. |
| **Success** | Completion overlay: “Waktu fokus selesai. Ingin melanjutkan atau beristirahat?” + Lanjut fokus, Short break, Long break, Tandai task selesai, Breathe, Akhiri sesi. Visual check + sound jika diizinkan. |
| **Accessibility** | Timer tidak mengumumkan setiap detik; milestone 5m/1m/30s/selesai; kontrol berlabel; `Space` pada kontrol timer; stop selalu terlihat; completion visual + teks; reduced motion ring statis. |
| **Motion** | Ring progress linear; digits tanpa animasi; completion overlay 240ms; break transition 320ms; reduced motion crossfade. |

**Focus canvas** selalu deep forest, independen dari theme, untuk mengurangi stimulasi. Exit mengembalikan theme asal.

---

### 7.19 Focus History (`/focus/history`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated, owner only. FR-15. |
| **Tujuan** | Meninjau sesi fokus sendiri, total harian/mingguan, dan menghapus riwayat. |
| **Layout hierarchy** | Header “Focus History” + “Mulai fokus”. Ringkasan: fokus hari ini, minggu ini, jumlah sesi. Filter tanggal/mode. List dikelompokkan per hari: task, durasi, status, waktu mulai. |
| **Komponen utama** | HistorySummary, DateFilter, SessionGroup, SessionRow, StatusBadge, DeleteDialog. |
| **Aksi primer** | Mulai sesi baru. |
| **Aksi sekunder** | Filter, hapus sesi, buka task terkait. |
| **Interaksi** | Filter tanggal/mode; hapus dengan konfirmasi + undo; task yang dihapus tampil “Task telah dihapus” (referensi null); durasi aktual tanpa pause/break. |
| **Responsive** | Ringkasan 2×2 di mobile; list satu kolom; filter sheet. |
| **Loading** | Skeleton ringkasan + 5 row. |
| **Empty** | “Belum ada sesi fokus. Mulai sesi pertamamu.” + Mulai fokus. Tanpa rasa bersalah. |
| **Error** | Retry; delete gagal toast. |
| **Success** | Delete toast + Undo; filter update. |
| **Accessibility** | Durasi dan status sebagai teks; list semantics; tanggal terbaca; delete dialog fokus. |
| **Motion** | Row remove 180ms; reduced motion instant. |

**Privasi:** admin tidak dapat membaca riwayat fokus individual pengguna lain. UI tidak menyediakan tautan admin ke halaman ini.

---

### 7.20 Journal (`/journal`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated, owner only. FR-16, FR-17. |
| **Tujuan** | Perpustakaan tulisan pribadi: jurnal bebas, refleksi pagi/malam, dan Brain Dump. |
| **Layout hierarchy** | Header “Journal” + “Tulis” + menu (Free Journal, Morning Reflection, Evening Reflection, Brain Dump). Search + filter tipe/tanggal. List entri: tanggal, judul opsional, cuplikan, tipe. Pagination. |
| **Komponen utama** | JournalHeader, WriteMenu, SearchInput, TypeFilter, JournalList, JournalCard, Pagination. |
| **Aksi primer** | Tulis jurnal baru. |
| **Aksi sekunder** | Cari, filter, buka entri, Brain Dump, refleksi. |
| **Interaksi** | Search debounce 250ms; filter di URL; klik entri membuka editor; entri kosong tidak disimpan; tidak ada AI analysis. |
| **Responsive** | Satu kolom; filter sheet; write menu bottom sheet; list nyaman. |
| **Loading** | Skeleton 5 entri. |
| **Empty** | “Belum ada tulisan. Mulai dari satu paragraf.” + Tulis jurnal. Jangan menampilkan prompt yang memaksa. |
| **Error** | Retry list; jika gagal memuat satu entri, tampilkan state di editor. |
| **Success** | Entri baru muncul di atas; toast “Jurnal tersimpan.” saat pertama kali. |
| **Accessibility** | Search label; filter `aria-pressed`; list semantics; tanggal; tidak membocorkan isi di elemen dekoratif. |
| **Motion** | List enter 180ms; filter crossfade 140ms; reduced motion instant. |

**Privasi:** cuplikan adalah data milik pengguna sendiri; jangan mengirim isi ke analytics, cache publik, atau log. Jangan menampilkan ikon “terenkripsi” jika tidak benar.

---

### 7.21 Journal Editor (`/journal/new`, `/journal/[id]`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated, owner only. FR-16, FR-17, FR-19. |
| **Tujuan** | Menulis dan mengedit jurnal dengan nyaman, autosave yang jujur, dan mode tanpa distraksi. |
| **Layout hierarchy** | Top bar: back, tipe entri, save status, focus mode, menu (delete). Body: judul opsional (Fraunces), tanggal, canvas tulis (Fraunces 19/32), prompt refleksi jika relevan. Selection toolbar “Buat task”. |
| **Komponen utama** | JournalEditorTopBar, SaveStatus, TitleInput, JournalCanvas, ReflectionPrompt, SelectionToolbar, DeleteDialog, UnsavedChangesDialog. |
| **Aksi primer** | Menulis; autosave. |
| **Aksi sekunder** | Simpan sekarang, focus mode, buat task dari seleksi, hapus, kembali. |
| **Interaksi** | Draft ID dibuat sekali; autosave debounce 1000ms; save on blur/close; status “Menyimpan…”, “Tersimpan pukul 14.32”, “Tidak dapat menyimpan. Coba lagi.”; peringatan sebelum meninggalkan; delete confirmation; selection → task sheet. |
| **Responsive** | Full page; mobile toolbar bawah; selection action sheet; focus mode menyembunyikan top bar kecuali exit + save status; editor max 680px. |
| **Loading** | Skeleton top bar + 6 baris teks; konten lama tidak berkedip. |
| **Empty** | New entry menampilkan placeholder prompt, bukan canvas kosong: “Mulai dari apa yang ada di kepalamu.” |
| **Error** | Load 403/404; save error banner + retry; offline: “Tidak dapat menyimpan. Koneksi terputus.” + konten dipertahankan; jangan mengklaim tersimpan. |
| **Success** | Save status akurat; toast hanya saat entri pertama tersimpan; seleksi → task sukses dengan tautan task. |
| **Accessibility** | Editor berlabel; autosave live region; selection action juga tersedia via tombol/menu; peringatan dialog fokus; target 44px. |
| **Motion** | Editor fade 200ms; focus mode 220ms; save status crossfade 140ms; reduced motion instant. |

**Autosave state machine:**

| State | Trigger | UI | Aksi |
|---|---|---|---|
| `idle` | Tidak ada perubahan | “Tersimpan” | — |
| `dirty` | Input berubah | “Belum tersimpan” | Debounce 1000ms. |
| `saving` | Request berjalan | “Menyimpan…” | Disable retry manual sementara. |
| `saved` | Server sukses | “Tersimpan pukul HH.MM” | Reset timer. |
| `error` | Request gagal | “Tidak dapat menyimpan. Coba lagi.” | Retry; jangan menghapus draft. |
| `offline` | Navigator offline | “Offline. Perubahan belum tersimpan.” | Simpan lokal di memori; peringatkan saat keluar. |

Jangan membuat entri ganda saat autosave berulang. Jangan menampilkan “Tersimpan” optimistis sebelum konfirmasi server.

---

### 7.22 Brain Dump (`/journal/brain-dump`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated. FR-18, FR-19. |
| **Tujuan** | Menuangkan pikiran bebas tanpa struktur, lalu memilih: simpan sebagai jurnal, buang, atau ubah teks terpilih menjadi task. |
| **Layout hierarchy** | Canvas penuh dengan prompt “Tuliskan apa pun yang sedang memenuhi pikiranmu. Tidak harus rapi.”; area tulis besar; bottom actions: Simpan sebagai jurnal, Buang, Buat task dari teks terpilih (enabled saat ada seleksi). |
| **Komponen utama** | BrainDumpCanvas, SelectionToolbar, SaveAsJournalButton, DiscardDialog, CreateTaskSheet, DraftStatus. |
| **Aksi primer** | Menulis; menyimpan atau membuat task. |
| **Aksi sekunder** | Buang, clear, kembali. |
| **Interaksi** | Teks tidak dikirim ke server sampai pengguna menyimpan; seleksi → “Buat task” membuka sheet dengan judul terisi (editable); konfirmasi task; teks asli tetap; clear/discard memerlukan konfirmasi. |
| **Responsive** | Full-screen; actions di bottom bar; selection action sheet; keyboard tidak tertutup; safe area. |
| **Loading** | Tidak ada loading awal; task sheet loading saat submit. |
| **Empty** | Placeholder prompt + satu baris contoh netral; tidak ada template yang memaksa. |
| **Error** | Save gagal: banner + retry, teks dipertahankan. Task gagal: sheet tetap terbuka + error. |
| **Success** | “Jurnal tersimpan.” atau “Task dibuat.” + tautan buka task; teks asli tetap. |
| **Accessibility** | Label textarea; tombol buat task muncul saat seleksi dan dapat diakses keyboard; dialog konfirmasi; tidak ada autofocus yang mengejutkan. |
| **Motion** | Canvas fade 180ms; sheet slide 240ms; reduced motion instant. |

**Aturan:** tidak ada AI extraction, sentiment analysis, atau pengiriman otomatis. Hanya teks terpilih + field task yang dikirim saat membuat task.

---

### 7.23 Daily Reflection (`/journal/new?type=morning|evening`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated. FR-17. Bagian dari Journal; tidak menambah route baru. |
| **Tujuan** | Membantu refleksi pagi/malam dengan prompt opsional, tanpa penilaian. |
| **Layout hierarchy** | Layar fokus dengan exit; label “Morning Reflection”/“Evening Reflection”; progress “Langkah 1 dari 3”; satu prompt besar (Fraunces); textarea; tombol Lanjut/Kembali/Lewati; ringkasan task opsional di akhir. |
| **Komponen utama** | ReflectionShell, StepProgress, ReflectionPrompt, ReflectionTextarea, TaskSummary, SkipButton, SaveButton. |
| **Aksi primer** | Lanjut / Simpan refleksi. |
| **Aksi sekunder** | Lewati prompt, kembali, keluar tanpa menyimpan. |
| **Interaksi** | Prompt tidak wajib; skip; free writing; save sebagai journal type morning/evening; exit memperingatkan jika ada teks; ringkasan task dapat disembunyikan. |
| **Responsive** | Full-screen; textarea mengisi ruang; tombol bawah; keyboard-safe; mobile step progress ringkas. |
| **Loading** | Skeleton prompt jika membuka refleksi tersimpan. |
| **Empty** | Prompt dan placeholder; tidak ada jawaban benar/salah. |
| **Error** | Save gagal: retry + teks dipertahankan; offline: jangan klaim tersimpan. |
| **Success** | “Refleksi tersimpan.” + kembali ke Today/Journal. |
| **Accessibility** | Heading per langkah; progress text; label textarea; skip berlabel; fokus ke heading saat langkah berubah; tidak mengumumkan setiap ketikan. |
| **Motion** | Step slide 220ms; reduced motion crossfade. |

**Aturan:** tidak wajib harian; tidak ada skor; tidak ada guilt-based messaging; tidak menilai kualitas hari.

---

### 7.24 Breathing Exercise (`/breathe`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Public; tidak menyimpan riwayat. FR-20. |
| **Tujuan** | Memberi ruang istirahat singkat melalui latihan napas sederhana yang aman dan dapat dihentikan kapan saja. |
| **Layout hierarchy** | Immersive/tenang. Atas: exit, fullscreen. Tengah: orb organik; fase (“Tarik napas”, “Hembuskan”); phase countdown; session countdown. Bawah: technique selector, duration 1/3/5 menit, Start/Pause/Resume/Stop. Safety note. |
| **Komponen utama** | BreathingShell, BreathingOrb, PhaseLabel, PhaseCountdown, SessionCountdown, TechniqueSelector, DurationSelector, BreathingControls, SafetyNote, CompletionMessage. |
| **Aksi primer** | Mulai latihan. |
| **Aksi sekunder** | Pause, resume, stop, ganti teknik/durasi, fullscreen. |
| **Interaksi** | Gentle default (4s inhale, 4s exhale); Relaxed (4s/6s); Box disabled; durasi 1/3/5; pause membekukan orb dan kedua countdown; stop menghentikan semua; tidak ada overlapping timer. |
| **Responsive** | Orb `clamp(220px, 60vw, 420px)`; kontrol bawah; selector sheet; landscape orb lebih kecil; safe area. |
| **Loading** | Statis; tidak ada aset audio. |
| **Empty** | Pre-start guidance “Ambil waktu untuk bernapas.” + pilih teknik/durasi. |
| **Error** | Timer gagal: reset ke idle dengan pesan tenang; tidak ada crash. Tidak ada audio yang bisa gagal. |
| **Success** | “Terima kasih sudah meluangkan waktu.” + Ulangi / Selesai. |
| **Accessibility** | Teks fase selalu terlihat; perubahan fase diumumkan; stop selalu terlihat; reduced motion memakai orb statis + countdown; tidak memaksa tahan napas; safety note terbaca. |
| **Motion** | Orb scale 0,72→1,0 selama inhale, hold tetap, exhale kembali; easing sine; pause freeze; reduced motion opacity/ring statis; tidak ada partikel. |

**Teknik:**

| Teknik | Inhale | Hold | Exhale | Hold after | Status |
|---|---|---|---|---|---|
| Gentle Breathing | 4s | — | 4s | — | Default. |
| Relaxed Breathing | 4s | — | 6s | — | Tersedia. |
| Box Breathing | 4s | 4s | 4s | 4s | Nonaktif sampai safety review. |

**Safety copy:** “Berhenti jika merasa pusing, sesak, atau tidak nyaman. Jangan lakukan latihan ini saat mengemudi atau melakukan aktivitas yang membutuhkan perhatian penuh. Daynest bukan pengganti bantuan profesional.”

---

### 7.25 Weekly Review (`/review`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated. FR-21. Should Have; tampil jika aktif. |
| **Tujuan** | Meninjau ritme minggu sendiri tanpa skor, perbandingan, atau tekanan. |
| **Layout hierarchy** | Header “Weekly Review” + navigasi minggu + “Minggu ini”. Ringkasan angka: selesai, dibuat, belum selesai, total fokus, jumlah sesi. Grafik batang selesai per hari. Breakdown kategori. CTA refleksi. |
| **Komponen utama** | WeekNavigator, ReviewSummary, CompletionBarChart, CategoryBreakdown, ReflectionCTA, EmptyState. |
| **Aksi primer** | Mulai refleksi mingguan (opsional). |
| **Aksi sekunder** | Navigasi minggu, buka task, mulai fokus. |
| **Interaksi** | Minggu Senin–Minggu; timezone pengguna; chart tooltip; tidak ada score/streak/leaderboard; pengguna dapat mengabaikan. |
| **Responsive** | Ringkasan 2×2; chart full width; breakdown list; tidak ada horizontal scroll. |
| **Loading** | Skeleton summary + chart 240px. |
| **Empty** | “Belum ada aktivitas tercatat minggu ini.” + Tambah task / Mulai fokus. |
| **Error** | Retry per section; chart gagal tidak memblokir ringkasan. |
| **Success** | Data akurat; refleksi tersimpan sebagai jurnal. |
| **Accessibility** | Ringkasan teks untuk chart; tabel alternatif; unit jelas; warna + label. |
| **Motion** | Chart draw 400ms sekali; reduced motion instant. |

**Definisi data (usulan untuk Phase 7):** selesai = `completed_at` dalam minggu; dibuat = `created_at` dalam minggu; belum selesai = task dengan planned/due date dalam minggu dan belum completed hingga akhir minggu; fokus = total durasi aktual sesi completed/stopped, tanpa pause/break. Konfirmasi definisi ini sebelum implementasi.

---

### 7.26 Settings (`/settings`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated. FR-23. |
| **Tujuan** | Mengelola profil, tampilan, fokus, suara, gerak, data, dan akun dengan aman. |
| **Layout hierarchy** | Header “Settings”; desktop: subnav kiri (Profil, Tampilan, Fokus, Suara, Gerak, Data, Akun) + konten max 720px. Mobile: section bertumpuk/accordion. |
| **Komponen utama** | SettingsNav, ProfileForm, AvatarPicker, ThemeRadio, DurationInput, SoundToggle, VolumeSlider, SoundPreview, MotionToggle, ExportPanel, DeleteAccountDialog, PasswordForm. |
| **Aksi primer** | Simpan perubahan section. |
| **Aksi sekunder** | Preview suara, export data, change password, logout, delete account. |
| **Interaksi** | Theme applies instantly; avatar preset; timezone select; duration 1–180 menit; sound toggle/volume 0–100; preview disabled jika asset belum ada; reduced motion toggle; export download; delete account confirmation kuat (ketik “HAPUS” + password/email sesuai keputusan Phase 1); logout. |
| **Responsive** | Subnav menjadi accordion atau tab horizontal scroll? Gunakan select/accordion, bukan horizontal scroll; form full width; destructive action di bawah. |
| **Loading** | Skeleton form; save button loading; export progress. |
| **Empty** | Tidak berlaku. |
| **Error** | Field error; save gagal toast + retry; export gagal pesan; audio preview gagal “Aset suara belum tersedia.”; delete gagal pesan aman. |
| **Success** | “Preferensi tersimpan.”; theme langsung; “Data sedang disiapkan.” → download; delete sukses → logout + pesan. |
| **Accessibility** | Fieldset/legend untuk radio; slider dengan nilai teks; switch label; confirm dialog fokus; error summary; destructive action terpisah. |
| **Motion** | Section change fade 140ms; theme instant (tanpa transisi warna global); reduced motion tidak memengaruhi. |

**Preferensi:** theme, timezone, default focus/short break/long break, timer sound enabled, volume, reduced motion. Preferensi non-sensitif boleh lokal; pengguna terdaftar dapat disinkronkan ke database. Jangan menyimpan password/token di localStorage.

---

### 7.27 Feedback (`/feedback`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Authenticated. FR-24. |
| **Tujuan** | Mengirim feedback dan melihat status feedback sendiri. |
| **Layout hierarchy** | Header “Feedback”; intro singkat; form: rating 1–5, category, message, privacy notice, submit; riwayat feedback sendiri di bawah/samping. |
| **Komponen utama** | RatingGroup, CategorySelect, FeedbackTextarea, PrivacyNotice, SubmitButton, FeedbackHistory, StatusBadge. |
| **Aksi primer** | Kirim feedback. |
| **Aksi sekunder** | Reset form, lihat status, buka Support. |
| **Interaksi** | Rating radio group; category select; message; notice “Feedback dapat dibaca admin. Jangan masukkan informasi pribadi sensitif.”; submit loading; sukses inline; history status. |
| **Responsive** | Satu kolom; rating 5 tombol 44px; history di bawah; tidak ada horizontal scroll. |
| **Loading** | Tombol loading; history skeleton. |
| **Empty** | History kosong: “Belum ada feedback yang kamu kirim.” Tidak memaksa. |
| **Error** | Submit gagal: pesan + retry, isi form dipertahankan; rate limit; history gagal retry. |
| **Success** | “Terima kasih. Feedback-mu sudah kami terima.” + referensi/status; form reset; history update. |
| **Accessibility** | Fieldset/legend rating; label kategori; textarea label; notice terbaca; error summary; status tidak hanya warna. |
| **Motion** | Success fade 200ms; no confetti; reduced motion instant. |

**Guardrail:** feedback bukan layanan darurat. Tampilkan “Jika kamu dalam bahaya atau membutuhkan bantuan segera, hubungi layanan darurat setempat.” Jangan menyebut nomor yang tidak diverifikasi.

---

### 7.28 Admin Overview (`/admin`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Admin only. FR-25. |
| **Tujuan** | Memberi gambaran operasional agregat: pengguna, traffic, fitur, feedback, dan error. |
| **Layout hierarchy** | Admin topbar: breadcrumb “Overview”, date range, refresh. KPI row: total user, new user, DAU/WAU/MAU, page views, total feedback/rating, sanitized errors. Charts: traffic line, registration trend, feature usage bar. Bawah: feedback summary, recent sanitized errors. |
| **Komponen utama** | DateRangeFilter, KpiCard, LineChart, BarChart, FeedbackSummary, ErrorSummary, RefreshButton. |
| **Aksi primer** | Ubah rentang tanggal. |
| **Aksi sekunder** | Refresh, buka Traffic/Users/Features/Feedback/System. |
| **Interaksi** | Filter tanggal Today/7d/30d/custom; chart tooltip; klik kartu membuka halaman terkait; tidak ada drill-down ke pengguna individual. |
| **Responsive** | KPI 2×2 mobile; chart stacked; table menjadi list; topbar filter menjadi sheet. |
| **Loading** | Skeleton KPI + chart 240px + list 5 row; chart tidak menggeser layout. |
| **Empty** | “Belum ada data pada rentang ini.” + ubah rentang. |
| **Error** | Section-level retry; chart gagal tidak memblokir KPI; error sanitized. |
| **Success** | Data ter-refresh dengan timestamp “Diperbarui 14.32”. |
| **Accessibility** | KPI sebagai definition list; chart ringkasan/tabel; filter label; tidak hanya warna. |
| **Motion** | Chart draw 300ms; reduced motion instant. |

**Guardrail:** angka agregat saja. Jangan menampilkan email, nama task, jurnal, Brain Dump, atau focus history individual.

---

### 7.29 Traffic Analytics (`/admin/traffic`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Admin only. FR-25, FR-26. |
| **Tujuan** | Memantau page views dan traffic anonim secara agregat. |
| **Layout hierarchy** | Header “Traffic”; date range; total page views; line chart; top routes list/table; device category breakdown; catatan pemisahan traffic anonim vs terdaftar. |
| **Komponen utama** | DateRangeFilter, TrafficChart, MetricBlock, RouteTable, DeviceBreakdown, DefinitionTooltip. |
| **Aksi primer** | Ubah rentang tanggal. |
| **Aksi sekunder** | Refresh, lihat definisi metrik. |
| **Interaksi** | Hover/focus tooltip; route table sortable; tidak ada session replay/keystroke; tidak ada URL dengan parameter sensitif. |
| **Responsive** | Chart full width; table menjadi stacked list; device breakdown bar; filter sheet. |
| **Loading** | Skeleton chart + 6 row. |
| **Empty** | “Belum ada traffic pada rentang ini.” |
| **Error** | Retry; pesan sanitized. |
| **Success** | Timestamp pembaruan. |
| **Accessibility** | Tabel alternatif; axis label; unit; legend. |
| **Motion** | Chart draw 300ms; reduced instant. |

**Definisi:** Page View = pembukaan halaman/navigasi valid; DAU/WAU/MAU hanya pengguna terdaftar unik; traffic anonim dipisahkan.

---

### 7.30 User Statistics (`/admin/users`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Admin only. FR-25. |
| **Tujuan** | Melihat statistik pengguna agregat tanpa membuka data individual. |
| **Layout hierarchy** | Header “Users”; date range; KPI total, new, DAU, WAU, MAU; registration trend; active trend; definisi metrik. Tidak ada user directory. |
| **Komponen utama** | DateRangeFilter, KpiCard, RegistrationChart, ActiveChart, DefinitionNote. |
| **Aksi primer** | Ubah rentang tanggal. |
| **Aksi sekunder** | Refresh, lihat definisi. |
| **Interaksi** | Filter tanggal; tooltip; tidak ada klik ke profil pengguna. |
| **Responsive** | KPI 2×2; chart stacked; filter sheet. |
| **Loading** | Skeleton KPI + chart. |
| **Empty** | “Belum ada data pengguna pada rentang ini.” |
| **Error** | Retry; sanitized. |
| **Success** | Timestamp. |
| **Accessibility** | Ringkasan teks; chart tabel; definisi. |
| **Motion** | Chart draw 300ms; reduced instant. |

**Guardrail:** halaman ini secara eksplisit **bukan** daftar pengguna. Tidak ada email, ID individual, atau drill-down. Admin tidak memperoleh akses ke task/jurnal pengguna lain.

---

### 7.31 Feature Usage (`/admin/features`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Admin only. FR-25, FR-26. |
| **Tujuan** | Melihat intensitas penggunaan fitur berdasarkan event yang diizinkan. |
| **Layout hierarchy** | Header “Features”; date range; bar chart; tabel event: event name, jumlah, kategori fitur, periode; catatan bahwa isi task/jurnal tidak termasuk. |
| **Komponen utama** | DateRangeFilter, FeatureBarChart, EventTable, MetricDefinition. |
| **Aksi primer** | Ubah rentang tanggal. |
| **Aksi sekunder** | Refresh; sort event. |
| **Interaksi** | Filter; sort; tooltip; tidak ada data konten. |
| **Responsive** | Chart full width; event table menjadi stacked list; filter sheet. |
| **Loading** | Skeleton chart + table. |
| **Empty** | “Belum ada event fitur pada rentang ini.” |
| **Error** | Retry; sanitized. |
| **Success** | Timestamp. |
| **Accessibility** | Tabel; unit; legend; tidak hanya warna. |
| **Motion** | Chart draw 300ms; reduced instant. |

**Allowed events:** `page_view`, `signup_completed`, `feature_opened`, `task_created`, `task_completed`, `focus_session_started`, `focus_session_completed`, `journal_feature_opened`, `breathing_started`, `feedback_submitted`, `pwa_install_completed`. Tidak ada task title, journal content, Brain Dump, reflection answers, password, atau token.

---

### 7.32 Feedback Management (`/admin/feedback`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Admin only. FR-27. |
| **Tujuan** | Meninjau feedback yang sengaja dikirim pengguna dan memperbarui statusnya. |
| **Layout hierarchy** | Header “Feedback”; filter bar (category, rating, status, search); table/list feedback; detail panel; status select; pagination. Desktop master-detail; mobile list → detail sheet/page. |
| **Komponen utama** | FilterBar, SearchInput, FeedbackTable, FeedbackDetail, RatingDisplay, StatusSelect, Pagination, AuditNotice. |
| **Aksi primer** | Perbarui status feedback. |
| **Aksi sekunder** | Filter, search, buka detail, pagination. |
| **Interaksi** | Filter di URL; buka detail; ubah status New/Reviewed/In Progress/Resolved; konfirmasi perubahan; audit event dicatat; tidak ada akses ke task/jurnal. |
| **Responsive** | Table menjadi stacked list; detail sheet; filter sheet; tidak ada horizontal scroll. |
| **Loading** | Skeleton table + detail. |
| **Empty** | “Belum ada feedback.” / “Tidak ada feedback yang cocok.” + reset filter. |
| **Error** | Retry; update gagal toast + revert; detail gagal tetap di list. |
| **Success** | Toast “Status feedback diperbarui.” + timestamp; audit note “Tindakan ini dicatat.” |
| **Accessibility** | Table caption; filter label; status select label; detail focus; rating text “4 dari 5”. |
| **Motion** | Detail slide 200ms; reduced instant. |

**Privasi:** tampilkan hanya isi feedback yang dikirim. Jangan menampilkan identitas pengguna kecuali benar-benar diperlukan untuk operasional; default tanpa email/nama. Feedback bukan akses ke data pribadi lain.

---

### 7.33 System Monitoring (`/admin/system`)

| Item | Spesifikasi |
|---|---|
| **Route / akses** | Admin only. FR-28. Should Have. |
| **Tujuan** | Memantau sanitized application errors tanpa membocorkan data sensitif. |
| **Layout hierarchy** | Header “System”; ringkasan severity; filter status/severity/route; tabel error: timestamp, category, route, frequency, severity, status; detail panel sanitized. |
| **Komponen utama** | SeveritySummary, ErrorFilter, ErrorTable, ErrorDetail, StatusSelect, RefreshButton. |
| **Aksi primer** | Perbarui status error. |
| **Aksi sekunder** | Filter, refresh, buka detail. |
| **Interaksi** | Filter; detail; status Baru/Ditinjau/Selesai; tidak ada stack trace mentah, environment secrets, token, atau isi task/jurnal. |
| **Responsive** | Table menjadi stacked list; detail sheet; filter sheet. |
| **Loading** | Skeleton summary + table. |
| **Empty** | “Tidak ada error tercatat.” (positif, tanpa celebratory). |
| **Error** | Retry; jika monitoring belum aktif, tampilkan “Monitoring belum tersedia.” |
| **Success** | Status update toast; audit note. |
| **Accessibility** | Severity teks + ikon; table caption; filter label; detail focus. |
| **Motion** | Minimal; reduced instant. |

**Sanitization:** error message tidak boleh memuat password, token, cookie, task title/description, journal content, Brain Dump, reflection answers, email lengkap, atau environment secrets. Tampilkan kategori, route tersanitasi, timestamp, frekuensi, severity, status.

---

## 8. Feature Design Deep Dives

### 8.1 Task Capture & Editing Model

**Prinsip:** membuat task harus bisa dilakukan dalam <15 detik (success metric PRD). Hanya title yang wajib.

| Aksi | UI | Perilaku |
|---|---|---|
| Quick Add | Inline composer di Today/Tasks/Inbox | Fokus ke input; Enter menyimpan; field lain opsional; “Simpan & tambah lagi” dengan `Shift+Enter` (desktop). |
| Detail | Klik row / Enter | Desktop inspector; mobile full page; deep link `/tasks/[id]`. |
| Complete | Checkbox 24px di area 44px | Optimistic; `completed_at` diisi; toast + Undo 5s. |
| Reopen | Checkbox completed / menu Completed | Hapus `completed_at`; kembali ke view sebelumnya. |
| Priority | Indicator / select di detail | P1–P4 atau belum; langsung tersimpan; bisa diubah kapan saja. |
| Category | Picker + create inline | Opsional; hapus kategori tidak menghapus task; task menjadi uncategorized. |
| Reschedule | Date picker / calendar drag | Planned date dan due date terpisah; due time opsional. |
| Delete | Menu → dialog | Konfirmasi jika ada description/subtask; Undo 5s; cascade subtask; focus history ref menjadi null. |
| Search | Toolbar / `/` | Debounce 250ms; tidak mengirim isi ke analytics. |
| Filter/Sort | Chips + menu | State di URL; reset jelas; hasil count diumumkan. |

**Status:** Pending, In Progress, Completed. Tidak ada Kanban board. “In Progress” hanya pilihan di detail, bukan kolom terpisah.

**Overdue:** kondisi turunan dari due date + status, bukan status database. Tampil dengan ikon + teks “Terlambat”, warna error, tetapi tetap bisa diselesaikan tanpa penalti.

**Today dedupe:** task dengan planned date hari ini, deadline hari ini, overdue, dan completed hari ini dihitung unik berdasarkan `task.id`. Task yang memenuhi beberapa kondisi hanya muncul di bagian paling relevan (Terlambat → Hari ini → Selesai).

**Recurring Tasks (Deferred):** tidak ada UI aktif pada v1.0.0. Jika diimplementasikan, tambahkan section “Ulangi” di Task Detail dengan daily/weekly/monthly, end date opsional, dan skip occurrence. Jangan menghambat task management utama.

### 8.2 Priority & Eisenhower Matrix

**Empat pertanyaan bantuan** (rule-based, tanpa AI):

1. Apakah tugas ini penting?
2. Apakah tugas ini mendesak?

| Penting | Mendesak | Rekomendasi |
|---|---|---|
| Ya | Ya | P1 — Do First |
| Ya | Tidak | P2 — Schedule |
| Tidak | Ya | P3 — Delegate |
| Tidak | Tidak | P4 — Eliminate |

**Alur:** pilih task → “Bantu tentukan prioritas” → dua pertanyaan radio Ya/Tidak → rekomendasi → “Gunakan P1” atau “Pilih sendiri” → simpan. Pengguna selalu bisa override.

**Aturan visual:**

- P1–P4 memakai huruf + warna + label. Jangan hanya warna.
- Indicator 22px: rounded square `radius-xs`, huruf `1–4`, border tipis; unprioritized memakai tanda “–”.
- Di row, indicator muncul sebelum judul. Di menu, tampil “P1 · Do First”.
- Perubahan priority tidak boleh mengubah layout row; hanya indicator crossfade.
- Deadline tidak otomatis importance; overdue tidak otomatis P1; P3 tidak membutuhkan delegasi; P4 tidak menghapus task.

**Matrix:** lihat §7.16. Drag-and-drop memakai dnd-kit; alternatif non-drag wajib. Perubahan quadrant = perubahan priority, bukan duplikasi. Completed dapat disembunyikan.

### 8.3 Daily Top Three

- Maksimal tiga task per hari; boleh kurang; tidak wajib.
- Slot bernomor editorial `01`, `02`, `03` dengan garis pemisah, bukan tiga kartu.
- Pemilihan manual dari task hari ini/Inbox/Upcoming; search di picker.
- Reorder via drag handle + menu “Naikkan/Turunkan”; keyboard.
- Aksi per slot: buka task, mulai fokus, tandai selesai, hapus dari Top Three.
- Tidak mengubah priority asli; tidak memberi penalti jika tidak selesai.
- Jika kosong: tiga slot garis putus-putus dengan “Pilih satu hal utama”.
- Data disimpan di `daily_plans`/`daily_plan_items`; unik per user + tanggal lokal; maksimal tiga item; tidak ada duplikat task.

### 8.4 Calendar

- Monthly grid 7 kolom; hari Senin–Minggu; tanggal di luar bulan diredupkan.
- Planned task = dot penuh; deadline = cincin; keduanya bisa muncul.
- Kategori memakai dot warna + nama di agenda, bukan warna saja.
- Selected day panel menampilkan agenda, add task, dan deadline.
- Mobile: agenda-first; grid dapat dilipat; tidak ada horizontal scroll.
- Reschedule: drag di desktop; menu “Pindahkan ke tanggal…” selalu tersedia; mobile date picker.
- Tambah task dari tanggal terpilih mengisi planned date; due date tetap terpisah.
- Tidak memakai external calendar API.

### 8.5 Focus Mode

#### 8.5.1 Tiga Mode

| Mode | Arah | Durasi | Completion sound |
|---|---|---|---|
| Pomodoro | Countdown | Focus 25m, short 5m, long 15m; 4 sesi sebelum long break; durasi dapat diubah di Settings | `focus-complete.mp3`, `break-complete.mp3` |
| Custom Timer | Countdown | 1–180 menit; preset 15/25/45/60 | `timer-complete.mp3` |
| Stopwatch | Count up | Tanpa batas | Tidak ada |

#### 8.5.2 State Machine

| State | Timer | Kontrol | Transisi |
|---|---|---|---|
| `idle` | 00:00 / durasi penuh | Start, mode, task, sound | Start → running. |
| `running` | Berjalan | Pause, stop, reset, fullscreen | Pause → paused; selesai → completed. |
| `paused` | Beku | Resume, stop, reset | Resume → running; stop → stopped. |
| `break` | Countdown istirahat | Skip break, stop | Selesai → completed/next focus. |
| `completed` | 00:00 | Continue, break, mark done, breathe, finish | Pilih aksi. |
| `stopped` | Beku / reset | Start baru | Simpan durasi aktual jika ada sesi. |
| `restored` | Dari timestamp | Resume/stop | Jika sudah lewat, completion sekali. |

#### 8.5.3 Timestamp Engine — Kontrak Visual

- Timer tidak mengurangi angka per interval. Hitung `remaining = endAt - now` atau `elapsed = now - startedAt - pausedTotal`.
- Pause menyimpan `pausedAt` dan menambah `pausedTotal` saat resume. Pause tidak dihitung sebagai durasi fokus.
- Break tidak dihitung sebagai durasi fokus.
- Background tab: saat kembali, hitung ulang dari timestamp; completion event hanya sekali.
- Refresh: restore sesi jika didukung; tampilkan “Sesi dipulihkan” dan sisa waktu yang benar.
- Duplicate timer dicegah di UI dan server; satu active session per pengguna.
- Completion event dedupe dengan ID sesi; audio hanya sekali per event.
- Stopwatch tidak memiliki completion; stop menyimpan durasi elapsed.

#### 8.5.4 Layout & Kontrol

- Ring 2px/6px, progress linear; digit tabular; label sesi (“Fokus”, “Short Break”, “Long Break”).
- Session dots 4 untuk Pomodoro; dot aktif terisi; selesai memakai check kecil.
- Tombol utama 56px di desktop, 52px di mobile; ikon + label.
- Stop selalu terlihat saat running/paused; reset tersedia di menu jika ruang terbatas.
- Task selector: tombol “Pilih task” / judul task + ganti; boleh kosong.
- Fullscreen: sembunyikan chrome; exit tetap terlihat; `Esc` keluar.
- Sound: toggle + volume di popover; volume slider 0–100; preview hanya di Settings.
- Completion overlay: satu fokus, maksimal 6 aksi; jangan menumpuk modal.

#### 8.5.5 Audio & Fallback

| Kondisi | Perilaku |
|---|---|
| Sound on, file ada, browser mengizinkan | Putar file sesuai mapping, sekali. |
| Sound on, file tidak ada | Jangan crash; tampilkan visual completion + toast “Suara belum tersedia.” |
| Sound off | Tidak memutar; visual completion tetap. |
| Browser memblokir autoplay | Catch error; visual completion; tidak meminta izin berulang. |
| File gagal decode | Sama seperti file tidak ada; log sanitized. |
| Navigasi/keluar | Stop audio; cleanup resource. |
| Completion ganda | Dedupe; hanya satu audio. |

**Visual fallback wajib:** overlay completion, teks status, ikon check, dan update judul tab “(Selesai) Fokus” sampai pengguna kembali. Tidak ada flashing.

#### 8.5.6 Guest vs Authenticated

| Fitur | Guest | User |
|---|---|---|
| Timer | Ya | Ya |
| Task selection | Tidak | Ya |
| Simpan history | Tidak | Ya |
| Restore after refresh | Terbatas di sesi | Ya, jika didukung |
| Breathe dari completion | Ya | Ya |

Guest melihat banner halus: “Masuk untuk menyimpan riwayat fokus dan menghubungkan task.” Tidak memblokir timer.

### 8.6 Journaling

#### 8.6.1 Prinsip

- Jurnal terasa seperti kertas, bukan form. Tidak ada toolbar rich text pada v1.0.0; plain text dengan paragraf.
- Chrome menghilang saat menulis; hanya save status dan exit yang tersisa.
- Tidak ada AI analysis, sentiment, atau rekomendasi.
- Tidak ada shared cache; jangan menampilkan cuplikan di halaman publik.
- Jangan mengklaim end-to-end encryption. Gunakan “Hanya kamu yang dapat membaca jurnal ini” sesuai RLS.

#### 8.6.2 Tipe Entri

| Tipe | Entry point | Layout |
|---|---|---|
| Free Journal | Journal → Tulis | Editor bebas. |
| Morning Reflection | Today card / Journal menu | 3 prompt, opsional. |
| Evening Reflection | Today card / Journal menu | 3 prompt + ringkasan task opsional. |
| Brain Dump | Journal menu | Canvas bebas + selection-to-task. |

#### 8.6.3 Autosave

- Buat draft ID sekali; jangan membuat entri baru setiap autosave.
- Debounce 1000ms setelah perubahan terakhir; simpan saat blur, pindah route, atau beforeunload jika memungkinkan.
- Status jujur: `dirty` → `saving` → `saved`/`error`/`offline`.
- Retry dengan backoff singkat; jangan menimpa konten pengguna dengan versi server lama.
- Jika offline, jangan mengklaim tersimpan; pertahankan teks di memori dan peringatkan sebelum keluar. Sinkronisasi offline bukan kebutuhan v1.0.0.
- Jangan menghasilkan duplicate entries saat save berulang.

#### 8.6.4 Selection → Task

- Pengguna menyeleksi teks di Brain Dump atau Journal Editor.
- Toolbar seleksi muncul dengan “Buat task”.
- Sheet task terbuka: title = teks terpilih (editable), priority/category/due opsional.
- Konfirmasi membuat task independen; teks asli tidak dihapus; jurnal tidak dihapus.
- Hanya teks terpilih + field task yang dikirim; bukan seluruh jurnal.
- Jika task creation gagal, teks tetap ada dan sheet tetap terbuka dengan error.

#### 8.6.5 Delete & Unsaved Changes

- Delete jurnal memakai dialog dengan judul entri; tindakan irreversible; tidak ada undo palsu.
- Unsaved changes: dialog “Simpan dan tinggalkan / Tinggalkan / Batal”; jangan memblokir browser tanpa penjelasan.
- Menghapus jurnal tidak menghapus task yang dibuat darinya.

### 8.7 Brain Dump to Task

**Flow visual:**

1. Brain Dump canvas terbuka; prompt tenang; tidak ada tombol simpan yang mendominasi.
2. Pengguna menyeleksi teks → toolbar seleksi “Buat task”.
3. Sheet “Buat task” muncul: title terisi teks terpilih, field priority/category/due opsional.
4. Pengguna dapat mengubah title.
5. “Simpan task” → konfirmasi; task dibuat; sheet menutup.
6. Toast “Task dibuat.” + “Buka task”; teks asli tetap di canvas.
7. Pengguna dapat menyimpan jurnal atau membuang tulisan.

**Aturan:**

- Tidak ada AI extraction; hanya teks yang dipilih.
- Task tidak dibuat tanpa konfirmasi.
- Teks jurnal asli tidak otomatis dihapus.
- Task menjadi data independen; menghapus jurnal tidak menghapus task.
- Hanya teks terpilih + field task yang dikirim dalam request.
- Jika seleksi kosong, tombol disabled dengan tooltip “Pilih teks terlebih dahulu”.
- Keyboard: seleksi teks, `Ctrl/Cmd+Enter` membuka sheet? Opsional; tombol selalu tersedia.

### 8.8 Breathing Exercise

**Prinsip:** sederhana, aman, dapat dihentikan. Tidak ada nature sounds, audio mixer, grounding, voice guidance, meditation library, sleep sounds, interactive garden, atau penilaian kesehatan.

**Fase & animasi:**

| Fase | Gentle | Relaxed | Box (disabled) | Orb |
|---|---|---|---|---|
| Inhale | 4s | 4s | 4s | Scale 0,72 → 1,0. |
| Hold | — | — | 4s | Tetap besar. |
| Exhale | 4s | 6s | 4s | Scale 1,0 → 0,72. |
| Hold after | — | — | 4s | Tetap kecil. |
| Cycle | 8s | 10s | 16s | Loop sampai durasi sesi habis. |

- Orb: 2–3 lingkaran konsentris, fill moss/olive dengan opacity 0,18–0,35, border 1px; tidak memakai gradient berat.
- Animasi mengikuti timer fase, bukan animasi dekoratif terpisah. Pause membekukan orb pada skala saat itu.
- Fase hold mempertahankan ukuran; jangan “bernapas” sendiri.
- Text guidance selalu terlihat: “Tarik napas dengan lembut.”, “Hembuskan perlahan.”, “Bernapaslah seperti biasa.”
- Phase countdown dan session countdown memakai angka tabular.
- Selesai: “Terima kasih sudah meluangkan waktu.” + Ulangi/Selesai.
- Stop: konfirmasi hanya jika sesi >10 detik; langsung berhenti, tanpa guilt.

**Reduced motion:** orb statis dengan ring yang berubah opacity halus; phase countdown tetap; tidak ada scale besar. Tetap ada teks.

**Safety:** lihat §7.24. Pengguna dapat berhenti kapan saja; tidak dipaksa mengikuti ritme; tahan napas opsional; tidak ada kompetisi; tidak ada hyperventilation; jangan digunakan saat mengemudi.

**Timer:** timestamp-based; satu sesi aktif; pause tidak dihitung; tidak ada overlapping timer; tidak ada riwayat sesi.

### 8.9 Weekly Review

- Minggu Senin–Minggu; timezone pengguna.
- Ringkasan: tasks completed, tasks created, unfinished, total focus duration, focus session count.
- Grafik: completed per day (bar), completed by category (horizontal bar/list).
- Tidak ada productivity score, perbandingan, leaderboard, streak, atau ranking.
- Refleksi mingguan opsional; disimpan sebagai jurnal.
- Empty state tenang; pengguna boleh mengabaikan halaman.
- Angka memakai tabular nums; satuan jelas (“3 j 20 m”).
- Chart memiliki tabel alternatif.

### 8.10 Settings & Preferences

| Preferensi | Default | Kontrol | Penyimpanan | Catatan |
|---|---|---|---|---|
| Theme | System | Radio: System/Light/Dark | Lokal + DB untuk user | Terapkan instan; tidak ada flash. |
| Timezone | Browser | Select timezone | DB | Menentukan batas hari. |
| Display name | — | Text input | DB | Boleh kosong; fallback “Kamu”. |
| Avatar | Inisial | 6 preset + fallback | DB (`avatar_url`/key) | Tidak ada upload. |
| Default focus | 25m | Number/stepper 1–180 | DB | Dipakai Pomodoro/Custom. |
| Short break | 5m | Number/stepper 1–60 | DB | — |
| Long break | 15m | Number/stepper 1–120 | DB | — |
| Timer sound | On | Switch | DB | Jika asset belum ada, tetap on tetapi preview disabled. |
| Volume | 70% | Slider 0–100 | DB | Preview hanya di Settings. |
| Reduced motion | System | Switch | DB + lokal | Menghormati `prefers-reduced-motion`. |
| Export data | — | Button JSON/CSV | Server | Status loading/sukses/error. |
| Delete account | — | Destructive dialog | Server | Konfirmasi kuat; logout setelah sukses. |
| Change password | — | Form | Supabase Auth | Validasi password; tidak menampilkan password. |

**Aturan:** preferensi non-sensitif boleh lokal; pengguna terdaftar dapat disinkronkan. Jangan menyimpan token/password di localStorage. Jangan menambahkan preferensi yang tidak ada di PRD (mis. notifikasi browser, bahasa, soundscape).

### 8.11 Feedback

- Rating 1–5 dengan label verbal: 1 “Sangat tidak membantu”, 3 “Cukup”, 5 “Sangat membantu”. Jangan memakai bintang tanpa label.
- Kategori: General Feedback, Bug Report, Feature Request, UI/UX Suggestion, Performance Issue, Other.
- Status: New, Reviewed, In Progress, Resolved.
- Pesan wajib; batas karakter mengikuti implementasi; jika ada batas, tampilkan counter.
- Notice: “Feedback dapat dibaca admin. Jangan masukkan informasi pribadi sensitif.”
- Bukan layanan darurat; tampilkan arahan bantuan profesional tanpa nomor yang tidak diverifikasi.
- Pengguna dapat melihat status feedback sendiri; tidak ada balasan chat.

### 8.12 Contextual Messages

**Aturan:** rule-based, deterministik, tanpa AI; tidak mengklaim mengetahui perasaan; tidak toxic positivity; tidak guilt-based; tidak memakai kutipan palsu. Gunakan “kamu”, sentence case, tanpa emoji.

**Greeting berdasarkan waktu lokal:**

| Waktu | Greeting |
|---|---|
| 04.00–10.59 | “Selamat pagi. Apa yang ingin kamu selesaikan hari ini?” |
| 11.00–14.59 | “Selamat siang. Satu hal dalam satu waktu.” |
| 15.00–17.59 | “Selamat sore. Bagaimana harimu berjalan?” |
| 18.00–03.59 | “Selamat malam. Tidak apa-apa berhenti di sini.” |

**Message bank:**

| Konteks | Kondisi | Pesan |
|---|---|---|
| Today kosong | Tidak ada task hari ini | “Belum ada rencana hari ini. Mulai dari satu hal kecil.” |
| Today ada task | Ada task, belum ada Top Three | “Pilih satu hal yang paling penting hari ini.” |
| Task selesai | Satu task selesai | “Satu hal sudah selesai.” |
| Semua selesai | Semua task hari ini selesai | “Semua yang direncanakan sudah selesai. Sisakan ruang untuk istirahat.” |
| Overdue | Ada task terlambat | “Ada beberapa hal yang belum selesai. Pilih satu untuk dilanjutkan.” |
| Focus selesai | Sesi fokus selesai | “Waktu fokus selesai. Ingin melanjutkan atau beristirahat?” |
| Break selesai | Istirahat selesai | “Istirahat selesai. Kembali saat kamu siap.” |
| Focus tanpa task | Guest/user tanpa task | “Fokus tanpa task juga tidak apa-apa.” |
| Journal kosong | Belum ada entri | “Belum ada tulisan. Mulai dari satu paragraf.” |
| Brain Dump | Halaman dibuka | “Tuliskan apa pun yang sedang memenuhi pikiranmu. Tidak harus rapi.” |
| Breathe | Halaman dibuka | “Ambil waktu untuk bernapas.” |
| Breathe selesai | Sesi selesai | “Terima kasih sudah meluangkan waktu.” |
| Offline | Navigator offline | “Kamu sedang offline. Focus dan Breathe tetap bisa digunakan.” |
| Autosave error | Save gagal | “Tidak dapat menyimpan. Tulisanmu masih ada di sini. Coba lagi.” |
| Audio missing | Asset tidak ada | “Suara belum tersedia. Sesi tetap selesai.” |
| Guest focus | Belum login | “Masuk untuk menyimpan riwayat fokus dan menghubungkan task.” |
| Feedback sukses | Submit sukses | “Terima kasih. Feedback-mu sudah kami terima.” |

**Dilarang:** “Kamu gagal”, “Jangan malas”, “Streak-mu hilang”, “Kamu belum cukup produktif”, “Kamu harus bisa”, “Ini akan mengubah hidupmu”, kutipan motivasi palsu.

### 8.13 PWA & Offline UX

- Manifest: name “Daynest”, short_name “Daynest”, description sesuai PRD, start_url `/today` (fallback `/`), display `standalone`, theme `#354839`, background `#F5F3EB`, icons 192/512/maskable.
- Service worker: cache public shell, public illustrations, Focus, Breathe, audio timer jika tersedia. Jangan cache task, journal, auth, profile, feedback, atau API privat.
- Offline page `/offline`; navigasi privat saat offline menampilkan pesan, bukan data lama.
- Update mechanism: tampilkan toast “Versi baru tersedia.” + “Muat ulang”; jangan reload paksa saat pengguna menulis.
- Install: tombol “Pasang Daynest” di Settings (Aplikasi) jika `beforeinstallprompt` tersedia; tidak ada prompt agresif di Today.
- Standalone safe area: bottom nav dan sheet memperhitungkan `env(safe-area-inset-bottom)`.
- Background execution mengikuti browser; jangan menjanjikan timer/audio tetap berjalan setelah aplikasi ditutup.

---

## 9. Component Design System

### 9.0 Aturan Umum Komponen

- Semua komponen memakai semantic token; tidak ada hex langsung di komponen.
- Focus ring 2px + offset 2px; tidak dihapus.
- Target sentuh minimal 44×44px.
- Loading state tidak mengubah lebar komponen secara mendadak.
- Hover hanya untuk pointer; aksi penting juga tersedia via keyboard/tap.
- Tidak ada komponen yang hanya mengandalkan warna.
- Semua teks UI berbahasa Indonesia, kecuali nama produk/fitur.
- Komponen harus bekerja di light, dark, dan Focus canvas.

---

### 9.1 Button

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Label; leading icon opsional; trailing icon opsional; loading spinner menggantikan leading icon. |
| **Variants** | Primary (forest fill), Secondary (outline), Ghost (tanpa fill), Destructive (error), Link. |
| **Sizes** | `sm` 32px (admin/compact), `md` 40px (default), `lg` 48px (auth/hero); icon-only 40/44px. |
| **States** | Rest, hover, active, focus-visible, disabled, loading, selected (untuk toggle). |
| **Behavior** | Minimum label 1 kata; icon-only wajib `aria-label`; loading mencegah double click; destructive tidak pernah menjadi default focus. |
| **Accessibility** | `<button>` native; `type="button"` kecuali submit; label jelas; spinner `aria-hidden`; `aria-busy` saat loading. |
| **Motion** | Background 140ms; press scale 0,98 80ms; reduced motion tanpa scale. |
| **Rules** | Jangan memakai pill untuk CTA; jangan memakai gradient; satu primary per layar. |

### 9.2 Input

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Label persisten; input; helper opsional; error opsional; leading/trailing icon opsional. |
| **Variants** | Text, email, password, number, date, time, search. |
| **Sizes** | 40px default; 44px mobile; 36px admin compact. |
| **States** | Rest, hover, focus, filled, disabled, readonly, error, success. |
| **Behavior** | Label tidak boleh hanya placeholder; error setelah blur/submit; password show/hide; search debounce 250ms. |
| **Accessibility** | `aria-describedby` untuk helper/error; `aria-invalid`; autocomplete sesuai; error text tidak hanya warna. |
| **Motion** | Border/ring 140ms; error fade 140ms. |
| **Rules** | Border default `border-strong` 3:1; radius 8px; jangan memakai input tanpa label. |

### 9.3 Textarea

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Label; textarea; helper; counter jika ada batas; error. |
| **Variants** | Default, journal, brain dump, feedback. |
| **Sizes** | Min 3 baris; journal min 12 baris; auto-grow sampai max-height lalu scroll internal. |
| **States** | Rest, focus, error, disabled, readonly, autosave. |
| **Behavior** | Enter membuat baris baru; `Ctrl/Cmd+Enter` submit jika form; autosave tidak mengganggu kursor. |
| **Accessibility** | Label; `aria-describedby`; tidak memakai contenteditable jika plain text cukup. |
| **Motion** | Fokus 140ms; tidak ada animasi tinggi saat mengetik. |
| **Rules** | Journal memakai Fraunces 19/32; feedback memakai DM Sans 16/24; jangan memakai placeholder sebagai satu-satunya instruksi. |

### 9.4 Select

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Label; trigger; chevron; menu; selected check; helper/error. |
| **Variants** | Single select; combobox dengan search (kategori/timezone); native select untuk mobile jika lebih baik. |
| **Sizes** | 40px default; 44px mobile; 36px admin. |
| **States** | Rest, open, focus, selected, disabled, error, loading. |
| **Behavior** | Keyboard: Enter/Space buka, arrow navigasi, Enter pilih, Esc tutup; typeahead; menu max-height 320px. |
| **Accessibility** | `role="listbox"`/`option` atau native; `aria-expanded`; label; selected state. |
| **Motion** | Menu 140ms fade/scale 0,98→1; reduced instant. |
| **Rules** | Jangan memakai select untuk prioritas P1–P4 di row (gunakan indicator + menu); gunakan select di detail. |

### 9.5 Checkbox

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Kotak 20px; check; label; optional description. |
| **Variants** | Default, task completion (24px), indeterminate (subtask parent). |
| **Sizes** | 20px visual; 44px target. |
| **States** | Rest, hover, focus, checked, indeterminate, disabled, error. |
| **Behavior** | Space toggle; klik label toggle; optimistic untuk task; animasi check draw 160ms. |
| **Accessibility** | Native input; label terhubung; `aria-checked="mixed"` untuk indeterminate; status diumumkan. |
| **Motion** | Check draw 160ms; row completion 220ms; reduced instant. |
| **Rules** | Jangan memakai checkbox untuk aksi destruktif; jangan menyembunyikan label. |

### 9.6 Radio

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Lingkaran 20px; label; optional description; group legend. |
| **Variants** | Default, card radio (theme/rating/duration), segmented (mode Focus). |
| **Sizes** | 20px visual; 44px target. |
| **States** | Rest, hover, focus, selected, disabled, error. |
| **Behavior** | Arrow keys dalam group; Space pilih; satu pilihan. |
| **Accessibility** | `<fieldset>` + `<legend>`; label; `aria-describedby`; selected state. |
| **Motion** | Dot scale 120ms; reduced instant. |
| **Rules** | Rating 1–5 memakai radio, bukan bintang tanpa label. |

### 9.7 Switch

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Track 40×24; thumb 20; label; optional description. |
| **Variants** | Default, compact admin. |
| **Sizes** | 40×24; 44px target. |
| **States** | Off, on, hover, focus, disabled, loading. |
| **Behavior** | Space toggle; perubahan langsung tersimpan dengan status; tidak memakai switch untuk pilihan yang membutuhkan konfirmasi. |
| **Accessibility** | `role="switch"` + `aria-checked`; label; status diumumkan. |
| **Motion** | Thumb 160ms; reduced instant. |
| **Rules** | Jangan memakai switch untuk theme (gunakan radio 3 pilihan). |

### 9.8 Task Row

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Checkbox 24px; priority indicator 22px; title; metadata (category, planned/due, subtask progress); trailing more menu; drag handle (jika reorder). |
| **Variants** | Default, compact (matrix/calendar), completed, overdue, selected, draggable, skeleton. |
| **Sizes** | User row min 56px; compact 44px; padding 12–16px. |
| **States** | Rest, hover, focus-within, selected, completed, overdue, dragging, disabled. |
| **Behavior** | Space toggle; Enter buka detail; more menu keyboard; drag hanya jika diperlukan; swipe tidak wajib. |
| **Accessibility** | Checkbox label = task title; metadata terbaca; status selesai diumumkan; priority label P1–P4; drag punya alternatif. |
| **Motion** | Hover background 140ms; complete 220ms; row remove 180ms; drag lift 120ms. |
| **Rules** | Jangan memakai checkbox di dalam link; title adalah target utama; metadata boleh truncate dengan tooltip, title tidak. |

### 9.9 Priority Indicator

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Rounded square 22px; huruf `1–4` atau `–`; border; optional tooltip. |
| **Variants** | P1, P2, P3, P4, unprioritized, compact (16px di matrix). |
| **States** | Default, hover, focus, selected, disabled. |
| **Behavior** | Klik membuka menu prioritas; tooltip “P1 · Do First”; perubahan langsung. |
| **Accessibility** | `aria-label="Prioritas P1, Do First"`; jangan hanya warna; huruf selalu ada. |
| **Motion** | Crossfade 140ms; no bounce. |
| **Rules** | Jangan memakai dot warna saja; jangan memakai bendera tanpa huruf. |

### 9.10 Category Indicator

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Dot 8px; nama kategori; optional icon. |
| **Variants** | Dot + label; dot only (calendar); chip filter. |
| **States** | Default, selected, muted, uncategorized. |
| **Behavior** | Klik filter; di row hanya indikator, bukan tombol terpisah. |
| **Accessibility** | Nama kategori selalu ada di teks; warna bukan satu-satunya; kontras dot minimal 3:1. |
| **Motion** | 140ms. |
| **Rules** | Kategori pengguna tidak dikirim ke analytics; warna kategori dipilih dari palette aman. |

### 9.11 Progress Indicator

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Track; fill; label teks; optional value. |
| **Variants** | Linear daily; linear subtask; ring focus; small weekly. |
| **Sizes** | 4px daily; 6px focus ring; 2px subtask. |
| **States** | 0%, partial, complete, indeterminate (hindari). |
| **Behavior** | Non-interaktif; update halus; teks selalu menyertai. |
| **Accessibility** | `role="progressbar"`; `aria-valuenow/min/max`; teks “2 dari 5”. |
| **Motion** | Width 320ms; reduced instant. |
| **Rules** | Jangan memakai progress sebagai gamifikasi; tidak ada skor. |

### 9.12 Timer

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Ring SVG; digits; session label; session dots; controls; optional task label. |
| **Variants** | Pomodoro, custom, stopwatch; compact (header/mini), full (Focus). |
| **Sizes** | Full ring max 420px; digits clamp 64–160px; compact 20px. |
| **States** | Idle, running, paused, break, completed, stopped, restored. |
| **Behavior** | Timestamp-based; pause beku; resume; reset; stop; skip break; fullscreen; sound. |
| **Accessibility** | `role="timer"`; jangan announce per detik; milestone; kontrol label; `Space` pada kontrol. |
| **Motion** | Ring linear; digits tanpa animasi; completion 240ms. |
| **Rules** | Jangan memakai animasi detak yang mengganggu; stopwatch tanpa completion sound. |

### 9.13 Breathing Orb

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | 2–3 lingkaran konsentris; fill moss/olive; border tipis; teks fase di tengah atau bawah. |
| **Variants** | Gentle, Relaxed; Box (disabled); reduced motion. |
| **Sizes** | clamp(220px, 60vw, 420px). |
| **States** | Idle, inhale, hold, exhale, hold-after, paused, completed. |
| **Behavior** | Scale mengikuti fase; pause freeze; stop reset; tidak ada partikel. |
| **Accessibility** | Teks fase + countdown; perubahan fase diumumkan; reduced motion statis. |
| **Motion** | 4s/6s sine; hold tetap; reduced opacity/ring. |
| **Rules** | Jangan memakai gradient neon, gambar 3D, atau musik. |

### 9.14 Journal Editor

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Top bar; title; date; body canvas; save status; selection toolbar; focus mode. |
| **Variants** | Free, morning reflection, evening reflection, brain dump (tanpa title wajib). |
| **Sizes** | Max 680px; body 19/32; min height 60dvh. |
| **States** | Idle, dirty, saving, saved, error, offline, readonly. |
| **Behavior** | Plain text; autosave; unsaved warning; selection → task; delete. |
| **Accessibility** | Label; autosave live region; selection action keyboard; focus mode exit. |
| **Motion** | Fade 200ms; save status 140ms; focus mode 220ms. |
| **Rules** | Tidak ada rich text toolbar pada v1; tidak ada AI; jangan menampilkan “encrypted”. |

### 9.15 Calendar

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Month header; weekday labels; 6×7 grid; day cell; dots; selected day panel. |
| **Variants** | Desktop grid + panel; mobile agenda + collapsible grid. |
| **Sizes** | Cell min 40px; desktop 72px height. |
| **States** | Default, today, selected, outside month, has-task, has-deadline, disabled (jika perlu). |
| **Behavior** | Arrow key navigation; Enter pilih; prev/next; today; add task. |
| **Accessibility** | Grid/table semantics; `aria-selected`; bulan diumumkan; event count; warna + ikon. |
| **Motion** | Month crossfade 160ms; panel slide 200ms. |
| **Rules** | Tidak ada horizontal scroll; mobile agenda-first. |

### 9.16 Modal

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Scrim; dialog surface; title; description opsional; body; footer actions; close button. |
| **Variants** | Confirmation, destructive, form, completion, unsaved changes. |
| **Sizes** | `sm` 400px; `md` 520px; `lg` 720px; mobile full-width sheet-like dialog dengan margin 16px. |
| **States** | Opening, open, closing, loading action. |
| **Behavior** | Fokus terperangkap; `Esc` menutup kecuali proses destruktif berjalan; klik scrim menutup hanya untuk modal non-destruktif; fokus kembali ke pemicu. |
| **Accessibility** | `role="dialog"` + `aria-modal="true"`; `aria-labelledby`; `aria-describedby`; heading fokus. |
| **Motion** | Scrim 160ms; dialog scale 0,98→1 + fade 220ms; reduced motion fade saja. |
| **Rules** | Jangan menumpuk lebih dari satu modal; jangan memakai modal untuk form panjang (gunakan halaman); satu primary action. |

### 9.17 Drawer

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Scrim; panel dari kanan/kiri; header; body scroll; footer opsional. |
| **Variants** | Task inspector (kanan, 480px), category manager (kanan), mobile navigation (kiri, 280px), filter (kanan). |
| **Sizes** | 280 / 400 / 480px; mobile full-width. |
| **States** | Closed, opening, open, closing. |
| **Behavior** | Fokus terperangkap; `Esc` menutup; klik scrim menutup kecuali ada perubahan belum tersimpan (dialog konfirmasi); scroll independen. |
| **Accessibility** | `role="dialog"`; label; fokus awal ke heading; kembalikan fokus. |
| **Motion** | Slide 220ms `ease-enter`; scrim 160ms; reduced motion tanpa slide. |
| **Rules** | Jangan memakai drawer untuk konten utama yang butuh deep link; gunakan halaman. |

### 9.18 Bottom Sheet

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Scrim; sheet surface sudut atas 20px; drag handle; title; body; actions; safe-area padding. |
| **Variants** | Action menu, filter, date picker, priority picker, task picker, selection action, account menu. |
| **Sizes** | Auto height sampai 90dvh; snap points opsional (40%/90%). |
| **States** | Closed, opening, open, dragging, closing. |
| **Behavior** | Swipe down menutup; `Esc`; fokus terperangkap; body page tidak scroll; keyboard mendorong sheet. |
| **Accessibility** | `role="dialog"`; label; drag handle bukan satu-satunya cara menutup; tombol tutup terlihat. |
| **Motion** | Slide up 240ms; scrim 160ms; reduced motion fade. |
| **Rules** | Hanya mobile/tablet; di desktop gunakan dropdown/popover/dialog yang sesuai. |

### 9.19 Dropdown

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Trigger; menu surface; items; separators; icons opsional; check untuk selected. |
| **Variants** | Action menu (more), sort menu, write menu, user menu, date range. |
| **Sizes** | Min 200px; max 320px; item 40px (admin 36px). |
| **States** | Closed, open, focus, disabled item, destructive item. |
| **Behavior** | Enter/Space buka; arrow navigasi; typeahead; `Esc` tutup; klik luar tutup; item destruktif di akhir dan berwarna error. |
| **Accessibility** | `role="menu"`/`menuitem`; `aria-expanded`; fokus ke item pertama; kembalikan fokus. |
| **Motion** | Fade + translateY 4px 140ms; reduced instant. |
| **Rules** | Jangan menyembunyikan aksi utama hanya di dropdown; jangan memakai dropdown untuk konten panjang. |

### 9.20 Tooltip

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Trigger; bubble; teks singkat; arrow opsional. |
| **Variants** | Label ikon, penjelasan metrik, alasan disabled. |
| **Sizes** | Max 240px; 12–14px teks. |
| **States** | Hidden, visible, focus-visible. |
| **Behavior** | Muncul setelah hover 400ms atau fokus keyboard langsung; hilang saat `Esc`/blur; tidak untuk informasi penting yang tidak tersedia di tempat lain. |
| **Accessibility** | `role="tooltip"`; `aria-describedby`; dapat dipicu keyboard; kontras AA. |
| **Motion** | Fade 120ms; reduced instant. |
| **Rules** | Jangan memakai tooltip untuk teks tombol; jangan menampilkan konten interaktif di tooltip. |

### 9.21 Toast

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Ikon status; pesan; action opsional (Undo/Coba lagi); close. |
| **Variants** | Success, error, info, undo. |
| **Sizes** | Max 420px; mobile full-width minus 16px; posisi bawah tengah desktop, atas bawah nav mobile. |
| **States** | Enter, visible, exiting, paused on hover/focus. |
| **Behavior** | Auto-dismiss 5s untuk success/info; error tidak auto-dismiss jika butuh tindakan; maksimal satu toast terlihat, antre; `aria-live` polite. |
| **Accessibility** | `role="status"` atau `alert` untuk error kritis; action dapat difokus; tidak menutupi kontrol utama. |
| **Motion** | Slide/fade 200ms; reduced fade. |
| **Rules** | Jangan memakai toast untuk error form (gunakan inline); jangan menumpuk banyak toast. |

### 9.22 Skeleton

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Blok dengan tinggi dan radius sesuai konten akhir. |
| **Variants** | Text line, row, card, chart, table, avatar, timer. |
| **Sizes** | Mengikuti layout; jangan mengubah tinggi saat data masuk. |
| **States** | Animating, static (reduced motion). |
| **Behavior** | Pulse opacity 1→0,55→1 1,6s; tidak ada shimmer terang; minimal 3 baris. |
| **Accessibility** | `aria-hidden="true"`; container memiliki `aria-busy="true"` dan label “Memuat…”. |
| **Motion** | Pulse 1,6s; reduced statis. |
| **Rules** | Jangan menampilkan spinner penuh untuk halaman; jangan memakai skeleton untuk aksi singkat. |

### 9.23 Empty State

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Ilustrasi garis opsional 120–160px; judul singkat; satu kalimat; satu aksi utama; aksi sekunder opsional. |
| **Variants** | No data, no results, no selection, feature locked. |
| **Sizes** | Max 420px; center atau left-aligned sesuai konteks. |
| **States** | Static. |
| **Behavior** | Aksi langsung relevan; reset filter untuk no results; tidak ada guilt. |
| **Accessibility** | Heading; ilustrasi dekoratif `alt=""`; aksi fokus. |
| **Motion** | Fade 180ms; reduced instant. |
| **Rules** | Jangan memakai emoji; jangan menampilkan ilustrasi besar di admin; jangan mengarang data contoh yang terlihat nyata. |

### 9.24 Error State

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Ikon; judul faktual; penjelasan singkat; aksi retry; jalur alternatif. |
| **Variants** | Page error, section error, inline field error, offline, 403, 404. |
| **Sizes** | Inline mengikuti field; section mengikuti blok; page max 480px. |
| **States** | Error, retrying, resolved. |
| **Behavior** | Retry tidak menghapus input; error tidak membocorkan detail sensitif; 404 untuk data bukan milik pengguna. |
| **Accessibility** | `role="alert"` untuk error baru; fokus ke error summary; teks jelas. |
| **Motion** | Fade 140ms; reduced instant. |
| **Rules** | Jangan menampilkan stack trace, SQL, token, atau ID internal; jangan menyalahkan pengguna. |

### 9.25 Sidebar

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Logo; primary nav; secondary nav; footer (settings/feedback/support); user menu; collapse toggle. |
| **Variants** | User expanded 264px, user collapsed 76px, admin 248px, mobile drawer 280px. |
| **Sizes** | Item 40px; icon 20px; padding 12px 16px; active indicator 3px. |
| **States** | Default, hover, active, focus, collapsed, mobile open. |
| **Behavior** | Navigasi client; collapse disimpan lokal; tooltip saat collapsed; scroll independen; admin sidebar selalu gelap. |
| **Accessibility** | `<nav>` berlabel; `aria-current="page"`; toggle berlabel; fokus terlihat. |
| **Motion** | Collapse 200ms; mobile drawer 220ms; reduced instant. |
| **Rules** | Jangan menaruh statistik, iklan, atau CTA besar di sidebar; jangan menambah item primary. |

### 9.26 Bottom Navigation

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | 5 item; ikon 24px; label 11px; active dot 4px; safe-area padding. |
| **Variants** | User only; admin tidak memakai bottom nav. |
| **Sizes** | 64px + safe area; item min 44×44px. |
| **States** | Default, active, focus, pressed. |
| **Behavior** | Navigasi langsung; tidak ada badge; label selalu terlihat; tidak ada more menu di item kelima. |
| **Accessibility** | `<nav>` berlabel; `aria-current`; label teks; target 44px. |
| **Motion** | Active indicator 160ms; reduced instant. |
| **Rules** | Jangan menyembunyikan label; jangan menambah item; jangan memakai FAB. |

### 9.27 Data Table

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Caption; header; sortable column; rows; cell; pagination; empty state; filter bar. |
| **Variants** | Admin feedback, error, event, route. |
| **Sizes** | Row 44px; header 40px; padding 12–16px; min column width sesuai isi. |
| **States** | Default, hover, selected, sorted asc/desc, loading, empty, error. |
| **Behavior** | Sort; filter; pagination; row click membuka detail; tidak ada inline edit kecuali status select; mobile menjadi stacked list. |
| **Accessibility** | `<table>` dengan `<caption>`; `scope="col"`; `aria-sort`; tombol sort berlabel; tabel alternatif chart. |
| **Motion** | Row hover 120ms; sort indicator 140ms; reduced instant. |
| **Rules** | Jangan memakai warna saja untuk status; jangan memaksa horizontal scroll di mobile; angka rata kanan dengan tabular nums. |

### 9.28 Chart

| Aspek | Spesifikasi |
|---|---|
| **Anatomy** | Judul; periode; unit; plot; axis; legend; tooltip; ringkasan teks; toggle tabel. |
| **Variants** | Line (traffic), bar (completion/feature), horizontal bar (category). |
| **Sizes** | Tinggi 200–280px; full width container; max 6 series. |
| **States** | Loading, empty, error, partial data, hover/focus. |
| **Behavior** | Tooltip keyboard-accessible; tidak ada animasi loop; data table toggle; tidak ada drill-down individual. |
| **Accessibility** | `role="img"` + `aria-label` ringkasan; tabel alternatif; legend teks; pola/pattern jika perlu. |
| **Motion** | Draw 300–400ms sekali; reduced instant. |
| **Rules** | Tidak ada 3D, gradient, shadow; jangan memakai warna saja; jangan menampilkan data pribadi. |

### 9.29 Komponen Tambahan yang Diwajibkan

| Komponen | Ringkasan |
|---|---|
| Greeting Block | Fraunces greeting + tanggal lokal + contextual message; satu baris di mobile. |
| Quick Add | Input title + submit; inline; tidak memakai modal; Enter simpan. |
| Task Toolbar | Search, filter chips, sort, view actions; sticky di desktop; sheet di mobile. |
| Priority Selector | Radio group P1–P4 + “Belum”; label arti; bisa override rekomendasi. |
| Category Picker | Combobox + create inline; warna dari palette aman; hapus tidak menghapus task. |
| Date Field | Date picker tanpa timezone ambiguity; due time opsional; tampilkan zona lokal. |
| Duration Input | Stepper + input; 1–180 menit; validasi. |
| Session Dots | 4 dot Pomodoro; status aktif/selesai; label “Sesi 2 dari 4”. |
| Save Status | Teks status autosave; live region; tidak optimistis. |
| Avatar | 6 preset SVG + fallback inisial; 32/40/64px. |
| Theme Toggle | Radio System/Light/Dark; bukan switch; terapkan instan. |
| Rating Group | 5 radio dengan label verbal; target 44px. |
| Status Badge | Teks + warna; bukan warna saja; compact. |
| Definition Tooltip | Penjelasan metrik admin; dapat difokus keyboard. |
| Step Progress | “Langkah 1 dari 3” + bar tipis; refleksi. |
| Safety Note | Blok teks tenang; ikon info; tidak menakut-nakuti. |
| Offline Banner | Tipis; status koneksi; aksi terbatas. |
| Unsaved Dialog | Simpan / Tinggalkan / Batal; fokus pada pilihan aman. |

---

## 10. Motion & Interaction

### 10.1 Prinsip

- Gerakan menjelaskan perubahan, bukan menghibur.
- Durasi pendek; input tidak pernah ditunda oleh animasi.
- Animasi harus interruptible dan tidak mengunci scroll.
- Tidak ada animasi loop dekoratif kecuali orb napas dan progress timer.
- `prefers-reduced-motion` dan setting “Kurangi gerakan” menghasilkan versi tanpa translate/scale; fade ≤80ms atau instan.

### 10.2 Pola Gerak

| Pola | Durasi | Easing | Catatan |
|---|---|---|---|
| Hover warna | 140ms | standard | Background/border. |
| Press | 80ms | standard | Scale 0,98 hanya pointer. |
| Row enter | 180ms | enter | Fade + translateY 4px. |
| Row remove | 180ms | exit | Fade + collapse. |
| Modal/dialog | 220ms | enter | Fade + scale 0,98. |
| Drawer/sheet | 220–240ms | enter | Slide. |
| Dropdown | 140ms | standard | Fade + 4px. |
| Toast | 200ms | enter | Slide + fade. |
| Page section reveal | 200ms | standard | Sekali saat viewport. |
| Progress width | 320ms | standard | Tidak bounce. |
| Timer ring | linear | linear | Mengikuti waktu nyata. |
| Focus completion | 240ms | enter | Overlay. |
| Break transition | 320ms | deliberate | Crossfade. |
| Breathing orb | 4000/6000ms | breath | Mengikuti fase; pause freeze. |
| Chart draw | 300–400ms | standard | Sekali. |

### 10.3 Larangan

- Parallax, autoplay carousel, confetti, shake, bounce berlebihan.
- Animasi yang berjalan terus di background.
- Flip/3D card.
- Animasi yang membuat teks sulit dibaca.
- Animasi lebih dari 500ms kecuali orb dan transisi deliberate.
- Stagger berlebihan pada list panjang.

### 10.4 Reduced Motion

| Elemen | Default | Reduced motion |
|---|---|---|
| Orb | Scale 0,72–1,0 | Statis; ring opacity berubah halus; countdown tetap. |
| Timer ring | Progress linear | Progress tetap (bukan gerak dekoratif). |
| Modal/drawer | Slide/scale | Fade ≤80ms. |
| Row | Translate + fade | Fade atau instan. |
| Page hero | Rise 8px | Fade atau instan. |
| Chart | Draw | Langsung tampil. |

### 10.5 Haptic & Audio

- Tidak ada haptic pada web v1.0.0.
- Audio hanya timer completion; tidak ada UI sound, hover sound, atau background music.
- Audio tidak autoplay; hanya setelah interaksi pengguna.
- Volume default 70%; dapat dimatikan.

---

## 11. Content, Microcopy & Tone

### 11.1 Voice

- Tenang, langsung, hangat, tidak menghakimi.
- Memakai “kamu”; tidak memakai “Anda” kecuali konteks legal.
- Sentence case untuk judul dan tombol; title case hanya untuk nama fitur.
- Tidak ada tanda seru berlebihan, emoji, atau huruf kapital semua.
- Tidak ada klaim medis, psikologis, atau produktivitas yang tidak terbukti.
- Tidak ada toxic positivity: “Kamu pasti bisa!” diganti dengan “Ambil satu langkah kecil.”

### 11.2 Label Navigasi

| Inggris (produk) | Indonesia (pendukung) |
|---|---|
| Today | Hari ini |
| Tasks | Tugas |
| Focus | Fokus |
| Journal | Jurnal |
| Breathe | Napas |
| Calendar | Kalender |
| Weekly Review | Tinjauan mingguan |
| Settings | Pengaturan |
| Feedback | Masukan |
| Support | Bantuan |

Navigasi utama tetap memakai label Inggris pendek yang sudah ditetapkan; body copy menjelaskan dalam bahasa Indonesia. Jangan mencampur dalam satu label (mis. “Tasks saya”).

### 11.3 Tombol

| Konteks | Copy |
|---|---|
| Primary | “Mulai”, “Simpan”, “Masuk”, “Buat akun”, “Tambah task”. |
| Sekunder | “Batal”, “Kembali”, “Lewati”, “Nanti saja”. |
| Destruktif | “Hapus task”, “Hapus akun”, “Keluar tanpa menyimpan”. |
| Loading | “Menyimpan…”, “Masuk…”, “Mengirim…”. |
| Retry | “Coba lagi”. |

### 11.4 Error & Batasan

- “Tidak dapat memuat tugas hari ini.” bukan “Terjadi kesalahan yang tidak diketahui.”
- “Tidak dapat menyimpan. Tulisanmu masih ada di sini.” bukan “Gagal!”
- “Halaman ini tidak tersedia untuk akunmu.” bukan “Akses ditolak!!”
- “Belum ada” bukan “Kosong melompong”.
- “Terlambat” bukan “Kamu telat lagi”.

### 11.5 Safety & Legal Copy

- Breathing: “Berhenti jika merasa pusing, sesak, atau tidak nyaman. Jangan lakukan latihan ini saat mengemudi.”
- Mental health: “Daynest bukan pengganti bantuan profesional. Jika kamu dalam bahaya, hubungi layanan darurat setempat.”
- Privacy: “Jurnal dan Brain Dump hanya dapat dibaca oleh akunmu. Administrator infrastruktur database secara teknis memiliki akses tingkat sistem, tetapi tidak menggunakan akses tersebut untuk membaca data pribadi.”
- Jangan menulis “100% aman”, “end-to-end encrypted”, “menyembuhkan”, “terapi”, “diagnosis”.

---

## 12. Assets & Licensing

### 12.1 Prinsip Aset

- Semua aset visual dibuat original (SVG/CSS) pada Phase 1; tidak mengunduh aset pihak ketiga tanpa persetujuan.
- Tidak ada placeholder dari URL eksternal.
- Aset harus ringan, tajam di Retina, dan memiliki fallback.
- Audio asli belum tersedia; tidak boleh membuat file palsu yang terdengar seperti produk final.

### 12.2 Register Aset Visual

| Aset | Format | Ukuran | Status | Catatan |
|---|---|---|---|---|
| Logo symbol | SVG | 24–64px | Planned | Original, 2 warna. |
| Logo lockup horizontal | SVG | 120–240px | Planned | Symbol + wordmark. |
| Logo lockup vertikal | SVG | 120–200px | Planned | Landing/footer. |
| Wordmark | SVG | 96px+ | Planned | Fraunces 600 outlined atau text. |
| Favicon | SVG | 32px | Planned | Symbol. |
| Favicon PNG | PNG | 32×32 | Planned | Fallback. |
| Apple touch icon | PNG | 180×180 | Planned | Opaque. |
| PWA 192 | PNG | 192×192 | Planned | Manifest. |
| PWA 512 | PNG | 512×512 | Planned | Manifest. |
| PWA maskable 512 | PNG | 512×512 | Planned | Safe zone. |
| PWA monochrome 512 | PNG | 512×512 | Optional | Themed icon. |
| Hero illustration | SVG | ≤520px | Planned | Nest/sun, line art. |
| Auth illustration | SVG | ≤480px | Planned | Botanical. |
| Empty state (tasks) | SVG | 120–160px | Planned | Simple line. |
| Empty state (journal) | SVG | 120–160px | Planned | Paper/leaf. |
| Empty state (focus) | SVG | 120–160px | Planned | Ring/leaf. |
| Empty state (feedback) | SVG | 120–160px | Planned | Note. |
| Offline illustration | SVG | 120–160px | Planned | Cloud/leaf. |
| 403 illustration | SVG | 120–160px | Planned | Locked nest. |
| 404 illustration | SVG | 120–160px | Planned | Empty nest. |
| Breathing orb | CSS/SVG | Responsif | Planned | Tidak perlu file berat. |
| Preset avatar 1–6 | SVG | 32–64px | Planned | Original geometric/botanical. |
| Texture paper | CSS/SVG noise | 4% opacity | Planned | Inline, ringan. |

### 12.3 Register Aset Audio

| File | Path | Durasi | Status | Fallback |
|---|---|---|---|---|
| `.gitkeep` | `public/audio/timer/.gitkeep` | — | Phase 1 | Folder placeholder. |
| `focus-complete.mp3` | `public/audio/timer/focus-complete.mp3` | 1–2s | Pending asset | Visual completion + toast. |
| `break-complete.mp3` | `public/audio/timer/break-complete.mp3` | 1–2s | Pending asset | Visual completion + toast. |
| `timer-complete.mp3` | `public/audio/timer/timer-complete.mp3` | 1–2s | Pending asset | Visual completion + toast. |

**Aturan audio:**

- Jangan membuat atau mengunduh file audio palsu pada Phase 0.
- Jangan meng-host audio eksternal.
- Format MP3; ukuran kecil; tanpa musik latar.
- Volume dinormalisasi agar tidak mengejutkan; durasi pendek.
- Jimat: file tidak ada → fitur tetap berfungsi tanpa suara.
- Tidak ada nature sounds, ambient loop, atau voice guidance.

### 12.4 Lisensi

| Aset | Lisensi | Catatan |
|---|---|---|
| Fraunces | SIL Open Font License 1.1 | Self-host via `next/font/local` atau Google Fonts; catat sumber. |
| DM Sans | SIL Open Font License 1.1 | Self-host. |
| Lucide | ISC | Ikon SVG; atribusi di NOTICE. |
| Ilustrasi original | Milik proyek | Dibuat untuk Daynest. |
| Audio | Pending owner | Harus memiliki lisensi yang jelas. |

---

## 13. Two-Role Architecture & Security UX

### 13.1 Role Model

| Role | Akses | Landing setelah login | Shell |
|---|---|---|---|
| `user` | Public + data miliknya sendiri | `/today` | User shell |
| `admin` | Semua akses `user` + admin routes | `/admin` | Admin shell (default) + user shell via “Buka ruang kerja” |
| Anonymous | Public + Focus/Breathe guest | `/` atau `/focus` | Public/immersive |

Tidak ada role lain. Role tidak dapat dipilih saat registrasi. Role tidak ditampilkan di URL.

### 13.2 Matriks Akses Halaman

| Halaman | Anonymous | User | Admin |
|---|---|---|---|
| Landing, Login, Register, Forgot/Reset, Support, Privacy, Terms, Offline | Ya | Ya | Ya |
| Focus (guest mode) | Ya | Ya | Ya |
| Breathe | Ya | Ya | Ya |
| Today, Tasks, Task Detail, Matrix, Calendar, Focus History, Journal, Brain Dump, Reflection, Weekly Review, Settings, Feedback | Tidak | Ya (milik sendiri) | Ya (milik sendiri) |
| Admin Overview/Traffic/Users/Features/Feedback/System | Tidak | Tidak | Ya |

**Aturan data:**

- RLS wajib: user hanya dapat membaca/menulis baris dengan `user_id = auth.uid()` untuk tasks, subtasks, journals, brain dumps, daily plans, focus sessions, feedback.
- Admin tidak memiliki kebijakan RLS yang membuka data pribadi pengguna lain.
- Admin feedback hanya membaca tabel feedback, bukan task/jurnal.
- Aggregate analytics memakai event agregat, bukan join ke konten.
- Service role tidak boleh dipakai di client.
- 404 digunakan untuk data milik pengguna lain agar keberadaannya tidak bocor.

### 13.3 Perpindahan Shell

- Login sukses: server menentukan redirect berdasarkan role; jangan mempercayai parameter client.
- Admin di `/admin` melihat “Buka ruang kerja” → `/today`; user shell menampilkan tautan “Admin” hanya jika role admin.
- Admin yang membuka `/today` tetap memiliki akses admin, tetapi UI personal tidak menampilkan data pengguna lain.
- Logout dari shell mana pun menghapus sesi dan kembali ke landing.
- Akses `/admin/*` oleh user → 403 atau redirect `/today`; jangan menampilkan navigasi admin.
- Akses route user tanpa login → redirect `/login?next=...`; setelah login, kembali ke route yang aman.
- Jangan menyimpan `next` yang mengarah ke admin untuk user.

### 13.4 Admin Privacy UX

- Admin analytics hanya agregat; tidak ada user directory, email, atau drill-down.
- Feedback default tanpa identitas; hanya isi yang dikirim.
- System errors disanitasi; tidak ada stack trace mentah, token, cookie, atau konten pengguna.
- Audit log untuk perubahan status feedback/error; admin tidak dapat menghapus audit.
- Admin tidak dapat mengakses Journal, Brain Dump, task pribadi, atau focus history pengguna lain melalui UI.
- Peringatan di UI admin: “Halaman ini hanya menampilkan data agregat.”

### 13.5 Skenario Keamanan UX

| Skenario | Perilaku |
|---|---|
| User mencoba `/admin` | Redirect/403 tanpa bocoran; tidak ada tautan admin. |
| Admin membuka task milik user lain via URL | 404; tidak ada data. |
| Sesi kedaluwarsa saat submit | Form mempertahankan input; arahkan login; setelah login, jangan duplikasi submit otomatis. |
| Role berubah saat sesi aktif | Server memvalidasi ulang; UI menyesuaikan pada navigasi berikutnya. |
| Deep link ke journal pribadi | Hanya pemilik; lainnya 404. |
| Export data | Hanya data milik sendiri; file tidak di-cache publik. |
| Hapus akun | Konfirmasi kuat; semua data pengguna dihapus/dianonimkan sesuai PRD; logout. |

---

## 14. Responsive Behavior Matrix

### 14.1 Prinsip

- Mobile-first; enhancement bertahap.
- Tidak ada horizontal scroll pada halaman user.
- Tabel admin berubah menjadi stacked list di bawah `md`.
- Target sentuh 44px; layout tetap berfungsi pada 320px dan zoom 200%.
- Bottom nav hanya mobile/tablet; sidebar hanya `md+`; drawer untuk mobile.
- Focus/Breathe tetap immersive pada semua ukuran.

### 14.2 Matriks Halaman

| Halaman | xs/sm (0–767) | md (768–1023) | lg+ (1024+) |
|---|---|---|---|
| Landing | 1 kolom, menu sheet, hero stack | 1–2 kolom, ilustrasi di bawah | Hero 7/5, feature rows bergantian |
| Auth | 1 kolom, ilustrasi hidden | Split ringan | Split 55/45 |
| Today | 1 kolom, Top Three setelah greeting, rail di bawah | 1 kolom + Top Three di atas list | Main + rail 320 |
| Tasks | List penuh, filter sheet, detail full page | List + detail page | List + inspector 480 |
| Matrix | 1 quadrant per view + selector | 2×2 ringkas | 2×2 penuh + tray |
| Calendar | Agenda-first, grid collapsible | Grid + agenda bawah | Grid + panel hari |
| Focus | Center, kontrol bawah, task sheet | Center, kontrol bawah | Center, kontrol di bawah timer |
| Focus History | Summary 2×2, list | list | list + filter bar |
| Journal | 1 kolom, filter sheet | 1 kolom | list + editor page |
| Journal Editor | Full page, toolbar bawah | Full page | Full page max 680 |
| Brain Dump | Full page, action bar | Full page | Full page |
| Reflection | Full page step | Full page | Full page |
| Breathe | Orb 60vw, kontrol bawah | Orb 50vw | Orb max 420 |
| Weekly Review | Summary 2×2, chart stack | 2 kolom ringkas | Summary row + chart |
| Settings | Accordion section | Subnav + form | Subnav + form 720 |
| Feedback | 1 kolom, history bawah | 1 kolom | Form + history |
| Admin Overview | KPI 2×2, chart stack | KPI 4, chart 2 kolom | KPI row, chart + table |
| Admin Traffic | Chart, list | Chart + list | Chart + table |
| Admin Users | KPI 2×2 | KPI 4 | KPI + charts |
| Admin Features | Chart, list | Chart + list | Chart + table |
| Admin Feedback | List → detail page/sheet | List + detail sheet | Master-detail |
| Admin System | List → detail sheet | List + detail | Table + detail |
| Support/Privacy/Terms | Prose 1 kolom, TOC accordion | Prose | Prose + sticky TOC |
| Offline | Center 1 kolom | Center | Center |

### 14.3 Perilaku Komponen Responsif

| Komponen | Mobile | Desktop |
|---|---|---|
| Sidebar | Drawer 280px | Expanded/collapsed |
| Bottom nav | Tampil | Hidden |
| Filter | Bottom sheet | Popover/dropdown |
| Date picker | Bottom sheet/native | Popover |
| Priority picker | Bottom sheet | Dropdown |
| Task detail | Full page | Inspector |
| Modal | Full-width dengan margin | Centered |
| Data table | Stacked list | Table |
| Chart | Full width, legend bawah | Full width, legend samping |
| Toast | Atas bottom nav | Bawah tengah |
| Header | 56px, logo + avatar | 64px, judul + search + action |

### 14.4 Safe Area & Keyboard

- Bottom nav dan bottom sheet memakai `env(safe-area-inset-bottom)`.
- Form panjang memakai `scroll-padding-bottom` agar field tidak tertutup keyboard.
- Editor jurnal: toolbar seleksi muncul di atas keyboard; tidak menutupi kursor.
- Focus/Breathe: kontrol tidak tertutup notch; orientasi landscape didukung.

---

## 15. Quality Assurance & Phase 1 Handoff

### 15.1 Definition of Done Desain

- Setiap halaman memiliki route, akses, tujuan, layout, komponen, aksi, state, accessibility, dan motion.
- Setiap komponen memiliki anatomy, variants, sizes, states, behavior, accessibility, motion, dan rules.
- Tidak ada fitur di luar PRD.
- Tidak ada warna teks yang gagal kontras.
- Tidak ada placeholder aset eksternal.
- Tidak ada role selain user/admin.
- Semua alur memiliki empty/loading/error/success.
- Semua form memiliki label, error, dan fokus.
- Semua halaman responsif pada 320px, 768px, 1024px, 1440px.
- Reduced motion dan keyboard telah dipertimbangkan.

### 15.2 Checklist QA Visual

- [ ] Light dan dark memiliki kontras AA.
- [ ] Focus ring terlihat di semua surface, termasuk Focus canvas.
- [ ] Tidak ada teks olive/clay asli di paper.
- [ ] Prioritas selalu memiliki huruf, bukan hanya warna.
- [ ] Bottom nav tidak memiliki lebih dari 5 item.
- [ ] Tidak ada horizontal scroll user page.
- [ ] Target sentuh ≥44px.
- [ ] Tabel admin menjadi list di mobile.
- [ ] Tidak ada emoji di UI.
- [ ] Tidak ada gradient ungu/biru atau glassmorphism.
- [ ] Font fallback bekerja jika Fraunces/DM Sans gagal.
- [ ] Angka timer/statistik memakai tabular nums.
- [ ] Ilustrasi dekoratif `aria-hidden`.
- [ ] Skeleton tidak menyebabkan layout shift.
- [ ] Toast tidak menutupi aksi utama.
- [ ] Modal/drawer mengembalikan fokus.
- [ ] `Esc` menutup overlay.
- [ ] Timer tetap akurat saat tab background.
- [ ] Breathing tetap berfungsi tanpa animasi/audio.
- [ ] Autosave tidak mengklaim tersimpan sebelum konfirmasi.
- [ ] Guest Focus tidak memaksa login.
- [ ] Admin tidak melihat data pribadi pengguna lain.
- [ ] 404 digunakan untuk data bukan milik pengguna.
- [ ] Audio missing tidak merusak completion.
- [ ] Offline tidak menampilkan data privat dari cache.

### 15.3 Urutan Implementasi Phase 1 (Rekomendasi)

1. Fondasi: token, font, theme, layout, primitive components.
2. Auth + role redirect + RLS skeleton.
3. Task management: list, quick add, detail, priority, category.
4. Today + Top Three.
5. Focus timer + audio fallback + history.
6. Journal + Brain Dump + selection-to-task + reflection.
7. Breathe + safety.
8. Settings + export + delete account.
9. Feedback.
10. Calendar + Weekly Review (jika Should Have diaktifkan).
11. Admin analytics + feedback + system.
12. Public pages + PWA + offline + accessibility audit.

Urutan ini rekomendasi, bukan pengganti roadmap PRD. Jangan memulai Phase 1 tanpa persetujuan pemilik.

### 15.4 Handoff ke Engineering

- Token CSS disalin dari §4.15; jangan membuat nilai baru tanpa alasan.
- Komponen memakai semantic token dan pola state dari §9.
- Semua route mengikuti §6.9.
- Semua halaman mengikuti §7.
- Focus/Journal/Breathe mengikuti §8.
- Role dan RLS mengikuti §13.
- Aset mengikuti §12; audio belum tersedia sampai owner menyediakan.
- QA mengikuti §15.2.

### 15.5 Hal yang Belum Boleh Dilakukan pada Phase 0

- Tidak ada `create-next-app`, dependency, migration, Supabase project, akun, atau source code.
- Tidak ada folder `public/` atau file audio.
- Tidak ada commit/push.
- Tidak ada deployment.
- Tidak ada perubahan `docs/PRD.md`.
- Tidak ada dokumen tambahan selain `docs/DESIGN.md`.

---

## 16. Open Decisions & Blockers

| ID | Keputusan | Pemilik | Dampak jika belum diputuskan | Rekomendasi |
|---|---|---|---|---|
| O-01 | Rename `docs/prd.md` → `docs/PRD.md` | Owner | Risiko case-sensitivity di Git/CI | Rename pada Phase 1 dengan commit terpisah. |
| O-02 | Konfirmasi Daily Reflection sebagai state Journal (bukan route baru) | Owner | Navigasi dan deep link | Setujui pendekatan `/journal/new?type=`. |
| O-03 | Avatar preset vs upload | Owner | Storage dan moderasi | Gunakan 6 preset original; tidak ada upload. |
| O-04 | Kanal kontak Support | Owner | Support tidak boleh mengarang email/chat | Tetapkan kanal resmi; sementara hanya Feedback. |
| O-05 | Apakah Calendar dan Weekly Review aktif pada rilis pertama | Owner | Navigasi dan scope Phase 1 | Sembunyikan sampai siap; aktifkan via feature flag. |
| O-06 | Definisi metrik Weekly Review | Owner | Angka bisa berbeda tafsir | Gunakan definisi §7.25. |
| O-07 | Nada dan isi legal Privacy/Terms | Owner + legal | Klaim privasi harus akurat | Tinjau hukum sebelum rilis. |
| O-08 | Apakah audio disediakan owner atau dibuat tim | Owner | Completion sound | Sediakan file berlisensi; fallback visual sudah aman. |
| O-09 | Box Breathing safety review | Owner + reviewer | Teknik harus tetap disabled | Jangan aktifkan tanpa peninjauan. |
| O-10 | Apakah admin boleh mengubah status feedback tanpa audit | Owner | Akuntabilitas | Wajibkan audit event. |
| O-11 | Apakah user dapat menghapus akun sendiri | PRD | Alur Settings | Implementasi sesuai PRD; konfirmasi kuat. |
| O-12 | Dukungan timezone di luar browser | Owner | Batas hari | Simpan timezone di preferensi; fallback browser. |

**Blocker rilis yang diketahui:** O-04 (kanal support), O-07 (legal), O-09 (safety review), O-08 (audio). Tidak ada blocker teknis untuk memulai Phase 1 setelah persetujuan desain.

---

## 17. Ringkasan Keputusan Desain

| Area | Keputusan |
|---|---|
| Arah desain | Mindful Productivity — Organic Editorial. |
| Warna | Forest, Olive, Warm Paper, Soft Moss, Terracotta, Morning Sun, Charcoal + turunan aksesibel. |
| Tipografi | Fraunces untuk editorial; DM Sans untuk UI; tabular nums untuk angka. |
| Shell | Sidebar + header desktop; bottom nav mobile; immersive Focus/Breathe; admin shell gelap. |
| Role | Hanya `user` dan `admin`; admin default `/admin`, dapat membuka `/today`. |
| Privasi | RLS owner-only; admin aggregate-only; 404 untuk data orang lain. |
| Motion | Pendek, interruptible, reduced-motion lengkap. |
| Bahasa | Label produk Inggris pendek; body/microcopy Indonesia. |
| Aset | Original SVG/CSS; audio pending; tidak ada unduhan eksternal. |
| Scope | Tidak ada fitur baru; Calendar/Weekly Review/Recurring ditandai sesuai status PRD. |

---

## 18. Penutup

Dokumen ini melengkapi `docs/PRD.md` sebagai sumber kebenaran desain. Semua keputusan yang membutuhkan persetujuan telah ditandai **Pending owner**. Tidak ada source code, dependency, migration, aset biner, atau commit yang dibuat pada Phase 0.

**Status akhir Phase 0:** desain siap ditinjau. Phase 1 menunggu persetujuan pemilik produk.

<!-- END OF DOCUMENT -->

