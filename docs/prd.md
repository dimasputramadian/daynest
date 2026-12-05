# PRODUCT REQUIREMENTS DOCUMENT (PRD)

# Daynest — Mindful Productivity Web App

| Document Information | Detail |
|---|---|
| Product Name | Daynest |
| Product Version | 1.0.0 |
| PRD Revision | 2.0 |
| Document Date | 5 Desember 2026 |
| Status | Product Planning |
| Platform | Responsive Web App & PWA |
| Category | Personal Productivity |
| Language | Bahasa Indonesia |
| Business Model | Free |
| Development Method | Agile Incremental Development |
| Development Strategy | User-First Development |
| Tagline | Plan your day. Find your peace. |

---

# 1. Executive Summary

Daynest merupakan aplikasi personal productivity berbasis web yang membantu pengguna mengelola tugas, menentukan prioritas, menjaga fokus, dan melakukan refleksi pribadi.

Daynest menggabungkan kesederhanaan to-do list dengan pendekatan mindful productivity, yaitu produktivitas yang tetap memberikan ruang bagi pengguna untuk beristirahat.

Aplikasi memiliki lima fitur utama:

1. Today — Daily Planning.
2. Tasks — Task and Priority Management.
3. Focus — Focus Timer.
4. Journal — Personal Journaling.
5. Breathe — Breathing Exercise.

Daynest dirancang untuk digunakan sehari-hari tanpa sistem yang terlalu kompleks, tanpa tekanan untuk mencapai target tertentu, dan tanpa ketergantungan terhadap Artificial Intelligence atau layanan API berbayar.

Sistem memiliki dua role, yaitu user dan admin. Fondasi authentication, authorization, database, dan keamanan kedua role dibangun sejak awal, sedangkan pengembangan fitur user menjadi prioritas sebelum implementasi admin dashboard.

Daynest bukan aplikasi diagnosis kesehatan mental maupun pengganti layanan kesehatan profesional.

# 2. Product Background

## 2.1 Background

Mahasiswa, pekerja, freelancer, dan pengguna umum memiliki berbagai aktivitas yang perlu diselesaikan setiap hari.

Banyaknya tugas dapat membuat pengguna kesulitan menentukan prioritas, mengatur waktu, dan mempertahankan fokus.

Penggunaan aplikasi produktivitas yang terlalu kompleks juga dapat menambah beban dalam mengelola aktivitas.

Daynest dirancang sebagai aplikasi sederhana yang mengintegrasikan pencatatan tugas, penentuan prioritas, focus timer, journaling, dan latihan pernapasan.

## 2.2 Problem Statement

Hipotesis permasalahan:

1. Pengguna kesulitan mengingat tugas yang harus diselesaikan.
2. Pengguna kesulitan menentukan tugas yang perlu diprioritaskan.
3. Pengguna mudah terdistraksi ketika mengerjakan tugas.
4. Pengguna membutuhkan ruang untuk mencatat ide dan pikiran.
5. Pengguna membutuhkan waktu istirahat di antara aktivitas produktif.
6. Penggunaan beberapa aplikasi terpisah membuat alur produktivitas kurang praktis.
7. Aplikasi produktivitas yang terlalu kompleks dapat mengurangi kenyamanan penggunaan.

Hipotesis tersebut perlu divalidasi melalui usability testing dan feedback pengguna.

## 2.3 Proposed Solution

Daynest menyediakan:

- Simple task management.
- Priority-based planning.
- Eisenhower Matrix.
- Daily planner.
- Focus timer.
- Personal journaling.
- Brain dump.
- Simple breathing exercise.
- Weekly productivity review.

Seluruh fitur terintegrasi dalam satu aplikasi yang ringan dan mudah digunakan.

# 3. Product Vision and Mission

## 3.1 Vision

Menjadi ruang produktivitas personal yang membantu pengguna menjalani hari secara terarah, terorganisir, dan nyaman.

## 3.2 Mission

1. Mempermudah pengguna mengelola tugas sehari-hari.
2. Membantu pengguna menentukan skala prioritas.
3. Menyediakan pengalaman fokus yang minim distraksi.
4. Menyediakan ruang refleksi pribadi.
5. Memberikan akses terhadap latihan pernapasan sederhana.
6. Menjaga privasi data pengguna.
7. Menghadirkan pengalaman produktivitas tanpa tekanan berlebihan.

## 3.3 Value Proposition

Plan, prioritize, focus, reflect, and breathe.

## 3.4 Product Principles

- Simplicity First.
- User Autonomy.
- Privacy First.
- Mindful Productivity.
- Minimal Friction.
- No Pressure.
- Accessibility.
- Mobile First.
- User-First Development.

# 4. Target Users

## 4.1 Primary Users

- Mahasiswa.
- Fresh graduate.
- Pekerja.
- Freelancer.
- Developer.
- Pengurus organisasi.
- Pengguna personal productivity tools.

Target utama adalah pengguna dewasa berusia 18 tahun ke atas.

## 4.2 User Needs

- Mencatat tugas dengan cepat.
- Mengatur deadline.
- Menentukan prioritas.
- Mengelompokkan tugas.
- Mengatur waktu fokus.
- Menuangkan isi pikiran.
- Melakukan refleksi harian.
- Mengambil waktu istirahat sederhana.

# 5. Product Scope

## 5.1 Core Features

1. Today Dashboard.
2. To-do List.
3. Task Categories.
4. Subtasks.
5. Priority Management.
6. Eisenhower Matrix.
7. Inbox.
8. Upcoming Tasks.
9. Daily Top Three.
10. Calendar.
11. Focus Mode.
12. Pomodoro Timer.
13. Custom Focus Timer.
14. Stopwatch.
15. Focus History.
16. Personal Journal.
17. Brain Dump.
18. Brain Dump to Task.
19. Daily Reflection.
20. Breathing Exercise.
21. Weekly Review.

## 5.2 Supporting Features

- Authentication.
- User and admin roles.
- Profile.
- Settings.
- Feedback.
- Contextual messages.
- Timer notification sounds.
- Light and dark mode.
- Personal data export.
- Account deletion.
- Admin dashboard.
- Traffic analytics.
- Progressive Web App.

## 5.3 Out of Scope

Daynest v1.0.0 tidak mencakup:

- Nature Sounds.
- Audio Mixer.
- Grounding.
- Taman Tenang.
- Voice Guidance.
- Sleep Tracker.
- Habit Tracker.
- Psychology Academy.
- Kuis.
- Mood Tracker.
- AI Chatbot.
- AI Task Generator.
- AI Journal Analysis.
- Mental Health Diagnosis.
- Mental Health Scoring.
- Online Counseling.
- Team Collaboration.
- Shared Workspaces.
- Enterprise Project Management.
- Social Media.
- Community Forum.
- Leaderboard.
- Achievement.
- Payment Gateway.
- Subscription.
- Advertising.

Fitur di luar scope tidak boleh ditambahkan tanpa persetujuan pemilik produk.

# 6. User Roles and Access Control

Daynest memiliki tepat dua application roles:

- user
- admin

## 6.1 User

User merupakan pengguna terdaftar yang menggunakan Daynest untuk kebutuhan produktivitas pribadi.

Hak akses:

- Mengelola tugas pribadi.
- Mengelola kategori.
- Mengelola subtasks.
- Menentukan prioritas.
- Menggunakan Eisenhower Matrix.
- Menggunakan Calendar.
- Menggunakan Focus Mode.
- Melihat Focus History.
- Membuat jurnal.
- Menggunakan Brain Dump.
- Menggunakan Breathing Exercise.
- Melihat Weekly Review.
- Mengelola profil.
- Mengatur preferensi.
- Mengirim feedback.
- Mengekspor data pribadi.
- Menghapus akun.

## 6.2 Admin

Admin bertanggung jawab terhadap monitoring operasional aplikasi.

Hak akses:

- Mengakses Admin Dashboard.
- Melihat traffic aplikasi.
- Melihat jumlah pengguna terdaftar.
- Melihat statistik pengguna aktif.
- Melihat statistik penggunaan fitur.
- Melihat feedback pengguna.
- Mengubah status feedback.
- Melihat sanitized application errors.

Admin tidak diperbolehkan:

- Membaca tugas pribadi pengguna lain.
- Membaca deskripsi tugas pengguna lain.
- Membaca jurnal pengguna lain.
- Membaca Brain Dump pengguna lain.
- Membaca refleksi pribadi pengguna lain.
- Membaca Focus History individual pengguna lain.
- Mengakses password pengguna.
- Mengubah data produktivitas pengguna lain.

Admin dapat menggunakan fitur produktivitas untuk dirinya sendiri melalui hak akses kepemilikan data.

## 6.3 Unauthenticated Visitor

Pengunjung tanpa login bukan role tambahan dalam database.

Pengunjung dapat:

- Membuka landing page.
- Membuka informasi aplikasi.
- Menggunakan Focus Timer sementara.
- Menggunakan Breathing Exercise.
- Membuka halaman bantuan.

Authentication diperlukan untuk menyimpan data pribadi.

## 6.4 Role Access Matrix

| Feature | User | Admin |
|---|---|---|
| Personal Dashboard | Own data | Own data |
| Tasks | Own data | Own data |
| Priority Matrix | Own data | Own data |
| Focus Mode | Allowed | Allowed |
| Focus History | Own data | Own data |
| Journal | Own data | Own data |
| Breathing Exercise | Allowed | Allowed |
| Weekly Review | Own data | Own data |
| Settings | Own data | Own data |
| Submit Feedback | Allowed | Allowed |
| Admin Dashboard | Denied | Allowed |
| Traffic Analytics | Denied | Aggregate only |
| User Statistics | Denied | Aggregate only |
| Feature Usage | Denied | Aggregate only |
| Feedback Management | Denied | Allowed |
| Other Users' Tasks | Denied | Denied |
| Other Users' Journals | Denied | Denied |

# 7. Authentication and Two-Role Setup

## 7.1 Development Strategy

Authentication dan role management wajib diselesaikan pada Phase 1.

Jangan menunda implementasi role admin hingga Admin Dashboard dikembangkan.

Phase 1 wajib menghasilkan:

- Supabase Auth.
- Profiles table.
- Role enum.
- Automatic profile creation.
- Default user role.
- Row Level Security.
- Role-based access control.
- Server-side session validation.
- Protected user routes.
- Protected admin routes.
- User dashboard placeholder.
- Admin dashboard placeholder.
- User test account.
- Admin test account.
- Role authorization tests.

Admin Dashboard lengkap baru dikembangkan pada Phase 8.

## 7.2 Authentication Requirements

- Email and password registration.
- Email verification.
- Login.
- Logout.
- Forgot password.
- Reset password.
- Session management.
- Secure authentication callback.
- Protected routes.
- Server-side authorization.

## 7.3 Profiles Table

| Column | Data Type | Constraint |
|---|---|---|
| id | UUID | PK, FK auth.users.id |
| display_name | TEXT | Nullable |
| avatar_url | TEXT | Nullable |
| role | app_role ENUM | NOT NULL, default user |
| created_at | TIMESTAMPTZ | Default now() |
| updated_at | TIMESTAMPTZ | Default now() |

## 7.4 Initial SQL Foundation

Contoh rancangan migration awal:

```sql
CREATE TYPE public.app_role AS ENUM (
    'user',
    'admin'
);

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    display_name TEXT,
    avatar_url TEXT,

    role public.app_role
        NOT NULL DEFAULT 'user',

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT now(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles
ENABLE ROW LEVEL SECURITY;
```

SQL tersebut merupakan fondasi schema, bukan migration lengkap.

Migration final wajib menyertakan trigger, grants, RLS policies, updated_at handling, dan privilege escalation prevention.

## 7.5 Automatic Profile Creation

Ketika pengguna melakukan registrasi:

1. Supabase Auth membuat akun.
2. Database trigger membuat record profiles.
3. Role otomatis diatur menjadi user.
4. Display name dapat diambil dari input yang telah divalidasi.
5. Pengguna melakukan email verification apabila diwajibkan.
6. Pengguna dapat login.

Role tidak boleh diambil dari metadata registrasi yang dapat dimodifikasi pengguna.

## 7.6 Role Assignment

Registrasi publik selalu menghasilkan role user.

Tidak boleh terdapat:

- Role selector pada halaman register.
- Public admin registration.
- Client-side role assignment.
- Public API untuk mengubah role.
- Automatic admin assignment berdasarkan input pengguna.

Pemberian role admin dilakukan melalui proses administratif yang aman.

Contoh melalui Supabase SQL Editor:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE id = (
    SELECT id
    FROM auth.users
    WHERE email = 'email-admin@example.com'
);
```

Email tersebut merupakan placeholder dan harus diganti dengan akun admin yang telah dibuat dan diverifikasi.

## 7.7 Test Accounts

Phase 1 harus menyediakan dua akun pengujian pada development environment.

| Account | Role | Purpose |
|---|---|---|
| User Test Account | user | Pengujian fitur user |
| Admin Test Account | admin | Pengujian authorization dan admin |

Credentials ditentukan oleh pemilik produk atau dibuat melalui proses development yang aman.

Jangan menggunakan password default yang lemah.

Jangan memasukkan password akun pengujian ke public repository.

Jangan membawa akun pengujian development ke production tanpa persetujuan.

## 7.8 Authentication Flow

Registration:

Register → Supabase Auth → Create Profile → Default User Role → Verification → Login.

User login:

Login → Validate Session → Read Server-Side Role → User Dashboard `/today`.

Admin login:

Login → Validate Session → Read Server-Side Role → Admin Dashboard `/admin`.

Apabila profile belum tersedia atau role tidak valid, sistem harus menolak akses administratif dan menampilkan penanganan error yang sesuai.

## 7.9 Route Protection

Public routes:

- /
- /login
- /register
- /forgot-password
- /reset-password
- /focus
- /breathe
- /support
- /privacy
- /terms
- /offline

Authenticated routes:

- /today
- /tasks
- /calendar
- /journal
- /review
- /settings
- /feedback
- /focus/history

Admin routes:

- /admin
- /admin/traffic
- /admin/users
- /admin/features
- /admin/feedback
- /admin/system

Authorization harus diterapkan pada server, Route Handlers, dan database.

Menyembunyikan menu admin pada frontend tidak cukup sebagai mekanisme keamanan.

## 7.10 RLS and Privilege Escalation Prevention

Requirements:

- Enable RLS pada seluruh tabel pribadi.
- Owner-based policies menggunakan authenticated user ID.
- User tidak dapat mengubah role miliknya.
- Profile update hanya mengizinkan kolom yang memang dapat diedit pengguna.
- Role column tidak diberikan izin update kepada pengguna biasa.
- Admin authorization menggunakan sumber role terpercaya.
- Admin tidak otomatis mendapatkan akses terhadap seluruh tabel pribadi.
- Service role key hanya digunakan pada server apabila benar-benar diperlukan.
- Service role key tidak boleh berada pada browser.
- Administrative database functions harus memiliki izin yang terbatas.

## 7.11 Phase 1 Acceptance Criteria

- Registrasi menghasilkan role user.
- Profile dibuat secara otomatis.
- User berhasil login.
- Admin berhasil login.
- User diarahkan ke /today.
- Admin diarahkan ke /admin.
- User biasa gagal mengakses /admin.
- User biasa gagal mengakses admin API.
- User gagal mengubah role menjadi admin melalui API atau database client.
- User gagal mengakses profile pribadi pengguna lain.
- Admin tidak memperoleh akses administratif terhadap data pribadi pengguna lain.
- Kedua akun pengujian dapat digunakan.
- Seluruh authorization tests lulus.

# 8. Functional Requirements

## FR-01 — Landing Page

Priority: Must Have

Requirements:

- Product introduction.
- Daynest branding.
- Tagline.
- Core feature overview.
- Call to action.
- Login.
- Register.
- Public Focus Timer access.
- Public Breathing Exercise access.
- Privacy Policy.
- Terms of Service.
- Responsive layout.

Acceptance criteria:

- Pengguna memahami fungsi utama Daynest.
- CTA berjalan dengan benar.
- Tidak terdapat broken navigation.
- Focus Timer dan Breathing Exercise dapat dibuka tanpa login.

## FR-02 — Authentication

Priority: Must Have

Implementasikan seluruh authentication requirements dan two-role setup pada Section 7.

Authentication harus selesai sebelum pengembangan fitur yang membutuhkan penyimpanan data pribadi.

## FR-03 — Today Dashboard

Priority: Must Have

Today Dashboard merupakan halaman utama pengguna.

Requirements:

- Contextual greeting.
- Current date.
- Today's tasks.
- Daily Top Three.
- Overdue tasks.
- Completed tasks.
- Daily task progress.
- Quick Add Task.
- Quick Start Focus.
- Quick Journal.
- Quick Breathing.
- Upcoming deadlines.

Contoh microcopy:

- Selamat pagi. Apa yang ingin kamu selesaikan hari ini?
- Satu hal dalam satu waktu.
- Satu tugas sudah selesai.
- Ingin mengambil waktu untuk beristirahat?
- Bagaimana harimu berjalan?

Contextual messages menggunakan rule-based logic tanpa AI.

Dashboard harus mengutamakan task list, bukan kumpulan kartu statistik yang berlebihan.

## FR-04 — Task Management

Priority: Must Have

Task Management merupakan fitur utama Daynest.

### Task Attributes

| Field | Description |
|---|---|
| Title | Nama tugas |
| Description | Catatan opsional |
| Category | Kategori opsional |
| Priority | P1, P2, P3, P4, atau belum ditentukan |
| Status | Pending, In Progress, Completed |
| Planned Date | Tanggal rencana pengerjaan |
| Due Date | Batas waktu |
| Due Time | Waktu deadline opsional |
| Estimated Duration | Estimasi waktu opsional |
| Created At | Waktu pembuatan |
| Updated At | Waktu perubahan |
| Completed At | Waktu penyelesaian |

### Operations

- Create task.
- Read task.
- Edit task.
- Delete task.
- Mark as completed.
- Reopen task.
- Change priority.
- Change category.
- Reschedule task.
- Search.
- Sort.
- Filter.

### Quick Add

Pengguna dapat membuat tugas hanya dengan memasukkan judul.

Field lainnya bersifat opsional.

### Business Rules

- Title wajib diisi.
- Category bersifat opsional.
- Deadline bersifat opsional.
- Priority bersifat opsional.
- Task tanpa planned date dapat masuk Inbox.
- Completed task memiliki completed_at.
- Reopened task menghapus completed_at.
- Overdue merupakan kondisi turunan, bukan status database terpisah.
- Pengguna hanya dapat mengakses tugas miliknya.
- Penghapusan task memiliki confirmation atau undo yang sesuai.

## FR-05 — Categories

Priority: Must Have

Requirements:

- Create category.
- Edit category.
- Delete category.
- Category name.
- Category color.
- Optional icon.
- Filter tasks by category.

Suggested categories:

- Kuliah.
- Pekerjaan.
- Project.
- Personal.

Business rules:

- Kategori hanya dapat diakses pemiliknya.
- Pengguna dapat membuat kategori sendiri.
- Menghapus kategori tidak menghapus task.
- Task dari kategori yang dihapus menjadi uncategorized.

## FR-06 — Subtasks

Priority: Must Have

Requirements:

- Add subtask.
- Edit subtask.
- Delete subtask.
- Mark as completed.
- Reopen subtask.
- Reorder subtasks.
- Subtask progress.

Business rules:

- Subtask harus memiliki parent task.
- Ownership mengikuti parent task.
- Menyelesaikan seluruh subtasks tidak otomatis menyelesaikan parent task.
- Menghapus parent task menghapus subtasks terkait.

## FR-07 — Priority Management

Priority: Must Have

Daynest menggunakan empat tingkat prioritas berdasarkan Eisenhower Matrix.

| Priority | Label | Meaning |
|---|---|---|
| P1 | Do First | Penting dan mendesak |
| P2 | Schedule | Penting tetapi tidak mendesak |
| P3 | Delegate | Tidak penting tetapi mendesak |
| P4 | Eliminate | Tidak penting dan tidak mendesak |

Task tanpa prioritas memiliki nilai null atau Unprioritized.

### Priority Assignment

Pengguna dapat menentukan prioritas secara manual atau menggunakan dua pertanyaan bantuan:

1. Apakah tugas ini penting?
2. Apakah tugas ini mendesak?

### Recommendation Logic

| Important | Urgent | Priority |
|---|---|---|
| Yes | Yes | P1 |
| Yes | No | P2 |
| No | Yes | P3 |
| No | No | P4 |

### Business Rules

- Tidak menggunakan AI.
- Pengguna dapat mengubah rekomendasi.
- Deadline tidak otomatis menentukan importance.
- Overdue tidak otomatis menjadi P1.
- P3 tidak membutuhkan fitur delegasi kepada akun lain.
- P4 tidak otomatis menghapus task.
- Priority dapat diubah kapan saja.

## FR-08 — Eisenhower Matrix

Priority: Must Have

Requirements:

- Four-quadrant layout.
- Display task title.
- Display category.
- Display deadline.
- Move task between quadrants.
- Drag and drop.
- Alternative non-drag interaction.
- Mark task as completed.
- Edit task.
- Filter by category.
- Filter by date.
- Unprioritized task section.
- Responsive mobile layout.

Business rules:

- Matrix menggunakan data yang sama dengan task list.
- Perubahan quadrant memperbarui priority task.
- Tidak membuat duplicate task.
- Completed tasks dapat disembunyikan.

## FR-09 — Task Views

Priority: Must Have

### Inbox

Menampilkan tugas yang belum memiliki planned date dan belum selesai.

### Today

Menampilkan:

- Tugas yang direncanakan hari ini.
- Tugas dengan deadline hari ini.
- Overdue tasks yang belum selesai.
- Tugas yang diselesaikan hari ini.

Task yang memenuhi beberapa kondisi tidak boleh dihitung dua kali.

### Upcoming

Menampilkan tugas yang memiliki planned date atau deadline mendatang.

### All Tasks

Menampilkan seluruh tugas pengguna dengan search, filter, sorting, dan pagination.

### Completed

Menampilkan tugas yang telah diselesaikan.

Pengguna dapat membuka kembali atau menghapus completed tasks.

## FR-10 — Daily Top Three

Priority: Must Have

Daily Top Three membantu pengguna memilih maksimal tiga tugas utama untuk suatu hari.

Requirements:

- Select up to three tasks.
- Remove selected task.
- Reorder selected tasks.
- Display on Today Dashboard.
- Start Focus from selected task.
- Mark task as completed.

Business rules:

- Maksimal tiga tugas per hari.
- Pengguna tidak wajib memilih tiga tugas.
- Pemilihan dilakukan secara manual.
- Tidak mengubah priority asli task.
- Tidak memberikan penalti apabila tugas belum selesai.

## FR-11 — Calendar

Priority: Should Have

Requirements:

- Monthly calendar.
- Date navigation.
- Display planned tasks.
- Display deadlines.
- Add task from selected date.
- Reschedule task.
- Category indicators.
- Mobile-friendly layout.

Calendar menggunakan data tasks yang sudah tersedia.

Tidak membutuhkan external calendar API.

## FR-12 — Recurring Tasks

Priority: Could Have

Requirements:

- Daily recurrence.
- Weekly recurrence.
- Monthly recurrence.
- Optional end date.
- Disable recurrence.
- Complete individual occurrence.
- Skip occurrence.

Business rules:

- Setiap occurrence memiliki status sendiri.
- Tidak menghasilkan duplicate occurrences.
- Perubahan recurrence tidak mengubah riwayat task yang telah selesai.
- Monthly recurrence pada tanggal yang tidak tersedia menggunakan hari terakhir bulan tersebut.

Recurring Tasks tidak boleh menghambat penyelesaian task management utama.

## FR-13 — Focus Mode

Priority: Must Have

Focus Mode membantu pengguna mengerjakan satu tugas dalam satu waktu.

### Supported Modes

1. Pomodoro.
2. Custom Timer.
3. Stopwatch.

### Pomodoro Default Configuration

| Session | Duration |
|---|---|
| Focus | 25 menit |
| Short Break | 5 menit |
| Long Break | 15 menit |
| Sessions Before Long Break | 4 sesi |

Pengguna dapat menyesuaikan durasi.

### Focus Mode Requirements

- Select task.
- Start focus without task.
- Start.
- Pause.
- Resume.
- Stop.
- Reset.
- Skip break.
- Current session label.
- Session countdown.
- Session progress.
- Fullscreen mode.
- Distraction-free layout.
- Timer completion sound.
- Optional sound mute.
- Volume control.
- Optional task completion after session.

### Focus Engine

Timer menggunakan timestamp-based calculation.

Requirements:

- Accurate elapsed time.
- Background tab handling.
- Pause duration calculation.
- Session restoration setelah refresh apabila didukung.
- Duplicate timer prevention.
- Audio cleanup.
- Session state management.
- Completion event deduplication.

Timer tidak hanya mengandalkan pengurangan angka setiap interval.

### Focus Completion

Ketika focus session selesai, pengguna dapat:

- Melanjutkan fokus.
- Menandai task selesai.
- Mengambil short break.
- Mengambil long break.
- Membuka Breathing Exercise.
- Mengakhiri sesi.

### Business Rules

- Focus session dapat berjalan tanpa task.
- Menyelesaikan focus session tidak otomatis menyelesaikan task.
- Maksimal satu active focus session tercatat per pengguna.
- Pause duration tidak dihitung sebagai focus duration.
- Break duration tidak dihitung sebagai focus duration.
- Pengguna dapat berhenti kapan saja.
- Tidak terdapat penalti apabila sesi dihentikan.

## FR-14 — Timer Notification Sounds

Priority: Must Have

Daynest menyediakan suara notifikasi ketika sesi timer selesai.

File audio akan disediakan secara manual oleh pemilik produk.

Developer tidak perlu mencari, mengunduh, atau menghasilkan audio secara otomatis.

### Required Asset Directory

```text
public/
└── audio/
    └── timer/
        ├── focus-complete.mp3
        ├── break-complete.mp3
        └── timer-complete.mp3
```

### Audio Asset Mapping

| File | Usage |
|---|---|
| focus-complete.mp3 | Sesi fokus selesai |
| break-complete.mp3 | Sesi istirahat selesai |
| timer-complete.mp3 | Custom timer selesai |

Ketiga file merupakan nama aset yang direncanakan.

Folder wajib disiapkan pada Phase 1 meskipun file audio belum tersedia.

Gunakan .gitkeep apabila diperlukan agar folder kosong tercatat dalam Git.

### Audio Requirements

- Support MP3 playback.
- Enable or disable timer sounds.
- Volume control.
- Preview sound dari Settings apabila file tersedia.
- Play sound when timer completes.
- Prevent duplicate sound playback.
- Graceful fallback ketika file belum tersedia.
- Handle browser autoplay restrictions.
- Cleanup audio resources.
- Stop sound ketika diperlukan.

### Asset Specifications

Recommended:

- Format MP3.
- Durasi pendek, sekitar 1–5 detik.
- Ukuran file ringan.
- Volume nyaman.
- Tidak memiliki suara keras mendadak.
- Memiliki lisensi penggunaan yang sesuai.

### Business Rules

- Audio disediakan oleh pemilik produk.
- Jangan membuat file audio palsu.
- Jangan menggunakan URL audio eksternal tanpa persetujuan.
- Jangan mengunduh audio secara otomatis.
- Timer tetap berjalan apabila file audio belum tersedia.
- Timer completion tetap menampilkan visual notification.
- Sound playback hanya dilakukan apabila pengaturan suara aktif dan browser mengizinkan.
- Audio hanya diputar satu kali untuk setiap completion event.
- Jangan menjanjikan suara akan tetap diputar ketika browser atau aplikasi telah ditutup.
- Stopwatch tidak membutuhkan completion sound karena tidak memiliki durasi akhir otomatis.

### Acceptance Criteria

- Folder audio/timer tersedia.
- Timer dapat berjalan tanpa file audio.
- File audio dapat diputar setelah ditambahkan.
- Focus completion memicu suara yang sesuai.
- Break completion memicu suara yang sesuai.
- Custom timer completion memicu suara yang sesuai.
- Mute dan volume control berfungsi.
- Tidak terdapat overlapping notification sounds.
- Missing audio tidak menyebabkan application crash.

## FR-15 — Focus History

Priority: Must Have

Requirements:

- Focus session history.
- Session date.
- Linked task.
- Focus duration.
- Session status.
- Daily focus total.
- Weekly focus total.
- Date filter.
- Delete own session history.

Business rules:

- Focus History hanya dapat diakses pemiliknya.
- Admin tidak dapat membaca riwayat fokus individual pengguna lain.
- Focus duration dihitung berdasarkan waktu aktual.
- Sesi yang dihentikan dapat dicatat sebagai stopped.
- Menghapus task tidak otomatis menghapus Focus History.
- Referensi task yang dihapus dapat menjadi null.

## FR-16 — Personal Journal

Priority: Must Have

Journal menyediakan ruang menulis pribadi.

### Journal Types

- Free Journal.
- Morning Reflection.
- Evening Reflection.
- Brain Dump.

### Requirements

- Create journal.
- Optional title.
- Journal content.
- Edit journal.
- Delete journal.
- Autosave.
- Save status indicator.
- Journal history.
- Search.
- Date filter.
- Pagination.
- Distraction-free writing mode.

### Privacy Requirements

- Jurnal hanya dapat dibaca pemiliknya.
- Admin tidak dapat membaca jurnal pengguna lain.
- Isi jurnal tidak dikirim ke analytics.
- Isi jurnal tidak dimasukkan ke application logs.
- Tidak menggunakan AI analysis.
- Private responses tidak menggunakan shared cache.

### Acceptance Criteria

- Journal CRUD berjalan dengan benar.
- Autosave tidak menghasilkan duplicate entries.
- Save status sesuai kondisi aktual.
- Pengguna dapat menghapus jurnal.
- Pengguna lain tidak dapat mengakses jurnal melalui API atau URL manipulation.

## FR-17 — Daily Reflection

Priority: Should Have

Daily Reflection merupakan bagian dari Journal.

### Morning Reflection

Contoh pertanyaan:

- Apa yang paling penting hari ini?
- Apa yang ingin kamu selesaikan?
- Bagaimana kamu ingin menjalani hari ini?

### Evening Reflection

Contoh pertanyaan:

- Apa yang sudah kamu selesaikan hari ini?
- Apa yang berjalan baik?
- Apa yang ingin kamu lanjutkan besok?

Requirements:

- Optional guided prompts.
- Free writing.
- Save as journal.
- Skip.
- Exit without saving.
- Optional daily task summary.

Business rules:

- Tidak wajib dilakukan setiap hari.
- Tidak terdapat jawaban benar atau salah.
- Tidak terdapat penilaian terhadap kualitas hari pengguna.
- Tidak menggunakan guilt-based messaging.

## FR-18 — Brain Dump

Priority: Must Have

Brain Dump menyediakan tempat untuk menuliskan ide, tugas, atau pikiran secara bebas.

Requirements:

- Distraction-free text editor.
- Free writing.
- Clear text.
- Save as journal.
- Discard writing.
- Brain Dump to Task.

Contoh microcopy:

"Tuliskan apa pun yang sedang memenuhi pikiranmu. Tidak harus rapi."

Business rules:

- Tidak menggunakan AI.
- Tidak menggunakan sentiment analysis.
- Tulisan sementara tidak dikirim ke server tanpa tindakan penyimpanan.
- Isi tulisan tidak dikirim ke analytics.
- Pengguna mendapatkan peringatan sebelum membuang tulisan yang belum disimpan.

## FR-19 — Brain Dump to Task

Priority: Must Have

Fitur ini menghubungkan Journal dengan Task Management.

User flow:

1. Pengguna menulis Brain Dump.
2. Pengguna menyeleksi teks.
3. Pengguna memilih Create Task.
4. Sistem mengisi task title dari teks yang dipilih.
5. Pengguna dapat mengubah judul.
6. Pengguna dapat menentukan priority, category, dan deadline.
7. Pengguna menyimpan task.

Business rules:

- Tidak menggunakan AI extraction.
- Task tidak dibuat tanpa konfirmasi.
- Teks jurnal asli tidak otomatis dihapus.
- Task yang dibuat menjadi data independen.
- Menghapus jurnal tidak menghapus task yang telah dibuat.
- Hanya teks yang dipilih dan field task yang dikirim dalam request pembuatan task.

## FR-20 — Breathing Exercise

Priority: Must Have

Breathing Exercise merupakan satu-satunya fitur relaksasi khusus Daynest.

Fitur ini dapat digunakan sebelum bekerja, setelah focus session, atau kapan saja ketika pengguna ingin mengambil waktu istirahat.

### Proposed Breathing Techniques

| Technique | Inhale | Hold | Exhale | Hold After Exhale |
|---|---|---|---|---|
| Gentle Breathing | 4 detik | — | 4 detik | — |
| Relaxed Breathing | 4 detik | — | 6 detik | — |
| Box Breathing | 4 detik | 4 detik | 4 detik | 4 detik |

Durasi tersebut merupakan rancangan awal yang harus diverifikasi terhadap panduan yang sesuai.

Gentle Breathing tanpa tahan napas menjadi default.

Box Breathing hanya diaktifkan setelah peninjauan keamanan dan panduan.

### Requirements

- Select breathing technique.
- Session duration 1, 3, or 5 minutes.
- Start.
- Pause.
- Resume.
- Stop.
- Phase countdown.
- Session countdown.
- Animated breathing orb.
- Phase-synchronized animation.
- Text instructions.
- Session progress.
- Fullscreen mode.
- Reduced motion.
- Completion message.

### Breathing Animation

- Orb mengembang ketika menarik napas.
- Orb mempertahankan ukuran ketika fase tahan napas.
- Orb mengecil ketika menghembuskan napas.
- Fase tahan setelah menghembuskan napas mempertahankan ukuran kecil.
- Animasi berjalan secara halus dan tidak berlebihan.
- Text guidance tetap tersedia.

### Example Instructions

- Tarik napas dengan lembut.
- Tahan sebentar, jika nyaman.
- Hembuskan perlahan.
- Bernapaslah seperti biasa.

### Safety Requirements

- Pengguna dapat berhenti kapan saja.
- Pengguna tidak dipaksa mengikuti ritme.
- Tahan napas bersifat opsional.
- Tidak terdapat kompetisi tahan napas.
- Tidak terdapat hyperventilation exercise.
- Pengguna diarahkan berhenti apabila merasa pusing, sesak, atau tidak nyaman.
- Jangan digunakan ketika mengemudi atau melakukan aktivitas yang membutuhkan perhatian penuh.
- Tidak mengklaim menyembuhkan kondisi kesehatan.

### Scope Restrictions

Breathing Exercise tidak mencakup:

- Nature Sounds.
- Audio Mixer.
- Grounding.
- Voice Guidance.
- Meditation Library.
- Sleep Sounds.
- Interactive Garden.
- Mental Health Assessment.

Riwayat breathing session individual tidak perlu disimpan.

### Acceptance Criteria

- Breathing Exercise dapat digunakan tanpa login.
- Timer sesuai dengan fase latihan.
- Pause dan resume berfungsi.
- Stop menghentikan timer dan animasi.
- Tidak terdapat overlapping timers.
- Reduced motion berfungsi.
- Text instructions tersedia.
- Teknik tahan napas yang belum ditinjau tidak tersedia untuk pengguna publik.

## FR-21 — Weekly Review

Priority: Should Have

Weekly Review menampilkan ringkasan produktivitas pribadi.

Requirements:

- Tasks completed.
- Tasks created.
- Unfinished tasks.
- Total focus duration.
- Focus session count.
- Completed tasks by category.
- Weekly navigation.
- Optional reflection.

Business rules:

- Statistik hanya berasal dari data pengguna sendiri.
- Tidak terdapat productivity score.
- Tidak terdapat perbandingan dengan pengguna lain.
- Tidak terdapat leaderboard.
- Tidak terdapat punitive streak.
- Pengguna dapat mengabaikan Weekly Review.

## FR-22 — Contextual Messages

Priority: Must Have

Daynest memberikan pesan sederhana berdasarkan konteks penggunaan.

Examples:

Morning:

"Selamat pagi. Apa yang ingin kamu selesaikan hari ini?"

Empty Tasks:

"Belum ada rencana hari ini. Mulai dari satu hal kecil."

Task Completed:

"Satu hal sudah selesai."

Focus Completed:

"Waktu fokus selesai. Ingin melanjutkan atau beristirahat?"

Breathing Completed:

"Terima kasih sudah meluangkan waktu."

Business rules:

- Rule-based logic.
- Tidak menggunakan AI.
- Tidak mengklaim mengetahui perasaan pengguna.
- Tidak menggunakan toxic positivity.
- Tidak menggunakan guilt-based messaging.
- Tidak menggunakan kutipan palsu.

## FR-23 — Profile and Settings

Priority: Must Have

Requirements:

- Edit display name.
- Avatar selection.
- Light mode.
- Dark mode.
- System theme.
- Timezone.
- Default focus duration.
- Default short break duration.
- Default long break duration.
- Timer sound toggle.
- Timer sound volume.
- Timer sound preview apabila aset tersedia.
- Reduced motion.
- Change password.
- Export personal data.
- Delete account.
- Logout.

Preferensi non-sensitif dapat disimpan secara lokal.

Preferensi pengguna terdaftar dapat disinkronkan melalui database.

## FR-24 — Feedback

Priority: Must Have

Requirements:

- Rating 1–5.
- Feedback category.
- Feedback message.
- Submit feedback.
- Submission confirmation.
- View own feedback status.

Categories:

- General Feedback.
- Bug Report.
- Feature Request.
- UI/UX Suggestion.
- Performance Issue.
- Other.

Statuses:

- New.
- Reviewed.
- In Progress.
- Resolved.

Business rules:

- Feedback memerlukan authentication.
- Pengguna diberi tahu bahwa feedback dapat dibaca admin.
- Pengguna diingatkan untuk tidak memasukkan informasi pribadi sensitif.
- Feedback bukan layanan bantuan darurat.

## FR-25 — Admin Dashboard

Priority: Must Have for Final Release

Admin Dashboard lengkap dikembangkan setelah fitur utama user stabil.

### Overview Metrics

- Total registered users.
- New registered users.
- Daily Active Users.
- Weekly Active Users.
- Monthly Active Users.
- Total page views.
- Feature usage.
- Total feedback.
- Average feedback rating.
- Sanitized application error count.

### Visualizations

- Traffic line chart.
- User registration trend.
- Feature usage bar chart.
- Feedback rating distribution.
- Feedback status distribution.

### Date Filters

- Today.
- Last 7 days.
- Last 30 days.
- Custom date range.

Admin tidak dapat membuka task list, jurnal, atau Focus History individual pengguna lain.

## FR-26 — Traffic and Feature Analytics

Priority: Must Have for Final Release

### Allowed Events

- page_view
- signup_completed
- feature_opened
- task_created
- task_completed
- focus_session_started
- focus_session_completed
- journal_feature_opened
- breathing_started
- feedback_submitted
- pwa_install_completed

### Allowed Metadata

- Event name.
- Timestamp.
- Sanitized route.
- Feature category.
- Device category.
- Pseudonymous identifier apabila diperlukan dan sesuai kebijakan privasi.

### Prohibited Data

- Task title.
- Task description.
- Personal category name.
- Journal content.
- Brain Dump content.
- Reflection answers.
- Password.
- Authentication token.
- Sensitive form data.
- Sensitive URL parameters.

### Analytics Definitions

DAU:

Jumlah pengguna terdaftar unik yang aktif dalam satu hari.

WAU:

Jumlah pengguna terdaftar unik yang aktif dalam tujuh hari terakhir.

MAU:

Jumlah pengguna terdaftar unik yang aktif dalam tiga puluh hari terakhir.

Page View:

Kejadian pembukaan halaman atau navigasi aplikasi yang valid.

Feature Usage:

Jumlah event penggunaan fitur berdasarkan event yang diizinkan.

### Business Rules

- Admin hanya memperoleh statistik agregat.
- Tidak terdapat session replay.
- Tidak terdapat keystroke recording.
- Event harus divalidasi pada server.
- Hindari double counting.
- Traffic anonim dipisahkan dari statistik pengguna terdaftar.
- Analytics diaktifkan setelah mekanisme privasi siap.

## FR-27 — Admin Feedback Management

Priority: Must Have for Final Release

Requirements:

- Feedback list.
- Feedback detail.
- Category filter.
- Rating filter.
- Status filter.
- Search.
- Pagination.
- Update feedback status.
- Feedback statistics.
- Administrative audit event.

Admin hanya dapat membaca informasi yang sengaja dikirimkan melalui feedback.

## FR-28 — System Monitoring

Priority: Should Have

Requirements:

- Sanitized error logs.
- Error category.
- Timestamp.
- Affected route.
- Error frequency.
- Severity.
- Error status.

Application logs tidak boleh menyimpan password, token, task content, journal content, atau environment secrets.

## FR-29 — Privacy and Data Management

Priority: Must Have

Requirements:

- Privacy Policy.
- Data collection explanation.
- Personal data export.
- Account deletion.
- Task deletion.
- Journal deletion.
- Focus History deletion.
- Data retention policy.

Data export dapat menggunakan JSON atau CSV sesuai jenis data.

Account deletion harus menghapus data terkait sesuai kebijakan retensi dan kewajiban hukum yang berlaku.

## FR-30 — Progressive Web App

Priority: Must Have

Requirements:

- Web App Manifest.
- Application icons.
- Installable experience.
- Standalone display.
- Service worker.
- Offline fallback.
- Application update mechanism.
- Safe public asset caching.
- Responsive layout.

### Offline Support

- Public application shell.
- Public illustrations.
- Cached Focus Timer.
- Cached Breathing Exercise.
- Cached timer notification sounds apabila tersedia.

### Prohibited Cache

- Private task responses.
- Journal responses.
- Authentication responses.
- Personal profile responses.
- Sensitive API responses.

Offline task editing dan journal synchronization tidak termasuk kebutuhan wajib v1.0.0.

Kemampuan instalasi, background execution, dan offline mengikuti dukungan browser.

# 9. Feature Prioritization

## 9.1 Must Have

- Authentication.
- Two-role setup.
- RLS and RBAC.
- Today Dashboard.
- Task CRUD.
- Categories.
- Subtasks.
- Priority Management.
- Eisenhower Matrix.
- Inbox.
- Today.
- Upcoming.
- Daily Top Three.
- Focus Mode.
- Timer Notification Sounds.
- Focus History.
- Personal Journal.
- Brain Dump.
- Brain Dump to Task.
- Breathing Exercise.
- Profile and Settings.
- Feedback.
- Privacy Controls.
- Admin Dashboard.
- Traffic Analytics.
- PWA.

## 9.2 Should Have

- Calendar.
- Daily Reflection.
- Weekly Review.
- System Monitoring.

## 9.3 Could Have

- Recurring Tasks.
- Task deadline reminders.
- Browser notifications.
- Additional journal prompts.

Could Have features tidak boleh menghambat penyelesaian fitur utama.

# 10. Application Navigation

## 10.1 Primary Navigation

Lima menu utama:

1. Today.
2. Tasks.
3. Focus.
4. Journal.
5. Breathe.

Secondary navigation:

- Calendar.
- Weekly Review.
- Settings.
- Feedback.
- Support.

## 10.2 Route Structure

| Route | Access |
|---|---|
| / | Public |
| /login | Public |
| /register | Public |
| /forgot-password | Public |
| /reset-password | Public |
| /auth/callback | Authentication callback |
| /today | Authenticated |
| /tasks | Authenticated |
| /tasks/inbox | Authenticated |
| /tasks/upcoming | Authenticated |
| /tasks/completed | Authenticated |
| /tasks/matrix | Authenticated |
| /tasks/[id] | Owner only |
| /calendar | Authenticated |
| /focus | Public |
| /focus/history | Authenticated |
| /journal | Authenticated |
| /journal/new | Authenticated |
| /journal/[id] | Owner only |
| /journal/brain-dump | Authenticated |
| /breathe | Public |
| /review | Authenticated |
| /settings | Authenticated |
| /feedback | Authenticated |
| /support | Public |
| /privacy | Public |
| /terms | Public |
| /offline | Public |
| /admin | Admin only |
| /admin/traffic | Admin only |
| /admin/users | Admin only |
| /admin/features | Admin only |
| /admin/feedback | Admin only |
| /admin/system | Admin only |

Route structure dapat disesuaikan selama implementasi tanpa mengubah access control.

# 11. User Flow

## 11.1 Daily Productivity Flow

Login → Today → Add Task → Set Priority → Select Daily Top Three → Focus → Complete Task → Optional Breathing → Journal.

Seluruh aktivitas selain authentication untuk data pribadi bersifat fleksibel.

## 11.2 Task Flow

Tasks → Add Task → Enter Title → Optional Details → Save → Update Status → Complete.

## 11.3 Priority Flow

Select Task → Determine Importance and Urgency → Recommended Priority → Confirm or Override → Save.

## 11.4 Focus Flow

Select Task or Free Focus → Select Timer Mode → Start → Pause or Resume → Session Completed → Play Notification Sound if Available → Continue or Break.

## 11.5 Journal Flow

Journal → New Entry → Write → Autosave → Finish.

## 11.6 Brain Dump Flow

Brain Dump → Write Freely → Select Text → Create Task → Confirm → Save Journal or Discard Writing.

## 11.7 Breathing Flow

Breathe → Select Technique → Select Duration → Start → Follow Guidance → Complete or Stop.

## 11.8 Admin Flow

Login → Server Role Validation → Admin Dashboard → Select Monitoring → Review Aggregate Data or Feedback.

# 12. Business Rules

| ID | Business Rule |
|---|---|
| BR-01 | Sistem memiliki tepat dua application roles. |
| BR-02 | Role default adalah user. |
| BR-03 | Role admin disiapkan pada Phase 1. |
| BR-04 | User tidak dapat mengubah role sendiri. |
| BR-05 | Pengunjung anonim bukan role tambahan. |
| BR-06 | User hanya dapat mengakses data miliknya. |
| BR-07 | Admin tidak dapat membaca task pengguna lain. |
| BR-08 | Admin tidak dapat membaca jurnal pengguna lain. |
| BR-09 | Judul task wajib diisi. |
| BR-10 | Deadline bersifat opsional. |
| BR-11 | Category bersifat opsional. |
| BR-12 | Priority bersifat opsional. |
| BR-13 | Priority menggunakan P1 sampai P4. |
| BR-14 | Rekomendasi priority menggunakan rule-based logic. |
| BR-15 | User dapat mengubah rekomendasi priority. |
| BR-16 | Overdue dihitung berdasarkan deadline dan status. |
| BR-17 | Completed task memiliki completed_at. |
| BR-18 | Reopened task menghapus completed_at. |
| BR-19 | Penghapusan kategori tidak menghapus task. |
| BR-20 | Subtask harus memiliki parent task. |
| BR-21 | Daily Top Three maksimal tiga task per hari. |
| BR-22 | Daily Top Three bersifat opsional. |
| BR-23 | Maksimal satu active focus session tercatat per pengguna. |
| BR-24 | Pause tidak dihitung sebagai focus duration. |
| BR-25 | Break tidak dihitung sebagai focus duration. |
| BR-26 | Focus completion tidak otomatis menyelesaikan task. |
| BR-27 | Timer tetap berfungsi tanpa file audio. |
| BR-28 | File audio disediakan oleh pemilik produk. |
| BR-29 | Developer tidak mengunduh audio tanpa persetujuan. |
| BR-30 | Timer sound dapat dinonaktifkan. |
| BR-31 | Completion sound diputar maksimal sekali per event. |
| BR-32 | Brain Dump to Task membutuhkan konfirmasi. |
| BR-33 | Task dari jurnal menjadi data independen. |
| BR-34 | Isi jurnal tidak dikirim ke analytics. |
| BR-35 | Isi task tidak dikirim ke analytics. |
| BR-36 | Breathing Exercise bersifat opsional. |
| BR-37 | Teknik tahan napas memerlukan peninjauan keamanan. |
| BR-38 | Pengguna dapat menghentikan latihan kapan saja. |
| BR-39 | Tidak terdapat mental health scoring. |
| BR-40 | Tidak terdapat productivity score. |
| BR-41 | Tidak terdapat AI chatbot. |
| BR-42 | Tidak terdapat payment gateway. |
| BR-43 | Feedback dapat dibaca admin setelah dikirim. |
| BR-44 | Private responses tidak menggunakan shared cache. |
| BR-45 | Seluruh aset harus memiliki lisensi yang sesuai. |
| BR-46 | Pengguna dapat mengekspor data pribadi. |
| BR-47 | Pengguna dapat menghapus akun. |
| BR-48 | Admin Dashboard lengkap dikembangkan setelah fitur user stabil. |

# 13. Technology Stack

## 13.1 Frontend

| Technology | Purpose |
|---|---|
| Next.js App Router | Web application framework |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| shadcn/ui | Component foundation |
| Lucide React | Iconography |
| Motion | Animation |
| React Hook Form | Form management |
| Zod | Validation |
| dnd-kit | Priority Matrix drag and drop |
| Recharts | Weekly Review and admin analytics |
| date-fns | Date manipulation |

## 13.2 Backend

- Next.js Route Handlers.
- Server Components.
- Supabase Auth.
- Supabase PostgreSQL.
- Supabase SSR.
- Row Level Security.
- Role-Based Access Control.
- Server-side authorization.

## 13.3 Browser Technologies

| Technology | Purpose |
|---|---|
| HTML Audio API | Timer notification sounds |
| SVG | Breathing animation and illustrations |
| CSS Animation | Microinteractions |
| Page Visibility API | Timer lifecycle management |
| Fullscreen API | Focus and Breathing Mode |
| Service Worker | PWA caching |

Web Audio API hanya digunakan apabila terdapat kebutuhan teknis yang tidak dapat dipenuhi HTML Audio API.

## 13.4 Testing

- Vitest.
- React Testing Library.
- Playwright.
- ESLint.
- TypeScript type checking.
- Lighthouse.

## 13.5 Infrastructure

- Git.
- GitHub.
- Vercel.
- Supabase.

Gunakan dependency stabil dan kompatibel.

Jangan memasang library yang tidak memiliki kebutuhan jelas.

# 14. System Architecture

Daynest menggunakan modular full-stack architecture.

## 14.1 Presentation Layer

Responsibilities:

- Page rendering.
- Responsive UI.
- Task interaction.
- Form interaction.
- Priority Matrix.
- Focus Timer interface.
- Journal editor.
- Breathing animation.
- Accessibility.

## 14.2 Application Layer

Responsibilities:

- Task management.
- Priority recommendation.
- Daily planning.
- Focus timer engine.
- Timer notification management.
- Journal autosave.
- Brain Dump to Task.
- Breathing engine.
- Weekly Review calculation.
- Analytics validation.

## 14.3 Data Access Layer

Responsibilities:

- Database queries.
- Authentication.
- Authorization.
- CRUD operations.
- Input validation.
- Ownership verification.
- Error handling.

## 14.4 Database Layer

Responsibilities:

- Data persistence.
- Referential integrity.
- Constraints.
- Indexes.
- RLS.
- Data isolation.
- Aggregate administrative queries.

## 14.5 Proposed Project Structure

```text
daynest/
├── docs/
│   ├── PRD.md
│   └── DESIGN.md
├── public/
│   ├── audio/
│   │   └── timer/
│   │       └── .gitkeep
│   ├── images/
│   ├── illustrations/
│   └── icons/
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   ├── (auth)/
│   │   ├── (user)/
│   │   ├── admin/
│   │   └── api/
│   ├── components/
│   │   ├── ui/
│   │   └── layout/
│   ├── features/
│   │   ├── auth/
│   │   ├── tasks/
│   │   ├── categories/
│   │   ├── priority/
│   │   ├── calendar/
│   │   ├── focus/
│   │   ├── journal/
│   │   ├── breathing/
│   │   ├── review/
│   │   ├── feedback/
│   │   └── analytics/
│   ├── hooks/
│   ├── lib/
│   │   ├── supabase/
│   │   ├── auth/
│   │   ├── audio/
│   │   └── validation/
│   ├── types/
│   └── proxy.ts
├── supabase/
│   └── migrations/
├── tests/
│   ├── unit/
│   └── e2e/
├── .env.example
├── .gitignore
└── README.md
```

Struktur tersebut merupakan target implementasi.

Pada Phase 0, hanya PRD.md dan DESIGN.md yang perlu disiapkan.

Folder audio dan project scaffolding dibuat pada Phase 1.

# 15. Database Requirements

## 15.1 Core Database Entities

| Table | Purpose |
|---|---|
| profiles | User identity and role |
| user_preferences | Application preferences |
| categories | Personal task categories |
| tasks | Main task data |
| subtasks | Task breakdown |
| daily_plans | Daily planning records |
| daily_plan_items | Daily Top Three |
| focus_sessions | Focus session history |
| journal_entries | Personal journals |
| feedback | User feedback |
| analytics_events | Operational analytics |
| audit_logs | Administrative audit |

## 15.2 Optional Database Entities

| Table | Purpose |
|---|---|
| task_recurrences | Recurring task rules |
| task_reminders | Optional deadline reminders |
| system_error_logs | Sanitized application errors |

Optional tables hanya dibuat apabila fiturnya benar-benar diimplementasikan.

## 15.3 Main Relationships

- One user has many categories.
- One user has many tasks.
- One category has many tasks.
- One task has many subtasks.
- One user has many daily plans.
- One daily plan has a maximum of three selected tasks.
- One task has many focus sessions.
- One user has many focus sessions.
- One user has many journal entries.
- One user has many feedback records.

## 15.4 Database Principles

- Relational database.
- Normalization hingga 3NF apabila relevan.
- Primary keys.
- Foreign keys.
- Unique constraints.
- Check constraints.
- Appropriate indexes.
- Row Level Security.
- Data ownership.
- Data minimization.
- Created and updated timestamps.

## 15.5 Data Integrity Requirements

- Unique daily plan berdasarkan user dan tanggal lokal.
- Daily Top Three maksimal tiga item.
- Tidak ada duplicate task dalam satu daily plan.
- Task dan category harus dimiliki pengguna yang sama.
- Task dan focus session harus dimiliki pengguna yang sama.
- Subtask ownership mengikuti parent task.
- Focus duration tidak boleh negatif.
- Feedback rating berada pada rentang 1–5.
- Priority menggunakan nilai yang diizinkan.
- Task status menggunakan nilai yang diizinkan.
- Role hanya menggunakan user atau admin.

## 15.6 User Preferences

Preferensi yang perlu didukung:

- Theme.
- Timezone.
- Default focus duration.
- Default short break duration.
- Default long break duration.
- Timer sound enabled.
- Timer sound volume.
- Reduced motion.

## 15.7 Data Minimization

Data berikut dapat menggunakan static configuration:

- Breathing technique definitions.
- Timer audio file mappings.
- Contextual messages.
- Journal prompts.
- Eisenhower recommendation rules.

Tidak diperlukan tabel untuk:

- Nature sounds.
- Audio mixer.
- Breathing history.
- Grounding.
- Mood tracking.
- Sleep tracking.
- Academy.
- Quizzes.
- Payment.
- Subscription.

Weekly Review dihitung dari data task dan focus session yang tersedia.

## 15.8 Database Access Matrix

| Data | Owner | Other User | Administrative Access |
|---|---|---|---|
| Profile | Read/Update Allowed Fields | Denied | Aggregate only |
| Preferences | CRUD | Denied | Denied |
| Categories | CRUD | Denied | Denied |
| Tasks | CRUD | Denied | Denied |
| Subtasks | CRUD | Denied | Denied |
| Daily Plans | CRUD | Denied | Denied |
| Focus Sessions | CRUD | Denied | Denied |
| Journal Entries | CRUD | Denied | Denied |
| Feedback | Create/Read Own | Denied | Read/Update Status |
| Analytics | Limited Submission | Limited Submission | Aggregate Read |
| Audit Logs | Denied | Denied | Authorized Read |
| System Errors | Denied | Denied | Sanitized Read |

Database schema final, ERD, constraints, dan RLS harus diverifikasi sebelum migration diterapkan.

# 16. Security Requirements

## 16.1 Authentication Security

- Secure session handling.
- Email verification.
- Password reset validation.
- Server-side authentication.
- Protected routes.
- Role validation.
- Prevention of privilege escalation.

## 16.2 Database Security

- Deny-by-default RLS.
- Owner-based access.
- Restricted administrative access.
- Secure database functions.
- Parameterized queries.
- Cross-user access prevention.
- Ownership consistency.
- Restricted column permissions.

## 16.3 Application Security

- Server-side input validation.
- XSS prevention.
- SQL injection prevention.
- CSRF protection sesuai authentication mechanism.
- Rate limiting.
- Secure redirects.
- Error sanitization.
- Secure HTTP headers.

## 16.4 Environment Security

- Credentials menggunakan environment variables.
- .env.local tidak masuk repository.
- Service role key tidak tersedia pada browser.
- Secrets tidak dicetak ke logs.
- .env.example hanya berisi placeholder.
- Development dan production credentials dipisahkan apabila memungkinkan.

## 16.5 Admin Security

- Server-side admin authorization.
- Protected admin routes.
- Protected admin APIs.
- Least privilege.
- Aggregate-only analytics.
- Administrative audit logs.
- No access to other users' private tasks.
- No access to other users' journals.

Application admin berbeda dengan administrator infrastruktur database yang secara teknis dapat memiliki akses lebih luas.

Risiko tersebut harus dijelaskan dalam kebijakan privasi.

# 17. Privacy Requirements

Daynest menerapkan privacy-by-design.

Requirements:

- Data minimization.
- Purpose limitation.
- Clear privacy notice.
- User-controlled data.
- Personal data export.
- Account deletion.
- Secure HTTPS transport.
- Restricted administrative access.
- Appropriate data retention.
- No sale of personal data.
- No sensitive advertising profiles.

Task descriptions, journal entries, dan Brain Dump dapat mengandung informasi pribadi sehingga harus dilindungi.

Evaluasi kepatuhan terhadap Undang-Undang Perlindungan Data Pribadi Indonesia dilakukan sebelum production release.

Jangan mengklaim end-to-end encryption atau kepatuhan hukum penuh apabila belum diverifikasi.

# 18. Non-Functional Requirements

## NFR-01 — Performance

| Metric | Target |
|---|---|
| Largest Contentful Paint | ≤ 2.5 seconds |
| Interaction to Next Paint | ≤ 200 ms |
| Cumulative Layout Shift | ≤ 0.1 |
| Time to First Byte | ≤ 800 ms |

Requirements:

- Lazy loading.
- Code splitting.
- Optimized images.
- Audio loading on demand.
- Efficient database queries.
- Pagination.
- Appropriate indexes.
- Minimal unnecessary rerenders.
- Efficient animation lifecycle.
- Timer cleanup.
- Audio cleanup.
- Memory management.

Target harus divalidasi melalui pengujian aktual.

## NFR-02 — Accessibility

Target WCAG 2.2 Level AA pada alur dan komponen yang relevan.

Requirements:

- Keyboard navigation.
- Accessible focus states.
- Screen reader labels.
- Sufficient color contrast.
- Accessible form validation.
- Reduced motion.
- Text-based breathing guidance.
- Non-drag alternative for Priority Matrix.
- Priority tidak hanya dibedakan berdasarkan warna.
- Timer completion memiliki visual notification selain audio.
- Tidak menggunakan flashing effects.

## NFR-03 — Responsiveness

Mendukung:

- Mobile.
- Tablet.
- Laptop.
- Desktop.

Tidak terdapat horizontal overflow yang tidak diperlukan.

## NFR-04 — Reliability

- Accurate focus timer.
- Accurate breathing timer.
- Safe journal autosave.
- Duplicate submission prevention.
- Duplicate timer prevention.
- Graceful audio fallback.
- Graceful error handling.
- Retry mechanism.
- Session consistency.
- Offline fallback.

## NFR-05 — Maintainability

- TypeScript strict mode.
- Feature-based architecture.
- Reusable components.
- Modular business logic.
- Consistent naming.
- Separation of concerns.
- Automated testing.

## NFR-06 — Compatibility

Target browsers:

- Google Chrome.
- Microsoft Edge.
- Mozilla Firefox.
- Safari.
- Chrome Android.
- Safari iOS.

Browser-specific features harus memiliki feature detection dan fallback.

## NFR-07 — Usability

- Quick task creation.
- Minimal required fields.
- Clear navigation.
- Easy task completion.
- Easy priority adjustment.
- Easy access to Focus Mode.
- Easy access to Journal.
- Easy access to Breathing Exercise.
- Easy-to-find stop controls.
- No unnecessary complexity.

# 19. Design Direction

Daynest menggunakan konsep Mindful Productivity dengan pendekatan Organic Editorial Wellness.

Visual identity:

- Clean productivity interface.
- Warm typography.
- Natural colors.
- Minimalist navigation.
- Subtle botanical illustrations.
- Smooth microinteractions.
- Distraction-free Focus Mode.
- Distraction-free Journal.
- Organic breathing animation.

## 19.1 Proposed Typography

- Fraunces untuk greeting, editorial heading, dan reflection.
- DM Sans untuk task list, navigation, forms, dan body text.

## 19.2 Proposed Color Palette

| Color | Hex |
|---|---|
| Forest Green | #354839 |
| Olive Leaf | #8B9D77 |
| Warm Paper | #F5F3EB |
| Soft Moss | #DCE3D3 |
| Terracotta | #C58F76 |
| Morning Sun | #E6D5A9 |
| Charcoal | #292F29 |

## 19.3 Design Constraints

Hindari:

- Generic AI-generated aesthetic.
- Excessive gradients.
- Excessive glassmorphism.
- Excessive shadows.
- Repetitive card grids.
- Excessive animation.
- Unnecessary badges.
- Overly complex dashboard.
- Distracting task management interface.

Animasi lebih difokuskan pada:

- Task completion.
- Page transitions.
- Focus timer progress.
- Breathing orb.
- Button interactions.
- Journal transitions.

Spesifikasi lengkap ditentukan dalam DESIGN.md.

# 20. Asset Requirements

## 20.1 Timer Audio Assets

Location:

```text
public/audio/timer/
```

Required planned filenames:

- focus-complete.mp3
- break-complete.mp3
- timer-complete.mp3

Status:

Pending owner-provided assets.

Developer hanya menyiapkan folder, audio configuration, playback logic, dan fallback.

Tidak perlu mengunduh atau menghasilkan audio.

## 20.2 Visual Assets

Location:

```text
public/images/
public/illustrations/
public/icons/
```

Requirements:

- Daynest logo.
- Original botanical illustrations.
- Minimalist landscape illustration apabila diperlukan.
- Breathing orb.
- Application icons.
- PWA icons.

Prioritaskan original SVG dan CSS untuk mengurangi kebutuhan file gambar eksternal.

## 20.3 Asset Governance

- Gunakan aset original atau berlisensi sesuai.
- Catat sumber dan lisensi aset yang digunakan.
- Jangan menggunakan watermark.
- Jangan mengklaim file tersedia sebelum diperiksa.
- Jangan menambahkan aset eksternal tanpa persetujuan.
- Gunakan fallback apabila aset belum tersedia.

# 21. Content and Reference Requirements

Referensi umum untuk fitur pernapasan dan informasi wellbeing:

## 21.1 NHS

Every Mind Matters.

https://www.nhs.uk/every-mind-matters/

## 21.2 WHO

Doing What Matters in Times of Stress.

https://www.who.int/publications/i/item/9789240003927

## 21.3 NIMH

Caring for Your Mental Health.

https://www.nimh.nih.gov/health/topics/caring-for-your-mental-health

## 21.4 Content Governance

- Jangan mengarang referensi.
- Jangan menyalin materi tanpa izin yang sesuai.
- Jangan mengklaim endorsement institusi.
- Gunakan panduan spesifik yang telah diverifikasi untuk teknik pernapasan.
- Teknik tahan napas memerlukan peninjauan keamanan sebelum diaktifkan.
- Jangan mengklaim efektivitas klinis.
- Daynest bukan pengganti bantuan profesional.

Referensi umum tersebut tidak otomatis memvalidasi seluruh pola pernapasan yang dirancang.

# 22. Testing Strategy

## 22.1 Unit Testing

Test cases:

- Priority recommendation.
- Task status transitions.
- Overdue calculation.
- Daily task filtering.
- Daily Top Three limit.
- Focus timer calculation.
- Stopwatch calculation.
- Pause and resume.
- Focus duration calculation.
- Timer completion event.
- Audio file mapping.
- Audio fallback.
- Breathing phase calculation.
- Weekly Review calculation.
- Analytics event validation.

## 22.2 Integration Testing

Test cases:

- Authentication.
- Automatic profile creation.
- Default role assignment.
- Admin authorization.
- Task CRUD.
- Category CRUD.
- Subtask CRUD.
- Priority update.
- Daily planning.
- Focus session persistence.
- Journal autosave.
- Brain Dump to Task.
- Feedback submission.
- Administrative aggregate queries.
- Data export.
- Account deletion.
- RLS policies.

## 22.3 End-to-End Testing

Critical scenarios:

1. User melakukan registrasi.
2. Profile otomatis dibuat dengan role user.
3. User melakukan login.
4. Admin melakukan login.
5. User gagal mengakses admin route.
6. User gagal mengakses admin API.
7. User gagal mengubah role menjadi admin.
8. User membuat task.
9. User mengubah task.
10. User menyelesaikan task.
11. User membuat kategori.
12. User membuat subtask.
13. User menentukan prioritas.
14. User memindahkan task pada Priority Matrix.
15. User memilih Daily Top Three.
16. User menjalankan Pomodoro.
17. User menjalankan Custom Timer.
18. User menjalankan Stopwatch.
19. User melakukan pause dan resume.
20. Timer selesai dengan file audio tersedia.
21. Timer selesai tanpa file audio.
22. User menonaktifkan timer sound.
23. User membuka Focus History.
24. User membuat jurnal.
25. Journal autosave berjalan.
26. User membuat task dari Brain Dump.
27. User menggunakan Breathing Exercise.
28. User menghentikan Breathing Exercise.
29. User mengirim feedback.
30. Admin melihat traffic analytics.
31. Admin mengubah status feedback.
32. User gagal mengakses data pengguna lain.
33. Admin gagal membaca task pengguna lain.
34. Admin gagal membaca jurnal pengguna lain.
35. User mengekspor data pribadi.
36. User menghapus akun.
37. User membuka offline fallback.
38. User menggunakan reduced motion.

## 22.4 Security Testing

- Unauthorized access.
- Privilege escalation.
- Cross-user access.
- Direct API manipulation.
- Invalid input.
- XSS.
- Authentication bypass.
- Sensitive analytics leakage.
- Private response caching.
- Secret exposure.

## 22.5 Performance Testing

- Lighthouse.
- Core Web Vitals.
- Task list rendering.
- Priority Matrix rendering.
- Timer accuracy.
- Background tab behavior.
- Audio playback.
- Mobile animation performance.
- Memory leak detection.
- Database query performance.

## 22.6 Usability Testing

Evaluasi:

- Kecepatan membuat task.
- Kemudahan menentukan prioritas.
- Kemudahan menggunakan Focus Mode.
- Kemudahan menggunakan Journal.
- Kemudahan menggunakan Breathing Exercise.
- Kejelasan navigasi.
- Kenyamanan visual.
- Kemudahan mengatur timer sound.

# 23. Development Roadmap

## Phase 0 — Product Planning

Deliverables:

- docs/PRD.md.
- docs/DESIGN.md.
- Final scope.
- Feature prioritization.
- Design direction.

Tidak melakukan scaffolding, dependency installation, migration, atau implementasi aplikasi pada tahap ini.

## Phase 1 — Project Foundation and Two-Role Setup

Deliverables:

- Next.js initialization.
- TypeScript.
- Tailwind CSS.
- Base design system.
- Supabase configuration.
- Profiles table.
- Role enum.
- Automatic profile creation trigger.
- Supabase Auth.
- User role.
- Admin role.
- RLS policies.
- RBAC.
- Privilege escalation prevention.
- Protected user routes.
- Protected admin routes.
- User dashboard placeholder.
- Admin dashboard placeholder.
- User test account.
- Admin test account.
- Authentication tests.
- Authorization tests.
- Timer audio asset folder.

Acceptance criteria:

- Kedua role dapat login.
- Redirect sesuai role berjalan.
- User tidak dapat mengakses admin routes.
- User tidak dapat mengubah role.
- RLS telah diuji.
- Folder public/audio/timer/ tersedia.
- Foundation build berhasil.

Jangan melanjutkan ke Phase 2 sebelum authentication dan authorization stabil.

## Phase 2 — Task Management

Deliverables:

- Task CRUD.
- Quick Add.
- Categories.
- Subtasks.
- Inbox.
- Today.
- Upcoming.
- Completed Tasks.
- Search.
- Sorting.
- Filtering.

Acceptance criteria:

- Pengguna dapat mengelola seluruh task miliknya.
- Tidak terdapat cross-user data access.
- Quick Add berjalan dengan benar.
- Task completion memperbarui data dashboard.

## Phase 3 — Priority Management

Deliverables:

- P1–P4 priority system.
- Rule-based priority recommendation.
- Eisenhower Matrix.
- Drag and drop.
- Non-drag alternative.
- Daily Top Three.
- Calendar apabila memungkinkan.

Acceptance criteria:

- Priority konsisten antara task list dan matrix.
- Daily Top Three tidak melebihi tiga task.
- Matrix dapat digunakan pada mobile.

## Phase 4 — Focus Mode

Deliverables:

- Pomodoro.
- Custom Timer.
- Stopwatch.
- Task integration.
- Timestamp-based timer engine.
- Pause and resume.
- Focus History.
- Break transition.
- Timer audio playback.
- Audio configuration.
- Sound toggle.
- Volume control.
- Missing audio fallback.

Acceptance criteria:

- Seluruh timer modes berjalan.
- Timer tetap akurat ketika tab berpindah.
- Tidak terdapat duplicate timers.
- Timer tetap berjalan tanpa file audio.
- Audio berfungsi ketika aset telah ditambahkan.
- Focus History tersimpan dengan benar.

## Phase 5 — Journaling

Deliverables:

- Personal Journal.
- Journal CRUD.
- Autosave.
- Brain Dump.
- Brain Dump to Task.
- Daily Reflection apabila memungkinkan.
- Journal privacy.

Acceptance criteria:

- Journal dapat dibuat, diubah, dan dihapus.
- Autosave berjalan.
- Brain Dump dapat diubah menjadi task secara manual.
- Admin dan pengguna lain tidak dapat membaca jurnal.

## Phase 6 — Breathing Exercise

Deliverables:

- Breathing page.
- Breathing timer.
- Organic breathing orb.
- Gentle Breathing.
- Relaxed Breathing.
- Box Breathing setelah peninjauan keamanan.
- Start, pause, resume, stop.
- Fullscreen.
- Reduced motion.
- Safety guidance.

Acceptance criteria:

- Breathing animation sesuai dengan fase latihan.
- Pengguna dapat berhenti kapan saja.
- Tidak terdapat overlapping timers.
- Tidak ada fitur relaksasi tambahan di luar scope.

## Phase 7 — Personal Dashboard and Settings

Deliverables:

- Today Dashboard refinement.
- Contextual messages.
- Weekly Review apabila memungkinkan.
- Profile.
- Preferences.
- Timer sound settings.
- Feedback.
- Data export.
- Account deletion.
- Support page.

Acceptance criteria:

- Dashboard terintegrasi dengan task management.
- Settings tersimpan.
- Feedback dapat dikirim.
- Privacy controls berfungsi.

## Phase 8 — Admin Dashboard

Deliverables:

- Admin overview.
- Traffic analytics.
- Aggregate user statistics.
- Feature usage.
- Feedback management.
- Administrative audit.
- Sanitized system monitoring apabila memungkinkan.

Acceptance criteria:

- Admin dapat melihat statistik agregat.
- Admin dapat mengelola feedback.
- User biasa tidak dapat mengakses admin.
- Admin tidak dapat membaca data pribadi pengguna lain.
- Analytics tidak mengandung isi task atau jurnal.

## Phase 9 — PWA, QA and Optimization

Deliverables:

- Web App Manifest.
- Service worker.
- PWA installation.
- Offline fallback.
- Unit testing.
- Integration testing.
- E2E testing.
- Security testing.
- Accessibility testing.
- Responsive testing.
- Performance optimization.
- Asset verification.
- Breathing guidance verification.

Acceptance criteria:

- Critical tests lulus.
- Tidak terdapat critical security bugs.
- Production build berhasil.
- PWA tidak menyimpan private responses.
- Timer dan breathing engine stabil.

## Phase 10 — Production Release

Deliverables:

- Preview deployment.
- Beta testing.
- Bug fixing.
- Production deployment.
- Production verification.
- GitHub release v1.0.0.

Setiap phase harus diuji sebelum dinyatakan selesai.

Jangan mengklaim phase selesai hanya berdasarkan source code yang telah dibuat.

# 24. Success Metrics

## 24.1 Product Metrics

Target awal beta:

- 20–30 beta testers.
- Minimal 80% pengguna dapat membuat dan menyelesaikan task tanpa bantuan.
- Minimal 80% pengguna memahami sistem prioritas.
- Quick Add Task dapat digunakan dalam waktu kurang dari 15 detik pada usability test.
- Average feedback rating minimal 4 dari 5.
- Pengguna dapat menemukan Focus, Journal, dan Breathe dengan mudah.

Target tersebut merupakan sasaran awal, bukan hasil pengujian yang sudah tercapai.

## 24.2 Technical Metrics

- Zero known critical security vulnerabilities.
- Zero known cross-user data leaks.
- Critical E2E tests lulus.
- Production build berhasil.
- Typecheck berhasil.
- Lint tanpa error.
- Focus Timer berjalan akurat.
- Journal autosave berfungsi.
- Timer audio tidak menyebabkan application crash.
- Core Web Vitals memenuhi target pada kondisi pengujian yang ditentukan.

# 25. Risk Analysis

| Risk | Impact | Mitigation |
|---|---|---|
| Scope terlalu besar | High | Strict feature prioritization |
| Task management terlalu kompleks | High | Quick Add dan optional fields |
| Priority Matrix membingungkan | Medium | Two-question guidance |
| Privilege escalation | Critical | Restricted grants, RLS, server authorization |
| Kebocoran task | Critical | Owner-based policies |
| Kebocoran jurnal | Critical | RLS dan privacy testing |
| Timer tidak akurat | High | Timestamp-based engine |
| Duplicate focus sessions | High | Database constraints dan server validation |
| File audio belum tersedia | Low | Graceful fallback |
| Browser memblokir audio | Medium | User interaction dan visual notification |
| Journal autosave gagal | High | Retry dan accurate save status |
| Animasi terlalu berat | Medium | Efficient rendering dan reduced motion |
| Panduan tahan napas tidak aman | High | Safety review |
| PWA cache membocorkan data | Critical | Explicit cache allowlist |
| Supabase free-tier limitations | Medium | Resource monitoring |
| Hosting limitations | Medium | Evaluasi penggunaan dan ketentuan layanan |

# 26. Cost and Resource Requirements

Target awal menggunakan layanan gratis apabila memungkinkan.

| Resource | Estimated Initial Cost |
|---|---|
| Next.js | Free |
| React | Free |
| TypeScript | Free |
| Tailwind CSS | Free |
| Supabase Free Plan | Rp0 dalam batas penggunaan |
| GitHub | Rp0 untuk kebutuhan awal |
| Vercel | Rp0 apabila memenuhi ketentuan plan |
| Motion | Free untuk fitur yang digunakan |
| Timer Audio | Disediakan pemilik produk |
| Original SVG | Rp0 apabila dibuat sendiri |
| AI API | Tidak diperlukan |
| Payment Gateway | Tidak diperlukan |
| Custom Domain | Optional |

Target biaya infrastruktur awal adalah Rp0 untuk prototipe yang memenuhi batas penggunaan dan ketentuan layanan gratis.

Biaya dapat berubah apabila diperlukan domain, peningkatan kapasitas, lisensi aset, atau peninjauan profesional.

# 27. Definition of Done

Daynest v1.0.0 dinyatakan siap dirilis apabila:

- Seluruh Must Have requirements selesai.
- Authentication berfungsi.
- User role berfungsi.
- Admin role berfungsi.
- Role assignment aman.
- Privilege escalation tests lulus.
- RLS telah diuji.
- Task CRUD berfungsi.
- Categories berfungsi.
- Subtasks berfungsi.
- Priority Management berfungsi.
- Eisenhower Matrix berfungsi.
- Daily Top Three berfungsi.
- Today Dashboard berfungsi.
- Pomodoro berfungsi.
- Custom Timer berfungsi.
- Stopwatch berfungsi.
- Focus History berfungsi.
- Timer audio playback berfungsi dengan aset yang disediakan.
- Timer tetap berfungsi tanpa audio.
- Sound settings berfungsi.
- Journal CRUD berfungsi.
- Journal autosave berfungsi.
- Brain Dump berfungsi.
- Brain Dump to Task berfungsi.
- Breathing Exercise berfungsi.
- Teknik tahan napas yang belum ditinjau tetap dinonaktifkan.
- Feedback berfungsi.
- Admin Dashboard berfungsi.
- Admin tidak dapat membaca data pribadi pengguna lain.
- Tidak terdapat sensitive data dalam analytics.
- Data export berfungsi.
- Account deletion berfungsi.
- PWA berfungsi pada browser yang mendukung.
- Reduced motion tersedia.
- Private responses tidak disimpan dalam shared cache.
- Lisensi aset telah diperiksa.
- Panduan pernapasan telah diverifikasi.
- Critical E2E tests lulus.
- Tidak terdapat critical security bugs.
- Lint berhasil.
- Typecheck berhasil.
- Production build berhasil.
- Production deployment telah diverifikasi.

# 28. Documentation Policy

Dokumentasi awal hanya terdiri dari:

- docs/PRD.md
- docs/DESIGN.md

PRD.md merupakan single source of truth untuk:

- Product scope.
- Functional requirements.
- Business rules.
- Authentication.
- Role management.
- Security requirements.
- Database requirements.
- Development roadmap.
- Acceptance criteria.

DESIGN.md merupakan single source of truth untuk:

- Visual identity.
- Typography.
- Color palette.
- Component design.
- Page layout.
- Responsive design.
- Motion design.
- Interaction design.
- Asset usage.

Jangan membuat dokumentasi tambahan yang tidak diperlukan.

Jangan mengubah scope tanpa persetujuan pemilik produk.

# 29. Final Product Statement

Daynest merupakan aplikasi produktivitas personal yang membantu pengguna mengatur tugas, menentukan prioritas, bekerja dengan fokus, menuliskan pikiran, dan mengambil waktu untuk bernapas.

Daynest tidak membutuhkan fitur yang berlebihan untuk menjadi bermanfaat.

Kesederhanaan merupakan bagian utama dari identitas produk.

Plan your day.

Find your peace.

Daynest.

---

End of Product Requirements Document.

Product Version: 1.0.0

PRD Revision: 2.0

Status: Ready for Owner Review.