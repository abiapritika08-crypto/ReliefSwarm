import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type {
  BlockedRoad,
  DataSource,
  FloodZone,
  ReliefOrder,
  WeatherState,
} from '../src/types.ts';
import { HYDERABAD_ROAD_EDGES, HYDERABAD_ROAD_NODES } from './data.ts';

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function wmoWeatherLabel(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Hazy / Mist';
  if (code <= 57) return 'Drizzle';
  if (code <= 65) return 'Monsoon rain';
  if (code <= 82) return 'Heavy rain showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Cloudy';
}

export async function fetchOpenMeteoWeather(): Promise<WeatherState> {
  const nowIso = new Date().toISOString();
  const url =
    'https://api.open-meteo.com/v1/forecast?latitude=17.3850&longitude=78.4867&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m&hourly=precipitation_probability&forecast_days=1&timezone=Asia%2FKolkata';

  try {
    let res: Response | null = null;
    let lastErr: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const candidate = await fetch(url, {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(5000),
        });
        if (candidate.status >= 500 && attempt === 0) {
          await new Promise((r) => setTimeout(r, 300));
          continue;
        }
        res = candidate;
        break;
      } catch (err) {
        lastErr = err;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 300));
          continue;
        }
      }
    }
    if (!res) {
      throw lastErr instanceof Error ? lastErr : new Error('Open-Meteo request failed');
    }
    const contentType = res.headers.get('content-type') ?? '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error(`Open-Meteo HTTP ${res.status} (${contentType || 'unknown'})`);
    }
    const data = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        precipitation?: number;
        rain?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
      hourly?: {
        precipitation_probability?: number[];
      };
    };

    const current = data.current;
    if (!current) {
      throw new Error('Missing current weather payload');
    }

    const rainMm = Number((current.rain ?? current.precipitation ?? 0).toFixed(1));
    const code = Number(current.weather_code ?? 0);
    const probs = data.hourly?.precipitation_probability ?? [];
    const currentHour = new Date().getHours();
    const precipProb = probs[currentHour] ?? probs[0] ?? 15;

    let hazardLevel: WeatherState['hazardLevel'] = 'normal';
    if (rainMm >= 15 || code >= 95) {
      hazardLevel = 'severe';
    } else if (rainMm >= 3 || precipProb >= 60) {
      hazardLevel = 'advisory';
    }

    return {
      location: 'Hyderabad Basin (17.385°N, 78.487°E)',
      temperatureC: Number((current.temperature_2m ?? 28.4).toFixed(1)),
      humidityPct: Math.round(current.relative_humidity_2m ?? 64),
      rainMm,
      windKmh: Number((current.wind_speed_10m ?? 12.2).toFixed(1)),
      weatherCode: code,
      conditionLabel: wmoWeatherLabel(code),
      precipProbabilityPct: Math.round(precipProb),
      hazardLevel,
      simulatedStorm: false,
      source: 'live',
      updatedAt: nowIso,
    };
  } catch (err) {
    console.warn('Open-Meteo fetch failed, falling back to mock weather:', err);
    return {
      location: 'Hyderabad Basin (17.385°N, 78.487°E)',
      temperatureC: 27.6,
      humidityPct: 72,
      rainMm: 1.4,
      windKmh: 14.8,
      weatherCode: 61,
      conditionLabel: 'Light monsoon rain',
      precipProbabilityPct: 45,
      hazardLevel: 'normal',
      simulatedStorm: false,
      source: 'mock',
      updatedAt: nowIso,
    };
  }
}

function pointInPolygon(point: [number, number], polygon: [number, number][]): boolean {
  const [py, px] = point;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [yi, xi] = polygon[i];
    const [yj, xj] = polygon[j];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function orientation(
  p: [number, number],
  q: [number, number],
  r: [number, number],
): number {
  const val = (q[1] - p[1]) * (r[0] - q[0]) - (q[0] - p[0]) * (r[1] - q[1]);
  if (Math.abs(val) < 1e-10) return 0;
  return val > 0 ? 1 : 2;
}

function onSegment(
  p: [number, number],
  q: [number, number],
  r: [number, number],
): boolean {
  return (
    q[0] <= Math.max(p[0], r[0]) + 1e-10 &&
    q[0] >= Math.min(p[0], r[0]) - 1e-10 &&
    q[1] <= Math.max(p[1], r[1]) + 1e-10 &&
    q[1] >= Math.min(p[1], r[1]) - 1e-10
  );
}

function segmentsIntersect(
  p1: [number, number],
  q1: [number, number],
  p2: [number, number],
  q2: [number, number],
): boolean {
  const o1 = orientation(p1, q1, p2);
  const o2 = orientation(p1, q1, q2);
  const o3 = orientation(p2, q2, p1);
  const o4 = orientation(p2, q2, q1);

  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(p1, p2, q1)) return true;
  if (o2 === 0 && onSegment(p1, q2, q1)) return true;
  if (o3 === 0 && onSegment(p2, p1, q2)) return true;
  if (o4 === 0 && onSegment(p2, q1, q2)) return true;
  return false;
}

function segmentHitsPolygon(
  a: [number, number],
  b: [number, number],
  polygon: [number, number][],
): boolean {
  if (pointInPolygon(a, polygon) || pointInPolygon(b, polygon)) return true;
  const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (pointInPolygon(mid, polygon)) return true;

  for (let i = 0; i < polygon.length; i++) {
    const p1 = polygon[i];
    const p2 = polygon[(i + 1) % polygon.length];
    if (segmentsIntersect(a, b, p1, p2)) return true;
  }
  return false;
}

function segmentHitsBlockedRoad(
  a: [number, number],
  b: [number, number],
  road: BlockedRoad,
): boolean {
  for (let i = 0; i < road.coordinates.length - 1; i++) {
    const r1 = road.coordinates[i];
    const r2 = road.coordinates[i + 1];
    if (segmentsIntersect(a, b, r1, r2)) return true;
    const midA: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const midR: [number, number] = [(r1[0] + r2[0]) / 2, (r1[1] + r2[1]) / 2];
    if (haversineKm(midA[0], midA[1], midR[0], midR[1]) < 0.75) return true;
  }
  return false;
}

function densifyPath(
  points: [number, number][],
  stepsPerSegment = 6,
): [number, number][] {
  if (points.length <= 1) return points;
  const result: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [lat1, lng1] = points[i];
    const [lat2, lng2] = points[i + 1];
    for (let s = 0; s < stepsPerSegment; s++) {
      const t = s / stepsPerSegment;
      result.push([
        Number((lat1 + (lat2 - lat1) * t).toFixed(5)),
        Number((lng1 + (lng2 - lng1) * t).toFixed(5)),
      ]);
    }
  }
  const last = points[points.length - 1];
  result.push([Number(last[0].toFixed(5)), Number(last[1].toFixed(5))]);
  return result;
}

function computePathDistanceKm(coords: [number, number][]): number {
  let dist = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    dist += haversineKm(
      coords[i][0],
      coords[i][1],
      coords[i + 1][0],
      coords[i + 1][1],
    );
  }
  return Number(dist.toFixed(2));
}

function findGraphDetour(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  activeFloods: FloodZone[],
  activeBlockedRoads: BlockedRoad[],
): [number, number][] {
  const nearestNode = (lat: number, lng: number) => {
    let bestId = HYDERABAD_ROAD_NODES[0].id;
    let bestDist = Infinity;
    for (const node of HYDERABAD_ROAD_NODES) {
      const d = haversineKm(lat, lng, node.lat, node.lng);
      if (d < bestDist) {
        bestDist = d;
        bestId = node.id;
      }
    }
    return bestId;
  };

  const startId = nearestNode(origin.lat, origin.lng);
  const endId = nearestNode(destination.lat, destination.lng);
  const nodeMap = new Map(HYDERABAD_ROAD_NODES.map((n) => [n.id, n]));

  const adj = new Map<string, Array<{ to: string; weight: number }>>();
  for (const node of HYDERABAD_ROAD_NODES) {
    adj.set(node.id, []);
  }

  for (const [aId, bId] of HYDERABAD_ROAD_EDGES) {
    const a = nodeMap.get(aId);
    const b = nodeMap.get(bId);
    if (!a || !b) continue;

    const pA: [number, number] = [a.lat, a.lng];
    const pB: [number, number] = [b.lat, b.lng];
    const blockedByFlood = activeFloods.some((fz) =>
      segmentHitsPolygon(pA, pB, fz.coordinates),
    );
    const blockedByRoad = activeBlockedRoads.some((rd) =>
      segmentHitsBlockedRoad(pA, pB, rd),
    );

    if (blockedByFlood || blockedByRoad) {
      continue;
    }

    const weight = haversineKm(a.lat, a.lng, b.lat, b.lng);
    adj.get(aId)?.push({ to: bId, weight });
    adj.get(bId)?.push({ to: aId, weight });
  }

  // Dijkstra
  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const unvisited = new Set<string>(HYDERABAD_ROAD_NODES.map((n) => n.id));
  for (const id of unvisited) {
    dist.set(id, Infinity);
    prev.set(id, null);
  }
  dist.set(startId, 0);

  while (unvisited.size > 0) {
    let current: string | null = null;
    let minD = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < minD) {
        minD = d;
        current = id;
      }
    }
    if (!current || minD === Infinity || current === endId) break;
    unvisited.delete(current);

    for (const edge of adj.get(current) ?? []) {
      if (!unvisited.has(edge.to)) continue;
      const alt = minD + edge.weight;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, current);
      }
    }
  }

  const nodePath: [number, number][] = [];
  let cursor: string | null = endId;
  while (cursor) {
    const node = nodeMap.get(cursor);
    if (node) nodePath.unshift([node.lat, node.lng]);
    cursor = prev.get(cursor) ?? null;
  }

  if (nodePath.length < 2) {
    // Fallback safe arc avoiding center if graph disconnected
    const midLat = (origin.lat + destination.lat) / 2 + 0.035;
    const midLng = (origin.lng + destination.lng) / 2 - 0.01;
    return densifyPath([
      [origin.lat, origin.lng],
      [midLat, midLng],
      [destination.lat, destination.lng],
    ]);
  }

  const fullPath: [number, number][] = [
    [origin.lat, origin.lng],
    ...nodePath,
    [destination.lat, destination.lng],
  ];
  return densifyPath(fullPath, 5);
}

export interface RouteResult {
  route: [number, number][];
  directRoute: [number, number][];
  distanceKm: number;
  etaMinutes: number;
  source: DataSource;
}

export async function computeSafeRoute(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  floodZones: FloodZone[],
  blockedRoads: BlockedRoad[],
): Promise<RouteResult> {
  const activeFloods = floodZones.filter((fz) => fz.active);
  const activeBlocked = blockedRoads.filter((rd) => rd.active);
  const directRoute: [number, number][] = [
    [origin.lat, origin.lng],
    [destination.lat, destination.lng],
  ];

  const orsKey = process.env.ORS_API_KEY?.trim();
  if (orsKey && orsKey !== 'MY_ORS_API_KEY') {
    try {
      const body: Record<string, unknown> = {
        coordinates: [
          [origin.lng, origin.lat],
          [destination.lng, destination.lat],
        ],
      };

      const validPolygons = activeFloods
        .map((fz) => {
          const ring = fz.coordinates.map(([lat, lng]) => [lng, lat]);
          if (ring.length < 3) return null;
          const first = ring[0];
          const last = ring[ring.length - 1];
          if (first[0] !== last[0] || first[1] !== last[1]) {
            ring.push([first[0], first[1]]);
          }
          return [ring];
        })
        .filter((poly): poly is number[][][] => poly !== null);

      if (validPolygons.length > 0) {
        body.options = {
          avoid_polygons: {
            type: 'MultiPolygon',
            coordinates: validPolygons,
          },
        };
      }

      let res: Response | null = null;
      let lastErr: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const candidate = await fetch(
            'https://api.openrouteservice.org/v2/directions/driving-car/geojson',
            {
              method: 'POST',
              headers: {
                Authorization: orsKey,
                'Content-Type': 'application/json',
                Accept: 'application/json, application/geo+json',
              },
              body: JSON.stringify(body),
              signal: AbortSignal.timeout(7000),
            },
          );
          if ((candidate.status === 429 || candidate.status >= 500) && attempt === 0) {
            await new Promise((r) => setTimeout(r, 400));
            continue;
          }
          res = candidate;
          break;
        } catch (err) {
          lastErr = err;
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 400));
            continue;
          }
        }
      }

      if (!res) {
        throw lastErr instanceof Error ? lastErr : new Error('OpenRouteService request failed');
      }

      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(
          `OpenRouteService HTTP ${res.status}: ${errBody.slice(0, 200) || contentType || 'error'}`,
        );
      }
      if (!contentType.includes('json') && !contentType.includes('geo+json')) {
        throw new Error(`OpenRouteService returned non-JSON (${contentType || 'unknown'})`);
      }

      const geojson = (await res.json()) as {
        features?: Array<{
          geometry?: { coordinates?: Array<[number, number]> };
          properties?: { summary?: { distance?: number; duration?: number } };
        }>;
      };

      const feature = geojson.features?.[0];
      const rawCoords = feature?.geometry?.coordinates;
      if (!rawCoords || rawCoords.length < 2) {
        throw new Error('Invalid OpenRouteService geometry');
      }

      const route: [number, number][] = rawCoords.map(([lng, lat]) => [lat, lng]);
      const distanceKm = Number(
        ((feature?.properties?.summary?.distance ?? 0) / 1000).toFixed(2),
      );
      const etaMinutes = Math.max(
        6,
        Math.round((feature?.properties?.summary?.duration ?? 0) / 60),
      );

      return {
        route,
        directRoute,
        distanceKm: distanceKm > 0 ? distanceKm : computePathDistanceKm(route),
        etaMinutes,
        source: 'live',
      };
    } catch (err) {
      console.warn('OpenRouteService failed, falling back to mock detour router:', err);
    }
  }

  const route = findGraphDetour(origin, destination, activeFloods, activeBlocked);
  const distanceKm = computePathDistanceKm(route);
  // Flood-condition average convoy speed ~24 km/h
  const etaMinutes = Math.max(8, Math.round((distanceKm / 24) * 60));

  return {
    route,
    directRoute,
    distanceKm,
    etaMinutes,
    source: 'mock',
  };
}

export interface DecisionBriefingInput {
  stage: 'awaiting_approval' | 'approved' | 'rejected' | 'delivered';
  order: ReliefOrder;
  weather: WeatherState;
  activeFloods: FloodZone[];
  activeBlockedRoads: BlockedRoad[];
}

function formatGeminiError(err: unknown): {
  message: string;
  status: number;
  retryable: boolean;
} {
  const errObj = err as { status?: number; message?: string } | null;
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof errObj?.message === 'string'
        ? errObj.message
        : String(err);
  const status =
    typeof errObj?.status === 'number'
      ? errObj.status
      : rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')
        ? 429
        : rawMessage.includes('403') || rawMessage.includes('PERMISSION_DENIED')
          ? 403
          : rawMessage.includes('400') || rawMessage.includes('API_KEY_INVALID')
            ? 400
            : rawMessage.includes('404') || rawMessage.includes('NOT_FOUND')
              ? 404
              : 502;

  if (status === 400 || status === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      message:
        'Gemini API key is invalid or unauthorized. Please verify GEMINI_API_KEY in Settings > Secrets.',
      status,
      retryable: false,
    };
  }

  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    const isDailyQuota =
      rawMessage.includes('PerDay') ||
      rawMessage.includes('per day') ||
      rawMessage.includes('FreeTier');
    return {
      message: isDailyQuota
        ? 'Gemini API daily free-tier quota exceeded (429). Attach a billing-enabled key in Settings > Secrets to restore live AI briefings.'
        : 'Gemini API rate limit exceeded (429). Please retry shortly.',
      status: 429,
      retryable: !isDailyQuota,
    };
  }

  if (status === 404 || rawMessage.includes('NOT_FOUND')) {
    return {
      message: 'Gemini model gemini-4-hydrogen was not found (404).',
      status: 404,
      retryable: false,
    };
  }

  return {
    message: `Gemini API request failed (${status}): ${rawMessage.slice(0, 140)}`,
    status,
    retryable: status >= 500 || status === 502,
  };
}

export async function explainAgentDecision(
  input: DecisionBriefingInput,
): Promise<{
  explanation: string;
  source: DataSource;
  error?: string;
  errorStatus?: number;
}> {
  const { stage, order, weather, activeFloods, activeBlockedRoads } = input;
  const itemsText = Object.entries(order.items)
    .filter(([, qty]) => (qty ?? 0) > 0)
    .map(([k, qty]) => `${qty} ${k}`)
    .join(', ');

  const fallbackText = (() => {
    if (stage === 'awaiting_approval') {
      return `Weather Agent flagged ${weather.hazardLevel} monsoon conditions (${weather.rainMm} mm/h) blocking ${activeBlockedRoads.map((r) => r.name).join(' and ') || 'low-lying crossings'}. Inventory Agent matched ${order.warehouseName} to supply ${itemsText} for ${order.shelterName}, and Coordinator Agent is holding dispatch for operator confirmation.`;
    }
    if (stage === 'approved') {
      return `Operator approved ${order.id}. Fleet Agent assigned ${order.assignedTruckName ?? 'the nearest vehicle'} and Routing Agent charted a ${order.distanceKm} km bypass avoiding ${activeFloods.map((f) => f.name).join(', ') || 'flood zones'} with an estimated arrival of ${order.etaMinutes} minutes.`;
    }
    if (stage === 'rejected') {
      return `Operator rejected ${order.id} for ${order.shelterName}. Coordinator Agent halted dispatch, released reserved ${itemsText} back to ${order.warehouseName}, and kept all fleet units on standby.`;
    }
    return `${order.assignedTruckName ?? 'Relief vehicle'} delivered ${itemsText} to ${order.shelterName}. Inventory Agent deducted dispatched stock from ${order.warehouseName} and cleared the shelter's critical shortage alert.`;
  })();

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return {
      explanation: fallbackText,
      source: 'mock',
      error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
      errorStatus: 400,
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const prompt = [
    `Stage: ${stage}`,
    `Order: ${order.id} (${itemsText}) from ${order.warehouseName} to ${order.shelterName}`,
    `Weather: ${weather.conditionLabel}, ${weather.rainMm} mm/h rain, hazard=${weather.hazardLevel}`,
    `Active flood zones: ${activeFloods.map((f) => f.name).join('; ') || 'None'}`,
    `Blocked roads: ${activeBlockedRoads.map((r) => r.name).join('; ') || 'None'}`,
    `Assigned truck: ${order.assignedTruckName ?? 'None yet'}`,
    `Route: ${order.distanceKm} km, ETA ${order.etaMinutes} min, routing=${order.routeSource}`,
    `Explain in 2 crisp, factual sentences why the agent swarm reached this decision for the Hyderabad emergency operator. Do not mention API keys, JSON, or internal code.`,
  ].join('\n');

  let lastClassified: ReturnType<typeof formatGeminiError> | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are the briefing narrator for ReliefSwarm Hyderabad Emergency Operations. Summarize multi-agent logistics decisions in exactly 2 concise, plain-English operational sentences.',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const text = response.text?.trim();
      if (!text) {
        throw new Error('Empty Gemini response');
      }
      return { explanation: text, source: 'live' };
    } catch (err) {
      const classified = formatGeminiError(err);
      lastClassified = classified;
      if (classified.retryable && attempt === 0) {
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }
      console.warn('Gemini briefing failed, falling back to operational summary:', classified.message);
      break;
    }
  }

  return {
    explanation: fallbackText,
    source: 'mock',
    error: lastClassified?.message ?? 'Gemini API request failed.',
    errorStatus: lastClassified?.status ?? 502,
  };
}
