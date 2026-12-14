# Flowchart ERP-TASK (Ionic + Angular)

Mini ERP untuk mengelola **tugas kuliah**, **proyek freelance / side hustle**, **jadwal kelas berulang**, dan **kalender**.
UI dibangun dengan **Ionic 9** (Web Components), logika dengan **Angular 22** (standalone component + signals), dan
data disimpan lokal di **localStorage** (tanpa backend).

Diagram di bawah memakai [Mermaid](https://mermaid.js.org/) dan otomatis tampil sebagai gambar di GitHub.

---

## 1. Alur Utama Aplikasi

```mermaid
flowchart TD
    A([Mulai: buka aplikasi]) --> B["main.ts: bootstrapApplication<br/>provideIonicAngular + IonicRouteStrategy"]
    B --> C["Data service memuat data<br/>dari localStorage"]
    C --> D{"Tema di pengaturan?"}
    D -- Gelap --> D1[Pasang palette gelap]
    D -- Terang --> D2[Palette terang]
    D -- Sistem --> D3{"prefers-color-scheme: dark?"}
    D3 -- Ya --> D1
    D3 -- Tidak --> D2
    D1 --> E
    D2 --> E
    E{"Notifikasi aktif &<br/>izin browser diberikan?"}
    E -- Ya --> E1["Kirim notifikasi:<br/>deadline mendekat & kelas ≤ 30 menit lagi"]
    E -- Tidak --> F
    E1 --> F
    F["Halaman Home<br/>ringkasan kelas hari ini & deadline 3 hari"] --> G{Pilih menu}
    G --> M1[Tugas Kuliah]
    G --> M2[Side Hustle / Freelance]
    G --> M3[Kalender]
    G --> M4[Jadwal Kelas Berulang]
    G --> M5[Analisis Produktivitas]
    G --> M6[Lab Ionic]
    G --> M7[Pengaturan]
    M1 & M2 & M3 & M4 & M5 & M6 & M7 -.->|"ion-back-button /<br/>gesture kembali"| F
```

---

## 2. Tugas Kuliah

```mermaid
flowchart TD
    A([Buka Tugas Kuliah]) --> B["Tampilkan daftar tugas<br/>filter: kata kunci, status, kategori, tag<br/>urut: deadline, prioritas, matkul, status"]
    B --> C{Aksi pengguna}

    C -- Tambah --> T1["Isi form: mata kuliah, deskripsi,<br/>deadline, prioritas, kategori, tag"]
    T1 --> T2{"Mata kuliah & deadline<br/>terisi?"}
    T2 -- Tidak --> T1
    T2 -- Ya --> T3["Simpan tugas baru<br/>status = belum"]

    C -- Ubah status --> S1["belum → proses → selesai"]
    C -- Catat waktu --> W1["Tambah menit pengerjaan"]
    C -- Lampiran --> L1["Tambah / hapus link lampiran"]
    C -- Ekspor --> X1["Unduh file .ics<br/>untuk kalender lain"]
    C -- "Hapus (swipe)" --> H1["Hapus tugas"]

    T3 & S1 & W1 & L1 & H1 --> P[("Simpan ke localStorage")]
    P --> R["Signal berubah:<br/>UI, Home, Kalender, Analisis ikut diperbarui"]
    X1 --> B
    R --> B
```

---

## 3. Side Hustle / Freelance

```mermaid
flowchart TD
    A([Buka Side Hustle]) --> B["Daftar proyek<br/>filter & urut: tanggal, prioritas, fee, nama"]
    B --> C{Aksi pengguna}
    C -- Tambah --> T1["Isi form: nama, klien, deskripsi,<br/>fee, prioritas, kategori, tag"]
    T1 --> T2{"Nama & fee terisi?"}
    T2 -- Tidak --> T1
    T2 -- Ya --> T3["Simpan proyek<br/>status = mulai"]
    C -- Ubah status --> S0
    C -- "Catat waktu / lampiran / hapus" --> U1[Perbarui proyek]

    subgraph S0 [Siklus status proyek]
        direction LR
        s1[mulai] --> s2[proses] --> s3[selesai] --> s4[dibayar]
    end

    s4 --> I["Fee masuk total pendapatan<br/>& pendapatan per bulan"]
    T3 & S0 & U1 --> P[("Simpan ke localStorage")]
    P --> B
```

---

## 4. Jadwal Kelas Berulang & Kalender

```mermaid
flowchart TD
    A([Buka Jadwal Kelas]) --> B["Isi form: mata kuliah, peran belajar/mengajar,<br/>tanggal mulai, jam, lokasi, warna, total pertemuan"]
    B --> C{"Data lengkap &<br/>total pertemuan ≥ 1?"}
    C -- Tidak --> B
    C -- Ya --> D["Hari diturunkan dari tanggal mulai<br/>simpan kelas aktif"]
    D --> P[("localStorage")]
    D --> E{Aksi lanjutan}
    E -- "Aktif/nonaktif" --> D2[Toggle tanpa menghapus riwayat]
    E -- Ekspor --> D3["Unduh .ics berulang<br/>RRULE WEEKLY, COUNT = total pertemuan"]
    E -- Hapus --> D4[Hapus kelas]

    K([Buka Kalender]) --> K1["Grid bulan<br/>‹ bulan lalu · hari ini · bulan depan ›"]
    K1 --> K2[Pilih tanggal]
    K2 --> K3{"Untuk tiap kelas aktif:<br/>hari cocok & pertemuan ke-n ≤ total?"}
    K3 -- Ya --> K4["Event kelas<br/>Pertemuan n/total"]
    K3 -- Tidak --> K5[Lewati]
    K2 --> K6["Deadline tugas<br/>pada tanggal itu"]
    K4 & K6 --> K7["Daftar event diurutkan per jam"]
```

---

## 5. Analisis Produktivitas

```mermaid
flowchart LR
    T[(Tugas)] --> A1["Tugas selesai vs belum<br/>rasio penyelesaian"]
    T --> A2["Mata kuliah tersibuk<br/>(menit tercatat)"]
    P[(Proyek)] --> A3["Total pendapatan<br/>(status dibayar)"]
    P --> A4["Pendapatan per bulan"]
    P --> A5["Proyek tersibuk"]
    A1 & A2 & A3 & A4 & A5 --> V["Halaman Analisis<br/>progress bar & daftar peringkat"]
```

---

## 6. Lab Ionic: Analisis Kelebihan & Kekurangan Framework

```mermaid
flowchart TD
    A([Buka Lab Ionic]) --> B["Kumpulkan info platform & metrik muat<br/>mode iOS/MD, Web API, ukuran JS"]
    B --> C{Pilih tab}

    C -- Komponen --> K1["Alert · Toast · Action Sheet ·<br/>Loading · Sheet Modal"]
    K1 --> K2["Ukur waktu tampil overlay (ms)"]
    C -- Komponen --> K3["Swipe createGesture ·<br/>Drag reorder · Pull-to-refresh"]
    K3 --> K4[Tandai gestur sudah diuji]

    C -- Platform --> P1["Cek 12 Web API perangkat<br/>+ plugin Capacitor padanannya"]
    C -- Performa --> F1["Benchmark render<br/>ion-item vs div (200/1000/3000)"]
    C -- Performa --> F2["Tes FPS createAnimation"]

    K2 & K4 & P1 & F1 & F2 --> M[("Simpan metrik<br/>localStorage")]
    M --> N{"Bandingkan dengan ambang<br/>(FPS ≥ 50, rasio ≥ 1.5×, dll.)"}
    N --> R1["✅ terbukti"]
    N --> R2["❌ tidak terbukti"]
    N --> R3["⏳ belum diuji"]
    R1 & R2 & R3 --> O["Tab Analisis:<br/>7 kelebihan & 7 kekurangan + bukti"]
    O --> X["Salin / unduh laporan Markdown"]
```

---

## 7. Arsitektur Lapisan

```mermaid
flowchart TB
    subgraph UI ["Lapisan UI: Ionic 9 (Web Components)"]
        U1["ion-list · ion-item-sliding · ion-segment<br/>ion-modal · ion-refresher · ion-reorder · ion-fab"]
    end
    subgraph APP ["Lapisan Aplikasi: Angular 22"]
        R["Router + IonicRouteStrategy<br/>(lazy loadComponent per halaman)"]
        PG["Halaman standalone:<br/>Home, Tugas, Hustle, Kalender,<br/>Jadwal, Analisis, Pengaturan, Lab"]
        S["Data service (signals + computed)"]
        N["Notifications service"]
    end
    subgraph PL ["Platform / Browser"]
        LS[("localStorage")]
        NA["Notification API"]
        ICS[".ics export → Google/Outlook Calendar"]
    end
    UI <--> PG
    R --> PG
    PG --> S
    PG --> N
    S <--> LS
    N --> NA
    S --> ICS
```
