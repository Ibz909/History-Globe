import { mkdirSync, writeFileSync } from 'node:fs';
import { test, type Browser, type Page } from '@playwright/test';

/**
 * Performance baselines (Phase 10b). Measures, doesn't judge: no assertions, so a slow run never
 * fails CI by chance. Results go to `perf-results/<PERF_LABEL>.json` and are printed as tables.
 *
 * Page loads: a fresh browser context per run (empty HTTP cache), then a reload in the same
 * context (warm cache). Bytes are encoded body bytes as received, map tile and worker requests
 * included. Network speed is not simulated (CDP throttling misses the map's worker), so the bytes
 * stand in for slow connections; the phone profile slows the CPU 4×.
 */
const LABEL = process.env.PERF_LABEL ?? 'run';
const API = 'http://127.0.0.1:8000';

type Scenario = { name: string; path: string };
const SCENARIOS: Scenario[] = [
  { name: 'home', path: './' },
  { name: 'explorer (globe)', path: 'explore' },
  { name: 'explorer (flat)', path: 'explore?proj=flat' },
  { name: 'explorer + borders', path: 'explore?hist=1&event=Q83224' },
  { name: 'event page', path: 'events/Q83224' },
  { name: 'country page', path: 'countries/EGY' },
  { name: 'sources page', path: 'sources' },
];

const PROFILES = [
  { name: 'desktop', viewport: { width: 1280, height: 800 }, cpu: 1, runs: 5, mobile: false },
  {
    name: 'phone, CPU 4× slower',
    viewport: { width: 412, height: 915 },
    cpu: 4,
    runs: 3,
    mobile: true,
  },
] as const;

type Load = {
  bytes: Record<string, number>;
  total: number;
  requests: number;
  fcp: number;
  lcp: number;
  mapReady: number | null;
  tbt: number;
};

const results: Record<string, unknown> = { label: LABEL, date: new Date().toISOString() };

function kind(url: string, type: string): string {
  if (url.includes('/data/')) return 'data'; // the static export (ADR-042)
  if (url.includes('.pmtiles')) return url.includes('history') ? 'history tiles' : 'basemap tiles';
  if (url.endsWith('.pbf')) return 'glyphs';
  if (type === 'font') return 'fonts';
  if (type === 'script') return 'js';
  if (type === 'stylesheet') return 'css';
  if (type === 'image') return 'images';
  if (type === 'document') return 'html';
  return 'other';
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const pct = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)];
};
const kb = (n: number) => Math.round(n / 1024);

/** Installed before any page script: paint, LCP, long tasks and the first time a map is idle. */
function observe() {
  const w = window as unknown as { __perf: Record<string, number | null> };
  w.__perf = { fcp: 0, lcp: 0, tbt: 0, mapReady: null };
  new PerformanceObserver((list) => {
    for (const e of list.getEntries())
      if (e.name === 'first-contentful-paint') w.__perf.fcp = e.startTime;
  }).observe({ type: 'paint', buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) w.__perf.lcp = e.startTime;
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries())
      w.__perf.tbt = (w.__perf.tbt ?? 0) + Math.max(0, e.duration - 50);
  }).observe({ type: 'longtask', buffered: true });
  new MutationObserver((records) => {
    if (w.__perf.mapReady !== null) return;
    for (const r of records) {
      if (r.target instanceof Element && r.target.getAttribute('data-map-state') === 'idle') {
        w.__perf.mapReady = performance.now();
        return;
      }
    }
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-map-state'] });
}

async function load(page: Page, path: string, reload: boolean): Promise<Load> {
  const bytes: Record<string, number> = {};
  let requests = 0;
  const pending: Promise<void>[] = [];
  const onDone = (req: import('@playwright/test').Request) => {
    pending.push(
      req.sizes().then(
        (s) => {
          const k = kind(req.url(), req.resourceType());
          bytes[k] = (bytes[k] ?? 0) + Math.max(0, s.responseBodySize); // -1 when served from cache
          requests += 1;
        },
        () => undefined,
      ),
    );
  };
  page.on('requestfinished', onDone);
  if (reload) await page.reload();
  else await page.goto(path);
  await page.waitForLoadState('networkidle');
  const hasMap = (await page.locator('[data-map-state]').count()) > 0;
  if (hasMap) {
    await page.waitForSelector('[data-map-state="idle"]', { state: 'attached', timeout: 120_000 });
    await page.waitForLoadState('networkidle');
  }
  await page.waitForTimeout(1000); // let LCP and late tiles settle
  page.off('requestfinished', onDone);
  await Promise.all(pending);
  const perf = await page.evaluate(
    () => (window as unknown as { __perf: Record<string, number | null> }).__perf,
  );
  const total = Object.values(bytes).reduce((a, b) => a + b, 0);
  return {
    bytes,
    total,
    requests,
    fcp: perf.fcp ?? 0,
    lcp: perf.lcp ?? 0,
    mapReady: hasMap ? (perf.mapReady ?? null) : null,
    tbt: perf.tbt ?? 0,
  };
}

/** Page loads use reduced motion: the home page's decorative globe turns forever otherwise, so its
 *  map never settles. It downloads the same data either way. */
async function newPage(
  browser: Browser,
  profile: (typeof PROFILES)[number],
  reducedMotion: 'reduce' | 'no-preference' = 'reduce',
) {
  const context = await browser.newContext({
    reducedMotion,
    viewport: profile.viewport,
    isMobile: profile.mobile,
    hasTouch: profile.mobile,
    deviceScaleFactor: profile.mobile ? 2.625 : 1,
  });
  await context.addInitScript(observe);
  const page = await context.newPage();
  if (profile.cpu > 1) {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
  }
  return { context, page };
}

function summarise(runs: Load[]) {
  const keys = [...new Set(runs.flatMap((r) => Object.keys(r.bytes)))].sort();
  return {
    totalKB: kb(median(runs.map((r) => r.total))),
    requests: median(runs.map((r) => r.requests)),
    fcpMs: Math.round(median(runs.map((r) => r.fcp))),
    lcpMs: Math.round(median(runs.map((r) => r.lcp))),
    mapReadyMs:
      runs[0].mapReady === null ? null : Math.round(median(runs.map((r) => r.mapReady ?? 0))),
    tbtMs: Math.round(median(runs.map((r) => r.tbt))),
    bytesKB: Object.fromEntries(keys.map((k) => [k, kb(median(runs.map((r) => r.bytes[k] ?? 0)))])),
  };
}

test('page loads', async ({ browser }) => {
  const loads: Record<string, Record<string, unknown>> = {};
  for (const profile of PROFILES) {
    for (const s of SCENARIOS) {
      const cold: Load[] = [];
      const warm: Load[] = [];
      for (let i = 0; i < profile.runs; i++) {
        const { context, page } = await newPage(browser, profile);
        cold.push(await load(page, s.path, false));
        warm.push(await load(page, s.path, true));
        await context.close();
      }
      loads[`${profile.name} · ${s.name}`] = { cold: summarise(cold), warm: summarise(warm) };
    }
  }
  results.loads = loads;
  console.log(`\n## Page loads (${LABEL}; medians)\n`);
  console.log(
    '| Profile · page | KB cold | KB warm | Requests | FCP ms | LCP ms | Map ready ms | TBT ms |',
  );
  console.log('|---|---|---|---|---|---|---|---|');
  for (const [name, r] of Object.entries(loads)) {
    const c = r.cold as ReturnType<typeof summarise>;
    const w = r.warm as ReturnType<typeof summarise>;
    console.log(
      `| ${name} | ${c.totalKB} | ${w.totalKB} | ${c.requests} | ${c.fcpMs} | ${c.lcpMs} | ${c.mapReadyMs ?? '–'} | ${c.tbtMs} |`,
    );
  }
  console.log('\nCold bytes by kind (KB):');
  for (const [name, r] of Object.entries(loads)) {
    console.log(`- ${name}: ${JSON.stringify((r.cold as ReturnType<typeof summarise>).bytesKB)}`);
  }
});

/** Frame times while something moves: rAF intervals, plus long tasks in the same window. */
async function frames(page: Page, ms: number, during: () => Promise<void>) {
  const sample = page.evaluate((duration) => {
    return new Promise<{ frames: number[]; longTasks: number }>((resolve) => {
      const frames: number[] = [];
      let longTasks = 0;
      const po = new PerformanceObserver((l) => (longTasks += l.getEntries().length));
      po.observe({ type: 'longtask' });
      let last = performance.now();
      const end = last + duration;
      const tick = (now: number) => {
        frames.push(now - last);
        last = now;
        if (now < end) requestAnimationFrame(tick);
        else {
          po.disconnect();
          resolve({ frames, longTasks });
        }
      };
      requestAnimationFrame(tick);
    });
  }, ms);
  await during();
  const { frames: f, longTasks } = await sample;
  const body = f.slice(1);
  return {
    fps: Math.round((body.length / body.reduce((a, b) => a + b, 0)) * 1000),
    p95FrameMs: Math.round(pct(body, 95) * 10) / 10,
    maxFrameMs: Math.round(Math.max(...body)),
    framesOver50ms: body.filter((d) => d > 50).length,
    longTasks,
  };
}

test('frame rate', async ({ browser }) => {
  const out: Record<string, unknown> = {};
  const run = async (name: string, path: string, action: (page: Page) => Promise<void>) => {
    const { context, page } = await newPage(browser, PROFILES[0], 'no-preference');
    await page.goto(path);
    await page.waitForSelector('main [data-map-state="idle"]', { timeout: 120_000 });
    const gpu = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return 'no WebGL2';
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unknown';
    });
    out.renderer = gpu;
    out[name] = await frames(page, 5000, () => action(page));
    await context.close();
  };
  const play = async (page: Page) => {
    await page.getByRole('button', { name: 'Play', exact: true }).click();
  };
  const drag = async (page: Page) => {
    const box = await page.locator('main [data-testid="map"] canvas').boundingBox();
    if (!box) throw new Error('map canvas not visible');
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 0; i < 4; i++) {
      await page.mouse.move(x + 300, y + 60, { steps: 30 });
      await page.mouse.move(x - 300, y - 60, { steps: 30 });
    }
    await page.mouse.up();
  };
  await run('playback, globe', 'explore', play);
  await run('playback, globe + borders', 'explore?hist=1&from=-499&to=1500', play);
  await run('drag, globe', 'explore', drag);
  await run('drag, flat + borders', 'explore?proj=flat&hist=1&event=Q83224', drag);
  results.frames = out;
  console.log(`\n## Frame rate (${LABEL}; desktop, ${String(out.renderer)})\n`);
  console.log('| Action | fps | p95 frame ms | max ms | frames > 50 ms | long tasks |');
  console.log('|---|---|---|---|---|---|');
  for (const [name, r] of Object.entries(out)) {
    if (name === 'renderer') continue;
    const f = r as Awaited<ReturnType<typeof frames>>;
    console.log(
      `| ${name} | ${f.fps} | ${f.p95FrameMs} | ${f.maxFrameMs} | ${f.framesOver50ms} | ${f.longTasks} |`,
    );
  }
});

test('API response times', async ({ playwright }) => {
  const api = await playwright.request.newContext({
    baseURL: API,
    extraHTTPHeaders: { 'Accept-Encoding': 'gzip, br' },
  });
  const collections = (await (await api.get('/api/v1/collections')).json()) as { slug: string }[];
  const slug = collections[0].slug;
  const paths = [
    '/api/v1/health',
    '/api/v1/metadata',
    '/api/v1/categories',
    '/api/v1/events?limit=200&offset=0',
    '/api/v1/events?limit=200&offset=200',
    '/api/v1/events?limit=200&offset=0&from=-499&to=0&category=wars',
    '/api/v1/events/geojson',
    '/api/v1/events/Q83224',
    '/api/v1/events/Q83224/related',
    '/api/v1/countries',
    '/api/v1/countries/EGY',
    '/api/v1/countries/EGY/events?limit=200&offset=0',
    '/api/v1/search?q=rome',
    '/api/v1/timeline/density',
    '/api/v1/collections',
    `/api/v1/collections/${slug}`,
    '/api/v1/credits',
  ];
  const out: Record<string, unknown> = {};
  for (const path of paths) {
    for (let i = 0; i < 3; i++) await api.get(path);
    const times: number[] = [];
    let size = 0;
    let encoding = 'none';
    let status = 0;
    for (let i = 0; i < 30; i++) {
      const t = performance.now();
      const res = await api.get(path);
      const body = await res.body();
      times.push(performance.now() - t);
      size = body.length;
      status = res.status();
      encoding = res.headers()['content-encoding'] ?? 'none';
    }
    out[path] = {
      status,
      medianMs: Math.round(median(times) * 10) / 10,
      p95Ms: Math.round(pct(times, 95) * 10) / 10,
      KB: Math.round((size / 1024) * 10) / 10,
      encoding,
    };
  }
  await api.dispose();
  results.api = out;
  console.log(`\n## API (${LABEL}; 30 sequential requests each, local)\n`);
  console.log('| Endpoint | status | median ms | p95 ms | KB (decoded) | encoding |');
  console.log('|---|---|---|---|---|---|');
  for (const [p, r] of Object.entries(out)) {
    const a = r as {
      status: number;
      medianMs: number;
      p95Ms: number;
      KB: number;
      encoding: string;
    };
    console.log(
      `| \`${p}\` | ${a.status} | ${a.medianMs} | ${a.p95Ms} | ${a.KB} | ${a.encoding} |`,
    );
  }
});

test.afterAll(() => {
  mkdirSync('perf-results', { recursive: true });
  writeFileSync(`perf-results/${LABEL}.json`, `${JSON.stringify(results, null, 2)}\n`);
});
