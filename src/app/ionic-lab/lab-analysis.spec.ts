import { EMPTY_METRICS, analysisToMarkdown, averageLatency, buildAnalysis, type LabMetrics } from './lab-analysis';

const find = (m: LabMetrics, title: string) => buildAnalysis(m).find((p) => p.title.startsWith(title))!;

describe('lab-analysis', () => {
  it('marks measurement-based points as untested when nothing was measured', () => {
    const points = buildAnalysis(EMPTY_METRICS);
    expect(points.some((p) => p.kind === 'kelebihan')).toBe(true);
    expect(points.some((p) => p.kind === 'kekurangan')).toBe(true);
    expect(find(EMPTY_METRICS, 'Overhead Web Components').status).toBe('belum-diuji');
    expect(find(EMPTY_METRICS, 'Gestur').status).toBe('belum-diuji');
  });

  it('confirms Web Component overhead when ion-item is much slower than plain HTML', () => {
    const m: LabMetrics = { ...EMPTY_METRICS, renderBench: { count: 1000, ionMs: 300, htmlMs: 40 } };
    expect(find(m, 'Overhead Web Components').status).toBe('terbukti');
    expect(find(m, 'Tidak ada virtual scroll').status).toBe('terbukti');
  });

  it('rejects overhead claim when ratio is small', () => {
    const m: LabMetrics = { ...EMPTY_METRICS, renderBench: { count: 200, ionMs: 22, htmlMs: 20 } };
    expect(find(m, 'Overhead Web Components').status).toBe('tidak-terbukti');
    expect(find(m, 'Tidak ada virtual scroll').status).toBe('tidak-terbukti');
  });

  it('uses FPS for both the animation strength and the WebView weakness', () => {
    const smooth: LabMetrics = { ...EMPTY_METRICS, fps: 60 };
    expect(find(smooth, 'Gestur').status).toBe('terbukti');
    expect(find(smooth, 'Performa WebView').status).toBe('tidak-terbukti');
    const janky: LabMetrics = { ...EMPTY_METRICS, fps: 30 };
    expect(find(janky, 'Gestur').status).toBe('tidak-terbukti');
    expect(find(janky, 'Performa WebView').status).toBe('terbukti');
  });

  it('averages overlay latency', () => {
    expect(averageLatency({})).toBeNull();
    expect(averageLatency({ alert: 100, toast: 200 })).toBe(150);
    const m: LabMetrics = { ...EMPTY_METRICS, overlayLatencyMs: { alert: 100, toast: 200 } };
    expect(find(m, 'Overlay').status).toBe('terbukti');
  });

  it('renders a markdown report with both sections', () => {
    const md = analysisToMarkdown(buildAnalysis(EMPTY_METRICS), EMPTY_METRICS, new Date(2026, 0, 1));
    expect(md).toContain('## Kelebihan');
    expect(md).toContain('## Kekurangan');
  });
});
