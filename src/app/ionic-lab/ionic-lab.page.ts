import { CommonModule } from '@angular/common';
import type { AfterViewInit, OnDestroy } from '@angular/core';
import { ApplicationRef, Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import type { Gesture, InfiniteScrollCustomEvent, RefresherCustomEvent, ReorderEndCustomEvent } from '@ionic/angular';
import {
  ActionSheetController,
  AlertController,
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonModal,
  IonNote,
  IonRefresher,
  IonRefresherContent,
  IonReorder,
  IonReorderGroup,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTitle,
  IonToolbar,
  LoadingController,
  Platform,
  ToastController,
  createAnimation,
  createGesture,
  getPlatforms,
  isPlatform,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  checkmarkCircle,
  closeCircle,
  colorPaletteOutline,
  copyOutline,
  downloadOutline,
  flaskOutline,
  hourglassOutline,
  refreshOutline,
} from 'ionicons/icons';

import { Data } from '../data';

import type { LabMetrics, WebApiCheck } from './lab-analysis';
import { EMPTY_METRICS, analysisToMarkdown, averageLatency, buildAnalysis } from './lab-analysis';

type LabSegment = 'komponen' | 'platform' | 'performa' | 'analisis';

const LAB_KEY = 'erp-tasks.ionic-lab';
const PRIMARY_COLORS = ['#4c8dff', '#2dd36f', '#eb445a', '#5260ff', '#ffc409'];

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function loadMetrics(): LabMetrics {
  try {
    const raw = localStorage.getItem(LAB_KEY);
    return raw ? { ...EMPTY_METRICS, ...(JSON.parse(raw) as Partial<LabMetrics>) } : { ...EMPTY_METRICS };
  } catch {
    return { ...EMPTY_METRICS };
  }
}

@Component({
  selector: 'app-ionic-lab',
  templateUrl: './ionic-lab.page.html',
  styleUrls: ['./ionic-lab.page.scss'],
  imports: [
    CommonModule,
    IonBackButton,
    IonBadge,
    IonButton,
    IonButtons,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonModal,
    IonNote,
    IonRefresher,
    IonRefresherContent,
    IonReorder,
    IonReorderGroup,
    IonSegment,
    IonSegmentButton,
    IonSpinner,
    IonTitle,
    IonToolbar,
  ],
})
export class IonicLabPage implements AfterViewInit, OnDestroy {
  @ViewChild('swipeCard', { read: ElementRef }) swipeCard?: ElementRef<HTMLElement>;
  @ViewChild('animBox') animBox?: ElementRef<HTMLElement>;
  @ViewChild('benchHost') benchHost?: ElementRef<HTMLElement>;

  readonly segment = signal<LabSegment>('komponen');
  readonly metrics = signal<LabMetrics>(loadMetrics());
  readonly analysis = computed(() => buildAnalysis(this.metrics()));
  readonly pros = computed(() => this.analysis().filter((p) => p.kind === 'kelebihan'));
  readonly cons = computed(() => this.analysis().filter((p) => p.kind === 'kekurangan'));
  readonly testedCount = computed(() => this.analysis().filter((p) => p.status !== 'belum-diuji').length);
  readonly avgOverlay = computed(() => averageLatency(this.metrics().overlayLatencyMs));
  readonly overlayEntries = computed(() => Object.entries(this.metrics().overlayLatencyMs));

  // Komponen
  readonly reorderList = signal<string[]>([]);
  readonly swipeStatus = signal('Geser kartu ke kiri/kanan');
  readonly primaryIndex = signal(0);
  readonly sheetOpen = signal(false);
  private sheetStartedAt = 0;
  private gesture?: Gesture;

  // Platform
  readonly screen = signal({ width: 0, height: 0, landscape: false });
  readonly apiResult = signal('');

  // Performa
  readonly benchKind = signal<'ion' | 'html'>('ion');
  readonly benchItems = signal<number[]>([]);
  readonly benchRunning = signal(false);
  readonly fpsRunning = signal(false);
  readonly infiniteItems = signal<number[]>(Array.from({ length: 25 }, (_, i) => i + 1));
  readonly infiniteDone = computed(() => this.infiniteItems().length >= 200);

  readonly data = inject(Data);
  private readonly platform = inject(Platform);
  private readonly appRef = inject(ApplicationRef);
  private readonly alertCtrl = inject(AlertController);
  private readonly toastCtrl = inject(ToastController);
  private readonly actionSheetCtrl = inject(ActionSheetController);
  private readonly loadingCtrl = inject(LoadingController);

  constructor() {
    addIcons({
      checkmarkCircle,
      closeCircle,
      colorPaletteOutline,
      copyOutline,
      downloadOutline,
      flaskOutline,
      hourglassOutline,
      refreshOutline,
    });
    const names = this.data.tasks().map((t) => t.mataKuliah);
    this.reorderList.set(
      names.length
        ? names.slice(0, 8)
        : ['Kerjakan laporan', 'Revisi desain klien', 'Belajar Ionic', 'Siapkan materi ajar'],
    );
    this.collectPlatformInfo();
  }

  ngAfterViewInit(): void {
    this.setupSwipeGesture();
    // tunggu render pertama selesai agar elemen ion-* sudah ada di DOM
    setTimeout(() => this.collectPerformance(), 300);
  }

  ngOnDestroy(): void {
    this.gesture?.destroy();
    document.documentElement.style.removeProperty('--ion-color-primary');
  }

  private patch(p: Partial<LabMetrics>): void {
    this.metrics.update((m) => ({ ...m, ...p }));
    try {
      localStorage.setItem(LAB_KEY, JSON.stringify(this.metrics()));
    } catch {
      // abaikan error storage
    }
  }

  resetMetrics(): void {
    this.metrics.set({ ...EMPTY_METRICS });
    localStorage.removeItem(LAB_KEY);
    this.collectPlatformInfo();
    this.collectPerformance();
  }

  // ================= Komponen: overlay =================

  private recordLatency(name: string, startedAt: number): void {
    const ms = performance.now() - startedAt;
    this.patch({ overlayLatencyMs: { ...this.metrics().overlayLatencyMs, [name]: ms } });
  }

  async showAlert(): Promise<void> {
    const t0 = performance.now();
    const alert = await this.alertCtrl.create({
      header: 'Alert Ionic',
      message: 'Dialog konfirmasi bawaan, mengikuti gaya iOS/MD otomatis.',
      buttons: ['OK'],
    });
    await alert.present();
    this.recordLatency('alert', t0);
  }

  async showToast(): Promise<void> {
    const t0 = performance.now();
    const toast = await this.toastCtrl.create({ message: 'Toast tampil!', duration: 1500, position: 'bottom' });
    await toast.present();
    this.recordLatency('toast', t0);
  }

  async showActionSheet(): Promise<void> {
    const t0 = performance.now();
    const sheet = await this.actionSheetCtrl.create({
      header: 'Aksi Tugas',
      buttons: [
        { text: 'Tandai selesai', icon: 'checkmark-circle' },
        { text: 'Hapus', role: 'destructive', icon: 'close-circle' },
        { text: 'Batal', role: 'cancel' },
      ],
    });
    await sheet.present();
    this.recordLatency('action-sheet', t0);
  }

  async showLoading(): Promise<void> {
    const t0 = performance.now();
    const loading = await this.loadingCtrl.create({ message: 'Memuat data...', duration: 1200 });
    await loading.present();
    this.recordLatency('loading', t0);
  }

  openSheet(): void {
    this.sheetStartedAt = performance.now();
    this.sheetOpen.set(true);
  }

  onSheetPresented(): void {
    this.recordLatency('sheet-modal', this.sheetStartedAt);
  }

  // ================= Komponen: gestur =================

  handleRefresh(event: RefresherCustomEvent): void {
    this.collectPlatformInfo();
    this.collectPerformance();
    this.patch({ refresherTested: true });
    setTimeout(() => event.target.complete(), 600);
  }

  handleReorder(event: ReorderEndCustomEvent): void {
    const list = [...this.reorderList()];
    const [moved] = list.splice(event.detail.from, 1);
    list.splice(event.detail.to, 0, moved);
    this.reorderList.set(list);
    event.detail.complete();
    this.patch({ reorderTested: true });
  }

  private setupSwipeGesture(): void {
    const el = this.swipeCard?.nativeElement;
    if (!el) return;
    this.gesture = createGesture({
      el,
      gestureName: 'lab-swipe',
      threshold: 5,
      onMove: (detail) => {
        el.style.transform = `translateX(${detail.deltaX}px) rotate(${detail.deltaX / 20}deg)`;
      },
      onEnd: (detail) => {
        const passed = Math.abs(detail.deltaX) > 120;
        this.swipeStatus.set(
          passed
            ? `Digeser ke ${detail.deltaX > 0 ? 'kanan ✓ (selesai)' : 'kiri ✗ (tunda)'}`
            : 'Kurang jauh, coba lagi',
        );
        if (passed) this.patch({ gestureTested: true });
        createAnimation()
          .addElement(el)
          .duration(250)
          .easing('ease-out')
          .fromTo('transform', el.style.transform || 'translateX(0)', 'translateX(0) rotate(0deg)')
          .play()
          .then(() => (el.style.transform = ''));
      },
    });
    this.gesture.enable(true);
  }

  cyclePrimaryColor(): void {
    const next = (this.primaryIndex() + 1) % PRIMARY_COLORS.length;
    this.primaryIndex.set(next);
    document.documentElement.style.setProperty('--ion-color-primary', PRIMARY_COLORS[next]);
  }

  get primaryColor(): string {
    return PRIMARY_COLORS[this.primaryIndex()];
  }

  // ================= Platform & Native =================

  collectPlatformInfo(): void {
    const nav = navigator as Navigator & Record<string, unknown>;
    const webApis: WebApiCheck[] = [
      { key: 'vibrate', label: 'Getar (Haptics)', supported: 'vibrate' in nav, capacitorPlugin: '@capacitor/haptics' },
      { key: 'share', label: 'Share sheet', supported: 'share' in nav, capacitorPlugin: '@capacitor/share' },
      { key: 'clipboard', label: 'Clipboard', supported: !!nav.clipboard, capacitorPlugin: '@capacitor/clipboard' },
      {
        key: 'geolocation',
        label: 'Lokasi (GPS)',
        supported: 'geolocation' in nav,
        capacitorPlugin: '@capacitor/geolocation',
      },
      {
        key: 'notification',
        label: 'Notifikasi',
        supported: 'Notification' in window,
        capacitorPlugin: '@capacitor/local-notifications',
      },
      {
        key: 'camera',
        label: 'Kamera',
        supported: !!nav.mediaDevices?.getUserMedia,
        capacitorPlugin: '@capacitor/camera',
      },
      {
        key: 'serviceWorker',
        label: 'Service Worker (offline/PWA)',
        supported: 'serviceWorker' in nav,
        capacitorPlugin: '— (bawaan web)',
      },
      { key: 'battery', label: 'Status baterai', supported: 'getBattery' in nav, capacitorPlugin: '@capacitor/device' },
      {
        key: 'bluetooth',
        label: 'Bluetooth',
        supported: 'bluetooth' in nav,
        capacitorPlugin: '@capacitor-community/bluetooth-le',
      },
      { key: 'nfc', label: 'NFC', supported: 'NDEFReader' in window, capacitorPlugin: 'plugin komunitas NFC' },
      {
        key: 'contacts',
        label: 'Kontak',
        supported: 'contacts' in nav,
        capacitorPlugin: '@capacitor-community/contacts',
      },
      {
        key: 'biometric',
        label: 'Biometrik (WebAuthn)',
        supported: 'PublicKeyCredential' in window,
        capacitorPlugin: 'plugin biometrik komunitas',
      },
    ];
    this.screen.set({
      width: this.platform.width(),
      height: this.platform.height(),
      landscape: this.platform.isLandscape(),
    });
    this.patch({
      platforms: getPlatforms(),
      mode: document.documentElement.getAttribute('mode') ?? 'md',
      isNative: isPlatform('capacitor') || isPlatform('cordova'),
      webApis,
    });
  }

  switchMode(mode: 'ios' | 'md'): void {
    const url = new URL(window.location.href);
    url.searchParams.set('ionic:mode', mode);
    window.location.href = url.toString();
  }

  async tryApi(key: string): Promise<void> {
    try {
      switch (key) {
        case 'vibrate':
          this.apiResult.set(
            navigator.vibrate?.(200)
              ? 'Perangkat bergetar 200 ms.'
              : 'Vibrate ditolak/tidak didukung (umum di desktop & iOS Safari).',
          );
          break;
        case 'share':
          await navigator.share({ title: 'Mini ERP', text: 'Uji Web Share API dari Ionic Lab' });
          this.apiResult.set('Share sheet berhasil dibuka.');
          break;
        case 'clipboard':
          await navigator.clipboard.writeText('Disalin dari Ionic Lab');
          this.apiResult.set('Teks berhasil disalin ke clipboard.');
          break;
        case 'geolocation':
          this.apiResult.set('Meminta lokasi...');
          navigator.geolocation.getCurrentPosition(
            (pos) =>
              this.apiResult.set(
                `Lokasi: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)} (±${pos.coords.accuracy.toFixed(0)} m)`,
              ),
            (err) => this.apiResult.set(`Gagal ambil lokasi: ${err.message}`),
            { timeout: 8000 },
          );
          break;
        default:
          this.apiResult.set('Belum ada demo untuk API ini.');
      }
    } catch (err) {
      this.apiResult.set(`Gagal: ${(err as Error).message}`);
    }
  }

  // ================= Performa =================

  collectPerformance(): void {
    const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const scripts = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(
      (r) => r.initiatorType === 'script' || /\.m?js(\?|$)/.test(r.name),
    );
    const bytes = scripts.reduce((sum, r) => sum + (r.transferSize || r.encodedBodySize || r.decodedBodySize || 0), 0);
    const ionEls = [...document.querySelectorAll('*')].filter((el) => el.tagName.startsWith('ION-'));
    let storageBytes = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('erp-tasks.')) storageBytes += (key.length + (localStorage.getItem(key)?.length ?? 0)) * 2;
    }
    this.patch({
      jsFiles: scripts.length,
      jsTransferKb: bytes / 1024,
      domContentLoadedMs: navEntry ? navEntry.domContentLoadedEventEnd : null,
      ionElementsOnPage: ionEls.length,
      ionTagTypesOnPage: new Set(ionEls.map((el) => el.tagName)).size,
      storageUsedKb: storageBytes / 1024,
    });
  }

  get jsHeapMb(): number | null {
    const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
    return mem ? mem.usedJSHeapSize / 1024 / 1024 : null;
  }

  async runRenderBench(count: number): Promise<void> {
    if (this.benchRunning()) return;
    this.benchRunning.set(true);
    try {
      // pemanasan agar definisi custom element sudah dimuat sebelum diukur
      await this.measureRender('ion', 20);
      const ionMs = await this.measureRender('ion', count);
      const htmlMs = await this.measureRender('html', count);
      this.patch({ renderBench: { count, ionMs, htmlMs } });
    } finally {
      this.benchItems.set([]);
      this.benchRunning.set(false);
    }
  }

  private async measureRender(kind: 'ion' | 'html', count: number): Promise<number> {
    this.benchItems.set([]);
    this.appRef.tick();
    await nextFrame();
    this.benchKind.set(kind);
    const t0 = performance.now();
    this.benchItems.set(Array.from({ length: count }, (_, i) => i));
    this.appRef.tick();
    if (kind === 'ion') {
      const els = this.benchHost?.nativeElement.querySelectorAll('ion-item') ?? [];
      await Promise.all(
        [...els].map((el) => (el as unknown as { componentOnReady?: () => Promise<unknown> }).componentOnReady?.()),
      );
    }
    await nextFrame();
    return performance.now() - t0;
  }

  async runFpsTest(): Promise<void> {
    const box = this.animBox?.nativeElement;
    if (!box || this.fpsRunning()) return;
    this.fpsRunning.set(true);
    const animation = createAnimation()
      .addElement(box)
      .duration(1000)
      .iterations(2)
      .keyframes([
        { offset: 0, transform: 'translateX(0) scale(1)' },
        { offset: 0.5, transform: 'translateX(180px) scale(1.2) rotate(180deg)' },
        { offset: 1, transform: 'translateX(0) scale(1) rotate(360deg)' },
      ]);
    let frames = 0;
    let running = true;
    const count = () => {
      frames++;
      if (running) requestAnimationFrame(count);
    };
    const t0 = performance.now();
    requestAnimationFrame(count);
    await animation.play();
    running = false;
    const seconds = (performance.now() - t0) / 1000;
    this.patch({ fps: frames / seconds });
    this.fpsRunning.set(false);
  }

  loadMore(event: InfiniteScrollCustomEvent): void {
    setTimeout(() => {
      const current = this.infiniteItems();
      const next = Array.from({ length: 25 }, (_, i) => current.length + i + 1);
      this.infiniteItems.set([...current, ...next]);
      event.target.complete();
    }, 400);
  }

  // ================= Analisis =================

  statusColor(status: string): string {
    return status === 'terbukti' ? 'success' : status === 'tidak-terbukti' ? 'medium' : 'warning';
  }

  statusIcon(status: string): string {
    return status === 'terbukti'
      ? 'checkmark-circle'
      : status === 'tidak-terbukti'
        ? 'close-circle'
        : 'hourglass-outline';
  }

  async copyReport(): Promise<void> {
    const md = analysisToMarkdown(this.analysis(), this.metrics());
    try {
      await navigator.clipboard.writeText(md);
      await this.notify('Laporan Markdown disalin ke clipboard.');
    } catch {
      await this.notify('Clipboard tidak tersedia, gunakan tombol Unduh.');
    }
  }

  downloadReport(): void {
    const md = analysisToMarkdown(this.analysis(), this.metrics());
    const url = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'analisis-ionic.md';
    a.click();
    URL.revokeObjectURL(url);
  }

  private async notify(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({ message, duration: 1800 });
    await toast.present();
  }
}
