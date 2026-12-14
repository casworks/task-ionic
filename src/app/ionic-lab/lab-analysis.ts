/**
 * Pure analysis logic for the "Lab Ionic" page: turns measurements gathered at runtime
 * into a list of Ionic strengths (kelebihan) and weaknesses (kekurangan), each backed by
 * evidence when the related experiment has been run.
 */

export interface WebApiCheck {
  key: string;
  label: string;
  supported: boolean;
  /** Plugin Capacitor yang dibutuhkan agar fitur ini berjalan native di Android/iOS. */
  capacitorPlugin: string;
}

export interface RenderBench {
  count: number;
  ionMs: number;
  htmlMs: number;
}

export interface LabMetrics {
  /** Waktu (ms) dari pemanggilan sampai overlay selesai tampil, per jenis overlay. */
  overlayLatencyMs: Record<string, number>;
  renderBench: RenderBench | null;
  fps: number | null;
  gestureTested: boolean;
  reorderTested: boolean;
  refresherTested: boolean;
  platforms: string[];
  mode: string;
  isNative: boolean;
  webApis: WebApiCheck[];
  jsFiles: number | null;
  jsTransferKb: number | null;
  domContentLoadedMs: number | null;
  ionElementsOnPage: number | null;
  ionTagTypesOnPage: number | null;
  storageUsedKb: number | null;
}

export const EMPTY_METRICS: LabMetrics = {
  overlayLatencyMs: {},
  renderBench: null,
  fps: null,
  gestureTested: false,
  reorderTested: false,
  refresherTested: false,
  platforms: [],
  mode: '',
  isNative: false,
  webApis: [],
  jsFiles: null,
  jsTransferKb: null,
  domContentLoadedMs: null,
  ionElementsOnPage: null,
  ionTagTypesOnPage: null,
  storageUsedKb: null,
};

export type PointStatus = 'terbukti' | 'tidak-terbukti' | 'belum-diuji';

export interface AnalysisPoint {
  kind: 'kelebihan' | 'kekurangan';
  title: string;
  detail: string;
  evidence: string;
  status: PointStatus;
}

/** Thresholds used to decide whether a measurement supports a claim. */
export const THRESHOLDS = {
  /** Overlay dianggap responsif bila rata-rata tampil di bawah angka ini (ms). */
  overlayFastMs: 400,
  /** Animasi dianggap mulus bila FPS rata-rata minimal segini. */
  smoothFps: 50,
  /** Overhead Web Components dianggap signifikan bila ion-item lebih lambat dari rasio ini terhadap HTML biasa. */
  overheadRatio: 1.5,
  /** Render daftar dianggap berat (perlu virtual scroll) bila melewati angka ini (ms). */
  heavyListMs: 100,
  /** Ukuran JS awal dianggap besar bila melebihi angka ini (KB). */
  bigBundleKb: 500,
} as const;

const fmtMs = (ms: number) => `${ms.toFixed(1)} ms`;

export function averageLatency(latency: Record<string, number>): number | null {
  const values = Object.values(latency);
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function buildAnalysis(m: LabMetrics): AnalysisPoint[] {
  const points: AnalysisPoint[] = [];
  const avgOverlay = averageLatency(m.overlayLatencyMs);
  const overlayCount = Object.keys(m.overlayLatencyMs).length;
  const supportedApis = m.webApis.filter((a) => a.supported);
  const unsupportedApis = m.webApis.filter((a) => !a.supported);

  // ---------- Kelebihan ----------

  points.push({
    kind: 'kelebihan',
    title: 'Satu codebase, tampilan adaptif per platform',
    detail:
      'Komponen yang sama otomatis memakai gaya iOS atau Material Design (mode "ios"/"md") sesuai platform, tanpa menulis ulang UI.',
    evidence: m.mode
      ? `Mode aktif: "${m.mode}", platform terdeteksi: ${m.platforms.join(', ') || '-'}.`
      : 'Buka tab Platform untuk mendeteksi mode & platform.',
    status: m.mode ? 'terbukti' : 'belum-diuji',
  });

  points.push({
    kind: 'kelebihan',
    title: 'Komponen UI siap pakai yang lengkap',
    detail:
      'Lebih dari 80 komponen (list, sliding item, segment, modal, refresher, reorder, FAB, datetime, dst.) langsung dapat dipakai dengan aksesibilitas & tema bawaan.',
    evidence:
      m.ionElementsOnPage !== null
        ? `${m.ionElementsOnPage} elemen Ionic dari ${m.ionTagTypesOnPage} jenis komponen sedang dipakai di halaman ini tanpa CSS kustom tambahan.`
        : 'Jalankan "Ukur Ulang" di tab Performa.',
    status: m.ionElementsOnPage !== null ? 'terbukti' : 'belum-diuji',
  });

  points.push({
    kind: 'kelebihan',
    title: 'Overlay & interaksi mobile bawaan yang responsif',
    detail:
      'Alert, toast, action sheet, loading, dan sheet modal dengan breakpoint tersedia via controller atau komponen inline.',
    evidence:
      avgOverlay !== null
        ? `Rata-rata ${fmtMs(avgOverlay)} untuk tampil (${overlayCount} jenis overlay diuji, ambang ${THRESHOLDS.overlayFastMs} ms).`
        : 'Coba overlay di tab Komponen.',
    status:
      avgOverlay === null ? 'belum-diuji' : avgOverlay <= THRESHOLDS.overlayFastMs ? 'terbukti' : 'tidak-terbukti',
  });

  const gestureCount = [m.gestureTested, m.reorderTested, m.refresherTested].filter(Boolean).length;
  points.push({
    kind: 'kelebihan',
    title: 'Gestur & animasi bergaya native',
    detail:
      'Pull-to-refresh, drag-to-reorder, swipe item, serta API createGesture/createAnimation berbasis Web Animations API.',
    evidence:
      m.fps !== null
        ? `Animasi berjalan ${m.fps.toFixed(0)} FPS (ambang ${THRESHOLDS.smoothFps}); ${gestureCount}/3 demo gestur sudah dicoba.`
        : `${gestureCount}/3 demo gestur sudah dicoba; FPS belum diukur.`,
    status: m.fps === null ? 'belum-diuji' : m.fps >= THRESHOLDS.smoothFps ? 'terbukti' : 'tidak-terbukti',
  });

  points.push({
    kind: 'kelebihan',
    title: 'Berbasis standar web: jalan di browser/PWA tanpa instalasi',
    detail: 'Aplikasi yang sama berjalan sebagai web/PWA, dan bisa dibungkus Capacitor menjadi APK/IPA.',
    evidence: m.webApis.length
      ? `${supportedApis.length}/${m.webApis.length} Web API perangkat tersedia langsung di browser ini.`
      : 'Buka tab Platform untuk memeriksa Web API.',
    status: m.webApis.length ? (supportedApis.length > 0 ? 'terbukti' : 'tidak-terbukti') : 'belum-diuji',
  });

  points.push({
    kind: 'kelebihan',
    title: 'Theming mudah lewat CSS variables & dark mode',
    detail:
      'Warna, spacing, dan palette gelap diatur lewat variabel --ion-*; aplikasi ini sudah memakai mode Terang/Gelap/Sistem.',
    evidence: 'Dibuktikan oleh demo ganti warna primer di tab Komponen dan pengaturan tema aplikasi.',
    status: 'terbukti',
  });

  points.push({
    kind: 'kelebihan',
    title: 'Integrasi erat dengan Angular',
    detail:
      'Routing dengan animasi transisi halaman (IonicRouteStrategy), lazy loading per halaman, standalone component, dan signals berjalan langsung.',
    evidence: 'Seluruh halaman aplikasi ini dimuat lazy lewat loadComponent dan state memakai signals.',
    status: 'terbukti',
  });

  // ---------- Kekurangan ----------

  const bench = m.renderBench;
  const ratio = bench && bench.htmlMs > 0 ? bench.ionMs / bench.htmlMs : null;
  points.push({
    kind: 'kekurangan',
    title: 'Overhead Web Components dibanding HTML biasa',
    detail:
      'Setiap komponen Ionic adalah custom element dengan Shadow DOM dan proses hydration, sehingga lebih berat dari elemen HTML polos.',
    evidence:
      bench && ratio !== null
        ? `${bench.count} item: ion-item ${fmtMs(bench.ionMs)} vs <div> ${fmtMs(bench.htmlMs)} (≈${ratio.toFixed(1)}× lebih lambat).`
        : 'Jalankan benchmark render di tab Performa.',
    status: ratio === null ? 'belum-diuji' : ratio >= THRESHOLDS.overheadRatio ? 'terbukti' : 'tidak-terbukti',
  });

  points.push({
    kind: 'kekurangan',
    title: 'Tidak ada virtual scroll bawaan untuk daftar besar',
    detail:
      'ion-virtual-scroll sudah dihapus; daftar ribuan item harus memakai infinite scroll (seperti demo) atau Angular CDK Virtual Scroll.',
    evidence: bench
      ? `Render ${bench.count} ion-item butuh ${fmtMs(bench.ionMs)} (ambang berat ${THRESHOLDS.heavyListMs} ms).`
      : 'Jalankan benchmark render dengan 1000+ item.',
    status: !bench ? 'belum-diuji' : bench.ionMs >= THRESHOLDS.heavyListMs ? 'terbukti' : 'tidak-terbukti',
  });

  points.push({
    kind: 'kekurangan',
    title: 'Fitur native bergantung pada Capacitor & plugin',
    detail:
      'Ionic hanya lapisan UI. Kamera, haptics, notifikasi lokal terjadwal, dsb. butuh plugin Capacitor; di web, dukungan bergantung browser.',
    evidence: m.webApis.length
      ? `Berjalan ${m.isNative ? 'native' : 'di web (tanpa Capacitor)'}; ${unsupportedApis.length} API tidak tersedia: ${
          unsupportedApis.map((a) => a.label).join(', ') || '-'
        }.`
      : 'Buka tab Platform untuk memeriksa Web API.',
    status: m.webApis.length
      ? unsupportedApis.length > 0 || !m.isNative
        ? 'terbukti'
        : 'tidak-terbukti'
      : 'belum-diuji',
  });

  points.push({
    kind: 'kekurangan',
    title: 'Ukuran bundle JavaScript cukup besar',
    detail: 'Runtime Stencil + komponen + Angular menambah ukuran unduhan awal dibanding aplikasi web ringan.',
    evidence:
      m.jsTransferKb !== null
        ? `${m.jsFiles} file JS dimuat, total ≈${m.jsTransferKb.toFixed(0)} KB (ambang ${THRESHOLDS.bigBundleKb} KB; build dev lebih besar dari build prod).`
        : 'Jalankan "Ukur Ulang" di tab Performa.',
    status:
      m.jsTransferKb === null
        ? 'belum-diuji'
        : m.jsTransferKb >= THRESHOLDS.bigBundleKb
          ? 'terbukti'
          : 'tidak-terbukti',
  });

  points.push({
    kind: 'kekurangan',
    title: 'Performa WebView, bukan UI native',
    detail:
      'UI dirender oleh WebView; di perangkat kelas bawah animasi & scroll bisa tersendat dibanding Flutter/Native.',
    evidence:
      m.fps !== null
        ? `Animasi terukur ${m.fps.toFixed(0)} FPS di perangkat ini.`
        : 'Jalankan tes FPS di tab Performa.',
    status: m.fps === null ? 'belum-diuji' : m.fps < THRESHOLDS.smoothFps ? 'terbukti' : 'tidak-terbukti',
  });

  points.push({
    kind: 'kekurangan',
    title: 'Kustomisasi CSS dibatasi Shadow DOM',
    detail:
      'Elemen internal komponen tidak bisa ditarget CSS biasa; hanya lewat CSS variables atau ::part yang disediakan.',
    evidence: 'Lihat demo "Shadow DOM" di tab Komponen: selector biasa gagal, ::part berhasil.',
    status: 'terbukti',
  });

  points.push({
    kind: 'kekurangan',
    title: 'API berubah antar versi major',
    detail:
      'Contoh: ion-virtual-scroll dihapus, ion-slides diganti Swiper, event ionItemReorder dideprecate dan diganti ionReorderEnd, sehingga upgrade butuh migrasi.',
    evidence: 'Demo reorder di halaman ini sudah memakai ionReorderEnd (API baru Ionic 8.6+/9).',
    status: 'terbukti',
  });

  return points;
}

export function analysisToMarkdown(points: AnalysisPoint[], m: LabMetrics, generatedAt = new Date()): string {
  const statusLabel: Record<PointStatus, string> = {
    terbukti: '✅ terbukti',
    'tidak-terbukti': '❌ tidak terbukti',
    'belum-diuji': '⏳ belum diuji',
  };
  const section = (kind: AnalysisPoint['kind']) =>
    points
      .filter((p) => p.kind === kind)
      .map((p, i) => `${i + 1}. **${p.title}** (${statusLabel[p.status]})\n   - ${p.detail}\n   - Bukti: ${p.evidence}`)
      .join('\n');

  return [
    '# Analisis Framework Ionic: Mini ERP Tugas & Freelance',
    '',
    `Dibuat: ${generatedAt.toLocaleString('id-ID')}  `,
    `Mode: ${m.mode || '-'} · Platform: ${m.platforms.join(', ') || '-'}`,
    '',
    '## Kelebihan',
    section('kelebihan'),
    '',
    '## Kekurangan',
    section('kekurangan'),
    '',
  ].join('\n');
}
