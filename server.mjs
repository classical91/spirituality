// Sacred Pathways server.
//
// This used to be `serve dist -s` and nothing else — a static SPA with no
// process of its own. It has one now for a single reason: Main Hub's Daily
// Dashboard shows today's prayer and today's reading, and this app owns both
// rotations. The alternative was a second rotation in a second repository,
// which would have drifted from this one the first time a prayer was added.
//
// So: the same static serving as before, with SPA fallback, plus a few
// read-only endpoints. The daily rotations are the same ones the home screen
// shows every visitor. The one exception is /api/wisdom/*, whose admin-only
// PUT and DELETE edit the Wisdom Teachers (see server/wisdomRoutes.mjs).
//
// Today's Cosmic Theme is the one that is not public in that way. It is a
// reading of today's sky against one particular natal chart, so it answers with
// something only when a chart has been set — in this service's environment,
// never in this repository, which anyone can read.

import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants as zlibConstants, gzipSync } from 'node:zlib';
import handler from 'serve-handler';
import { REFRESHING_AFFIRMATIONS } from './src/lib/affirmations.js';
import { resolveDaily } from './src/lib/daily.js';
import { parseNatalChart, resolveCosmicTheme } from './src/lib/cosmicTheme.js';
import {
  DEFAULT_HOUR, DEFAULT_MINUTE, FORECAST_FUTURE_DAYS, MAX_FUTURE_DAYS,
  isDateKey, isTimeZone, resolveTransitForecast, zonedInstant,
} from './src/lib/transitForecast.js';
import { portalPath } from './src/lib/portalPath.js';
import { createWisdomStore } from './server/wisdomStore.mjs';
import { handleWisdomRequest } from './server/wisdomRoutes.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distPath = join(__dirname, 'dist');
const port = Number(process.env.PORT || 3000);

// Caching policy for the static build, and the only copy of it. Vite fingerprints
// everything under /assets, so those files can be cached forever — their names
// change when their contents do. index.html is what points at the current
// fingerprints, so it must never be cached: a stale copy sends visitors to
// asset URLs that no longer exist after a deploy.
//
// This used to live in public/serve.json, which read like configuration but was
// not: serve-handler only applies headers passed to it programmatically, and
// nothing passed them. The file was copied into the build and ignored, so every
// response fell back to serve-handler's defaults.
const staticHeaders = [
  {
    source: '**/*.html',
    headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }],
  },
  {
    source: 'assets/**',
    headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
  },
];

/**
 * The natal chart the Cosmic Theme is read against.
 *
 * From the environment because this repository is public and a birth chart is
 * not: committing one here would publish it, and publish it in the history even
 * if it were taken out again. Read once at boot rather than per request — it is
 * a constant of the deployment, and a chart that changed between two requests
 * on the same day would make the card disagree with itself.
 *
 * Unset is a normal state, not a failure. The endpoint still answers; it simply
 * has no theme, and says which variable would give it one.
 */
const { chart: natalChart, error: natalChartError } = parseNatalChart(process.env.NATAL_CHART);

const sendJson = (response, status, body) => {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
  });
  response.end(payload);
};

/**
 * A calendar day the caller named, or null if it is not one. Built from the
 * year/month/day parts rather than Date.parse so it means the same day
 * whatever timezone this process happens to be running in.
 */
const parseRequestedDate = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? '').trim());
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  const date = new Date(year, month - 1, day);
  // Rejects 2026-02-31 and friends, which Date happily rolls forward.
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
};

const handleDaily = (request, response, url) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return sendJson(response, 405, {
      error: 'method_not_allowed',
      message: 'Only GET is supported for the daily rotation.',
    });
  }

  // The caller's calendar day, not this container's. Main Hub asks in Vancouver
  // time; without this the prayer would turn over at whatever hour Railway
  // thinks it is.
  const requested = url.searchParams.get('date');
  const date = requested === null ? new Date() : parseRequestedDate(requested);

  if (!date) {
    return sendJson(response, 400, {
      error: 'invalid_date',
      message: 'date must be a real calendar day in YYYY-MM-DD form.',
    });
  }

  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');

  return sendJson(response, 200, {
    date: `${date.getFullYear()}-${month}-${day}`,
    ...resolveDaily(date),
  });
};

/**
 * Every refreshing affirmation, as the home screen has them.
 *
 * The whole list rather than one pick, because the picking is the feature: the
 * home screen rotates every twelve seconds and shuffles on demand, and a caller
 * that had to ask the server for each new line would be making a request every
 * twelve seconds to do it. These are sixty short strings and they do not change
 * between deploys, so the caller can hold them and do its own rotating.
 *
 * Not part of /api/daily, which answers "what is true about this date". An
 * affirmation is not a property of the day — it is the same list every day.
 */
const handleAffirmations = (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return sendJson(response, 405, {
      error: 'method_not_allowed',
      message: 'Only GET is supported for the affirmations.',
    });
  }

  return sendJson(response, 200, {
    count: REFRESHING_AFFIRMATIONS.length,
    affirmations: REFRESHING_AFFIRMATIONS,
  });
};

/**
 * One theme for the day, read from today's transits against the natal chart.
 *
 * Date-scoped like /api/daily and for the same reason: the caller's calendar day
 * is the caller's, not this container's. Main Hub asks in Vancouver time.
 *
 * The answer always carries the transits it was read from. That line is the
 * difference between a reading and a horoscope, and a caller that shows the
 * theme without it is showing half of what was said.
 */
const handleCosmic = (request, response, url) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return sendJson(response, 405, {
      error: 'method_not_allowed',
      message: 'Only GET is supported for the cosmic theme.',
    });
  }

  const requested = url.searchParams.get('date');
  const date = requested === null ? new Date() : parseRequestedDate(requested);

  if (!date) {
    return sendJson(response, 400, {
      error: 'invalid_date',
      message: 'date must be a real calendar day in YYYY-MM-DD form.',
    });
  }

  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  const dateKey = `${date.getFullYear()}-${month}-${day}`;

  // No chart is a setup step, not an outage — so this is a 200 with no theme
  // and a sentence saying what to set, which a card can show as it stands. A
  // 500 here would put a red error on a dashboard over a variable nobody has
  // filled in yet.
  if (!natalChart) {
    return sendJson(response, 200, {
      date: dateKey,
      theme: '',
      message: `No natal chart is set on Sacred Pathways — set NATAL_CHART on this service to read one. (${natalChartError})`,
    });
  }

  // Optional: read the day at local noon in a named zone rather than at noon
  // UTC, so the theme reads the same sky as /api/transits for that caller.
  // Without it the reading is exactly what it has always been.
  const zone = url.searchParams.get('timezone')?.trim();
  if (zone && !isTimeZone(zone)) {
    return sendJson(response, 400, { error: 'invalid_timezone', message: 'timezone must be an IANA zone such as America/Vancouver.' });
  }
  const instant = zone ? zonedInstant(dateKey, DEFAULT_HOUR, DEFAULT_MINUTE, zone) : undefined;

  const reading = resolveCosmicTheme(natalChart, dateKey, instant ? { instant } : {});
  if (!reading) {
    return sendJson(response, 200, {
      date: dateKey,
      theme: '',
      message: 'Nothing in the sky is contacting this chart today.',
    });
  }

  return sendJson(response, 200, {
    date: dateKey,
    ...reading,
    transits: [...reading.transits, `Daily snapshot: ${dateKey} 12:00 ${zone || 'UTC'}; symbolic interpretation`],
    // Where the app itself keeps this material: the Natal Chart tab of the
    // Sacred Systems Atlas. Built through portalPath for the same reason the
    // reading's link is — a deep link that drifts from what the app does is a
    // link into a redirect at best.
    path: portalPath('astrology'),
  });
};

/**
 * The zone a forecast day is read in when the caller does not name one.
 *
 * FORECAST_TIMEZONE if set, else the process's own TZ, else UTC. Main Hub
 * names its zone explicitly, so this is only the fallback for a bare request.
 */
const forecastTimeZone = [process.env.FORECAST_TIMEZONE, process.env.TZ, 'UTC']
  .find((zone) => isTimeZone(zone));

/** Today's calendar day in a zone, as YYYY-MM-DD. */
const todayIn = (timeZone) => new Intl.DateTimeFormat('en-CA', {
  timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date());

/** An optional whole-number query parameter within a range; undefined if absent, NaN if bad. */
const intParam = (url, name, min, max) => {
  const raw = url.searchParams.get(name);
  if (raw === null || raw.trim() === '') return undefined;
  if (!/^\d+$/.test(raw.trim())) return Number.NaN;
  const value = Number(raw);
  return value >= min && value <= max ? value : Number.NaN;
};

/**
 * Only what a card needs from one transit. The natal longitude is deliberately
 * left behind: over a fortnight the Moon alone touches nearly every placement,
 * so passing each contact's natal degree on would publish the whole chart one
 * contact at a time.
 */
const publicTransit = ({
  transit, natal, aspect, transitLongitude, orb, allowedOrb, applying, retrograde, tone, worth,
}) => ({ transit, natal, aspect, transitLongitude, orb, allowedOrb, applying, retrograde, tone, worth });

const publicSnapshot = ({ strongestPositive, strongestNegative, transits, ...totals }) => ({
  ...totals,
  strongestPositive: strongestPositive && publicTransit(strongestPositive),
  strongestNegative: strongestNegative && publicTransit(strongestNegative),
  transits: transits.map(publicTransit),
});

/**
 * Every natal transit for today and the next fourteen days, each scored.
 *
 * A separate reading from /api/cosmic, which stays exactly as it was: that one
 * names the day, this one counts it. Query: date (YYYY-MM-DD), days (future
 * days, default 14), hour and minute (local wall clock, default 12:00) and
 * timezone (IANA, default FORECAST_TIMEZONE). The chart stays here; see
 * publicTransit for what leaves.
 */
const handleTransits = (request, response, url) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return sendJson(response, 405, {
      error: 'method_not_allowed',
      message: 'Only GET is supported for the transit forecast.',
    });
  }

  const timeZone = url.searchParams.get('timezone')?.trim() || forecastTimeZone;
  if (!isTimeZone(timeZone)) {
    return sendJson(response, 400, { error: 'invalid_timezone', message: 'timezone must be an IANA zone such as America/Vancouver.' });
  }

  const startDate = url.searchParams.get('date')?.trim() || todayIn(timeZone);
  if (!isDateKey(startDate)) {
    return sendJson(response, 400, { error: 'invalid_date', message: 'date must be a real calendar day in YYYY-MM-DD form.' });
  }

  const days = intParam(url, 'days', 0, MAX_FUTURE_DAYS) ?? FORECAST_FUTURE_DAYS;
  const hour = intParam(url, 'hour', 0, 23) ?? DEFAULT_HOUR;
  const minute = intParam(url, 'minute', 0, 59) ?? DEFAULT_MINUTE;
  if (Number.isNaN(days)) {
    return sendJson(response, 400, { error: 'invalid_days', message: `days must be a whole number from 0 to ${MAX_FUTURE_DAYS}.` });
  }
  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return sendJson(response, 400, { error: 'invalid_time', message: 'hour must be 0–23 and minute 0–59.' });
  }

  // Same stance as /api/cosmic: no chart is a setup step, so a 200 that says so.
  if (!natalChart) {
    return sendJson(response, 200, {
      startDate, futureDays: days, timezone: timeZone, snapshots: [],
      message: `No natal chart is set on Sacred Pathways — set NATAL_CHART on this service to read one. (${natalChartError})`,
    });
  }

  const forecast = resolveTransitForecast(natalChart, { startDate, days, hour, minute, timeZone });
  return sendJson(response, 200, {
    startDate: forecast.startDate,
    futureDays: forecast.futureDays,
    includeStartDate: forecast.includeStartDate,
    hour: forecast.hour,
    minute: forecast.minute,
    timezone: forecast.timeZone,
    precision: natalChart.precision,
    ...(forecast.natalPointsUsed ? {} : {
      message: 'The natal chart has no exact degrees, so no exact-orb transits can be read. Add degree or longitude to each placement.',
    }),
    worthModel: 'Approximation inspired by Café Astrology\'s transit presentation; not their unpublished formula.',
    snapshots: forecast.snapshots.map(publicSnapshot),
    path: portalPath('astrology'),
  });
};

/**
 * Compressed copies of the build's text files.
 *
 * serve-handler sends every file as it is on disk, so the main script went out
 * at its full ~500 KB when brotli makes it ~130 KB. Text files that the browser
 * says it can take compressed are answered here instead; everything else
 * (images, fonts, clients that ask for no encoding) still goes to serve-handler.
 *
 * Compressed once per file and encoding, then held in memory: the build only
 * changes on a deploy, which restarts this process, and the whole of dist is a
 * few megabytes.
 */
const COMPRESSIBLE_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};
const compressedCache = new Map();

const pickEncoding = (acceptEncoding = '') => {
  if (/\bbr\b/.test(acceptEncoding)) return 'br';
  if (/\bgzip\b/.test(acceptEncoding)) return 'gzip';
  return null;
};

/** The dist file a request maps to, or index.html for a route the SPA owns. */
const resolveDistFile = async (pathname) => {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const candidate = join(distPath, normalize(decoded));
  if (candidate !== distPath && !candidate.startsWith(distPath + sep)) return null;
  try {
    if ((await stat(candidate)).isFile()) return candidate;
  } catch {
    // Not a file in the build: fall through to the SPA, as the rewrite does.
  }
  return join(distPath, 'index.html');
};

/** Answer with a compressed copy if this request can take one; false if not. */
const serveCompressed = async (request, response, pathname) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  const encoding = pickEncoding(request.headers['accept-encoding']);
  if (!encoding) return false;

  const file = await resolveDistFile(pathname);
  const type = file && COMPRESSIBLE_TYPES[extname(file)];
  if (!type) return false;

  const key = `${encoding}:${file}`;
  let body = compressedCache.get(key);
  if (!body) {
    const raw = await readFile(file);
    body = encoding === 'br'
      ? brotliCompressSync(raw, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 9 } })
      : gzipSync(raw, { level: 9 });
    compressedCache.set(key, body);
  }

  const isAsset = file.startsWith(join(distPath, 'assets') + sep);
  response.writeHead(200, {
    'Content-Type': type,
    'Content-Encoding': encoding,
    'Content-Length': body.length,
    Vary: 'Accept-Encoding',
    // The same policy as staticHeaders: fingerprinted assets forever, pages never.
    'Cache-Control': isAsset ? 'public, max-age=31536000, immutable' : 'no-cache, no-store, must-revalidate',
  });
  response.end(request.method === 'HEAD' ? undefined : body);
  return true;
};

// The Wisdom Teachers, from Postgres when DATABASE_URL is set and from the
// read-only seed/wisdom-teachers.json backup otherwise. Writes need ADMIN_TOKEN.
const wisdomStore = createWisdomStore({ databaseUrl: process.env.DATABASE_URL });
const wisdomOptions = { store: wisdomStore, adminToken: process.env.ADMIN_TOKEN?.trim() || '' };

const server = createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

  if (url.pathname === '/api/daily') {
    handleDaily(request, response, url);
    return;
  }

  if (url.pathname === '/api/affirmations') {
    handleAffirmations(request, response);
    return;
  }

  if (url.pathname === '/api/cosmic') {
    handleCosmic(request, response, url);
    return;
  }

  if (url.pathname === '/api/transits') {
    handleTransits(request, response, url);
    return;
  }

  if (handleWisdomRequest(request, response, url, wisdomOptions)) return;

  if (url.pathname.startsWith('/api/')) {
    sendJson(response, 404, { error: 'not_found', message: 'That API route does not exist.' });
    return;
  }

  // Everything else is the app, exactly as `serve dist -s` served it: real
  // files where they exist, index.html everywhere else so the History API
  // router can take over. Compressed when the browser accepts it.
  serveCompressed(request, response, url.pathname).then((served) => {
    if (served) return undefined;
    return serveStatic(request, response);
  }).catch((error) => {
    console.error('Static request failed:', error);
    if (response.headersSent) {
      response.destroy();
      return;
    }
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Something went wrong.');
  });
});

const serveStatic = (request, response) => (
  handler(request, response, {
    public: distPath,
    cleanUrls: false,
    rewrites: [{ source: '**', destination: '/index.html' }],
    headers: staticHeaders,
    // Nothing here is a directory to browse; a missing path is the SPA's to
    // resolve, which the rewrite above already handles.
    directoryListing: false,
  })
);

server.listen(port, () => {
  console.log(`Sacred Pathways listening on port ${port}`);
  wisdomStore.ready
    .then(() => console.log(`Wisdom teachers served from ${wisdomStore.kind === 'postgres' ? 'Postgres' : 'the seed backup (read-only)'}.`))
    .catch((error) => console.error('Wisdom store failed to start:', error));
  if (!natalChart) {
    console.warn(`Sacred Pathways: no NATAL_CHART set (${natalChartError}) — `
      + '/api/cosmic will answer with no theme and say so.');
  }
});
