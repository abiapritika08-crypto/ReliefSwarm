import L from 'leaflet';
import {
  Crosshair,
  Layers,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import type {
  BlockedRoad,
  FloodZone,
  ReliefOrder,
  Shelter,
  Truck,
  Warehouse,
} from '../types.ts';

export interface MapHighlightTarget {
  lat: number;
  lng: number;
  label: string;
  severity: 'critical' | 'warning' | 'info' | 'resolved';
  key: string;
}

type FocusItem =
  | { kind: 'warehouse'; data: Warehouse }
  | { kind: 'shelter'; data: Shelter }
  | { kind: 'truck'; data: Truck }
  | { kind: 'flood'; data: FloodZone }
  | { kind: 'road'; data: BlockedRoad };

interface LayerVisibility {
  floods: boolean;
  roads: boolean;
  routes: boolean;
  warehouses: boolean;
  shelters: boolean;
  trucks: boolean;
}

interface HyderabadMapProps {
  warehouses: Warehouse[];
  shelters: Shelter[];
  trucks: Truck[];
  floodZones: FloodZone[];
  blockedRoads: BlockedRoad[];
  orders: ReliefOrder[];
  drawerOpen: boolean;
  timelineExpanded: boolean;
  alertHighlight?: MapHighlightTarget | null;
}

const HYDERABAD_CENTER: [number, number] = [17.382, 78.465];

function makeWarehouseIcon(id: string): L.DivIcon {
  return L.divIcon({
    className: 'custom-div-icon',
    iconSize: [38, 42],
    iconAnchor: [19, 19],
    html: `<div style="width:36px;height:36px;margin:0 auto;border-radius:10px;background:#071529;border:2px solid #22d3ee;color:#a5f3fc;display:flex;align-items:center;justify-content:center;box-shadow:0 0 18px rgba(34,211,238,0.45);"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z"/><path d="M6 18h12"/><path d="M6 14h12"/></svg></div><div style="margin-top:2px;text-align:center;font-size:10px;font-weight:700;color:#cffafe;text-shadow:0 1px 4px #000;">${id}</div>`,
  });
}

function makeShelterIcon(id: string, status: Shelter['status']): L.DivIcon {
  const isCritical = status === 'critical';
  const border = isCritical ? '#ef4444' : status === 'shortage' ? '#fb923c' : '#10b981';
  const text = isCritical ? '#fecaca' : status === 'shortage' ? '#fed7aa' : '#a7f3d0';
  const bg = isCritical ? '#450a0a' : status === 'shortage' ? '#431407' : '#062019';
  const glow = isCritical ? '0 0 18px rgba(239,68,68,0.55)' : '0 4px 14px rgba(0,0,0,0.7)';
  return L.divIcon({
    className: 'custom-div-icon',
    iconSize: [38, 42],
    iconAnchor: [19, 19],
    html: `<div style="width:36px;height:36px;margin:0 auto;border-radius:18px;background:${bg};border:2px solid ${border};color:${text};display:flex;align-items:center;justify-content:center;box-shadow:${glow};"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 6v12"/><path d="M6 12h12"/></svg></div><div style="margin-top:2px;text-align:center;font-size:10px;font-weight:700;color:${text};text-shadow:0 1px 4px #000;">${id}</div>`,
  });
}

function makeTruckIcon(truck: Truck): L.DivIcon {
  const active = truck.status === 'en_route' || truck.status === 'delivering';
  const border = active ? '#22d3ee' : '#64748b';
  const bg = active ? '#083344' : '#0f1a30';
  const fg = active ? '#ecfeff' : '#cbd5e1';
  const shadow = active
    ? '0 0 18px rgba(34,211,238,0.85)'
    : '0 3px 10px rgba(0,0,0,0.75)';
  return L.divIcon({
    className: 'custom-div-icon',
    iconSize: [64, 24],
    iconAnchor: [32, 12],
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:7px;background:${bg};border:1.5px solid ${border};color:${fg};font-size:10px;font-weight:700;white-space:nowrap;box-shadow:${shadow};"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>${truck.id}</div>`,
  });
}

function makePingIcon(severity: MapHighlightTarget['severity']): L.DivIcon {
  const color =
    severity === 'critical'
      ? '#ef4444'
      : severity === 'warning'
        ? '#fb923c'
        : '#22d3ee';
  return L.divIcon({
    className: 'custom-div-icon',
    iconSize: [56, 56],
    iconAnchor: [28, 28],
    html: `<div style="position:relative;width:56px;height:56px;display:flex;align-items:center;justify-content:center;"><div class="alert-target-ring" style="position:absolute;inset:0;border-radius:9999px;border:3px solid ${color};background:${color}22;"></div><div style="width:12px;height:12px;border-radius:9999px;background:${color};box-shadow:0 0 14px ${color};"></div></div>`,
  });
}

function MapController({
  focusCoords,
  resetSignal,
}: {
  focusCoords: [number, number] | null;
  resetSignal: number;
}) {
  const map = useMap();

  useEffect(() => {
    const invalidate = () => {
      map.invalidateSize({ animate: false });
    };
    invalidate();
    const rafId = requestAnimationFrame(invalidate);
    const timer1 = setTimeout(invalidate, 150);
    const timer2 = setTimeout(invalidate, 450);

    const container = map.getContainer();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => invalidate())
        : null;
    if (ro && container) {
      ro.observe(container);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer1);
      clearTimeout(timer2);
      ro?.disconnect();
    };
  }, [map]);

  useEffect(() => {
    if (focusCoords) {
      map.flyTo(focusCoords, 13, { duration: 0.65 });
    }
  }, [focusCoords, map]);

  useEffect(() => {
    if (resetSignal > 0) {
      map.flyTo(HYDERABAD_CENTER, 11.5, { duration: 0.55 });
    }
  }, [resetSignal, map]);

  return null;
}

function MapZoomButtons({
  onResetCenter,
}: {
  onResetCenter: () => void;
}) {
  const map = useMap();
  return (
    <div className="flex items-center gap-1 rounded-xl border border-slate-700/80 situation-glass p-1">
      <button
        type="button"
        onClick={() => map.zoomIn()}
        title="Zoom in"
        aria-label="Zoom in map"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-200 cursor-pointer"
      >
        <Plus className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => map.zoomOut()}
        title="Zoom out"
        aria-label="Zoom out map"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-200 cursor-pointer"
      >
        <Minus className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onResetCenter}
        title="Re-center Hyderabad map"
        aria-label="Re-center Hyderabad map"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-200 cursor-pointer"
      >
        <Crosshair className="h-4 w-4" />
      </button>
    </div>
  );
}

export function HyderabadMap({
  warehouses,
  shelters,
  trucks,
  floodZones,
  blockedRoads,
  orders,
  drawerOpen,
  timelineExpanded,
  alertHighlight,
}: HyderabadMapProps) {
  const [layersOpen, setLayersOpen] = useState(false);
  const [layers, setLayers] = useState<LayerVisibility>({
    floods: true,
    roads: true,
    routes: true,
    warehouses: true,
    shelters: true,
    trucks: true,
  });
  const [focusItem, setFocusItem] = useState<FocusItem | null>(null);
  const [focusCoords, setFocusCoords] = useState<[number, number] | null>(null);
  const [resetSignal, setResetSignal] = useState(0);

  const warehouseIcons = useMemo(() => {
    const map = new Map<string, L.DivIcon>();
    for (const wh of warehouses) {
      map.set(wh.id, makeWarehouseIcon(wh.id));
    }
    return map;
  }, [warehouses]);

  const activeFloods = floodZones.filter((f) => f.active);
  const activeBlocked = blockedRoads.filter((r) => r.active);
  const routeOrders = orders.filter(
    (o) =>
      (o.status === 'pending_approval' || o.status === 'en_route') &&
      o.route.length >= 2,
  );

  useEffect(() => {
    if (alertHighlight) {
      setFocusCoords([alertHighlight.lat, alertHighlight.lng]);
    }
  }, [alertHighlight]);

  const toggleLayer = (key: keyof LayerVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Sync live selected entity from updated SwarmState
  const liveFocusItem = useMemo<FocusItem | null>(() => {
    if (!focusItem) return null;
    switch (focusItem.kind) {
      case 'warehouse': {
        const w = warehouses.find((x) => x.id === focusItem.data.id);
        return w ? { kind: 'warehouse', data: w } : null;
      }
      case 'shelter': {
        const s = shelters.find((x) => x.id === focusItem.data.id);
        return s ? { kind: 'shelter', data: s } : null;
      }
      case 'truck': {
        const t = trucks.find((x) => x.id === focusItem.data.id);
        return t ? { kind: 'truck', data: t } : null;
      }
      case 'flood': {
        const f = floodZones.find((x) => x.id === focusItem.data.id);
        return f && f.active ? { kind: 'flood', data: f } : null;
      }
      case 'road': {
        const r = blockedRoads.find((x) => x.id === focusItem.data.id);
        return r && r.active ? { kind: 'road', data: r } : null;
      }
    }
  }, [focusItem, warehouses, shelters, trucks, floodZones, blockedRoads]);

  return (
    <div className="relative h-[480px] sm:h-[540px] md:h-[580px] lg:h-[calc(100vh-250px)] lg:min-h-[580px] w-full overflow-hidden rounded-2xl border border-cyan-500/25 bg-[#050A15] dark-osm-tiles shadow-[0_18px_42px_-16px_rgba(0,0,0,0.8)]">
      <MapContainer
        center={HYDERABAD_CENTER}
        zoom={11.5}
        zoomSnap={0.5}
        zoomControl={false}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%' }}
        className="h-full w-full z-0"
      >
        <MapController focusCoords={focusCoords} resetSignal={resetSignal} />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Map Zoom & Re-center Controls inside React-Leaflet context */}
        <div className="pointer-events-none absolute top-3 left-3 z-[420] flex flex-wrap items-center gap-2">
          <div className="pointer-events-auto">
            <MapZoomButtons
              onResetCenter={() => {
                setFocusCoords(null);
                setFocusItem(null);
                setResetSignal((n) => n + 1);
              }}
            />
          </div>

          <div className="pointer-events-auto relative">
            <button
              type="button"
              onClick={() => setLayersOpen((v) => !v)}
              aria-expanded={layersOpen}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 situation-glass px-3 py-2 text-xs font-medium text-slate-100 hover:border-cyan-400/50 hover:text-cyan-200 cursor-pointer whitespace-nowrap"
            >
              <Layers className="h-3.5 w-3.5 text-cyan-400" />
              Layers
            </button>

            <AnimatePresence>
              {layersOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 top-12 w-48 rounded-xl border border-cyan-500/30 situation-glass p-2.5 space-y-1 text-xs shadow-2xl"
                >
                  {(
                    [
                      ['floods', `Flood Zones (${activeFloods.length})`],
                      ['roads', `Blocked Roads (${activeBlocked.length})`],
                      ['routes', `Safe Routes (${routeOrders.length})`],
                      ['warehouses', `Depots (${warehouses.length})`],
                      ['shelters', `Shelters (${shelters.length})`],
                      ['trucks', `Trucks (${trucks.length})`],
                    ] as Array<[keyof LayerVisibility, string]>
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-800/60 cursor-pointer text-slate-200"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={layers[key]}
                        onChange={() => toggleLayer(key)}
                        className="accent-cyan-400 h-3.5 w-3.5 cursor-pointer"
                      />
                    </label>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="pointer-events-auto rounded-xl border border-slate-700/80 situation-glass px-3 py-2 text-xs tabular-nums">
            {activeFloods.length > 0 ? (
              <span className="text-red-300 font-semibold">
                {activeFloods.length} Flood Zones · {activeBlocked.length} Roads Closed
              </span>
            ) : (
              <span className="text-emerald-300 font-medium">
                Corridors Clear
              </span>
            )}
          </div>
        </div>

        {/* Flood Polygons */}
        {layers.floods &&
          activeFloods.map((fz) => {
            const centerLat =
              fz.coordinates.reduce((s, c) => s + c[0], 0) /
              fz.coordinates.length;
            const centerLng =
              fz.coordinates.reduce((s, c) => s + c[1], 0) /
              fz.coordinates.length;
            return (
              <Polygon
                key={fz.id}
                positions={fz.coordinates}
                eventHandlers={{
                  click: () => {
                    setFocusItem({ kind: 'flood', data: fz });
                    setFocusCoords([centerLat, centerLng]);
                  },
                }}
                pathOptions={{
                  color: '#ef4444',
                  weight: 2.5,
                  fillColor: '#dc2626',
                  fillOpacity: fz.severity === 'severe' ? 0.36 : 0.24,
                  dashArray: '6 4',
                  className: 'flood-zone-pulse',
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[190px]">
                    <div className="font-semibold text-red-400">
                      Flood Zone · {fz.severity.toUpperCase()}
                    </div>
                    <div className="text-slate-200">{fz.name}</div>
                    <div className="text-slate-400">Avoided by Routing Agent</div>
                  </div>
                </Popup>
              </Polygon>
            );
          })}

        {/* Blocked Roads */}
        {layers.roads &&
          activeBlocked.map((road) => {
            const mid =
              road.coordinates[Math.floor(road.coordinates.length / 2)] ??
              road.coordinates[0];
            return (
              <Polyline
                key={road.id}
                positions={road.coordinates}
                eventHandlers={{
                  click: () => {
                    setFocusItem({ kind: 'road', data: road });
                    if (mid) setFocusCoords(mid);
                  },
                }}
                pathOptions={{
                  color: '#f87171',
                  weight: 5,
                  opacity: 0.94,
                  dashArray: '8 8',
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[190px]">
                    <div className="font-semibold text-red-400">Road Blocked</div>
                    <div className="text-slate-200">{road.name}</div>
                    <div className="text-slate-400">{road.reason}</div>
                  </div>
                </Popup>
              </Polyline>
            );
          })}

        {/* Flowing Routes */}
        {layers.routes &&
          routeOrders.map((order) => (
            <div key={order.id}>
              {order.directRoute.length >= 2 && (
                <Polyline
                  positions={order.directRoute}
                  pathOptions={{
                    color: '#64748b',
                    weight: 2,
                    opacity: 0.45,
                    dashArray: '4 6',
                  }}
                />
              )}
              <Polyline
                positions={order.route}
                pathOptions={{
                  color: order.status === 'en_route' ? '#0891b2' : '#fb923c',
                  weight: order.status === 'en_route' ? 6 : 3.5,
                  opacity: 0.5,
                }}
              />
              <Polyline
                positions={order.route}
                pathOptions={{
                  color: order.status === 'en_route' ? '#22d3ee' : '#fb923c',
                  weight: order.status === 'en_route' ? 3.5 : 3,
                  opacity: 0.98,
                  className:
                    order.status === 'en_route' ? 'active-route-flow' : undefined,
                  dashArray:
                    order.status === 'pending_approval' ? '8 6' : undefined,
                }}
              >
                <Tooltip sticky>
                  <span className="tabular-nums text-xs">
                    {order.id} · {order.distanceKm} km · {order.etaMinutes} min (
                    {order.routeSource})
                  </span>
                </Tooltip>
              </Polyline>
            </div>
          ))}

        {/* Warehouses / Depots */}
        {layers.warehouses &&
          warehouses.map((wh) => (
            <Marker
              key={wh.id}
              position={[wh.lat, wh.lng]}
              icon={warehouseIcons.get(wh.id) ?? makeWarehouseIcon(wh.id)}
              eventHandlers={{
                click: () => {
                  setFocusItem({ kind: 'warehouse', data: wh });
                  setFocusCoords([wh.lat, wh.lng]);
                },
              }}
            >
              <Popup>
                <div className="text-xs space-y-1.5 min-w-[200px]">
                  <div className="font-semibold text-cyan-300">
                    {wh.id} · {wh.name}
                  </div>
                  <div className="text-slate-400">{wh.area}</div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 border-t border-slate-700 tabular-nums">
                    <span>Water: {wh.stock.water}</span>
                    <span>Food: {wh.stock.food}</span>
                    <span>Med: {wh.stock.medicine}</span>
                    <span>Blankets: {wh.stock.blankets}</span>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

        {/* Shelters */}
        {layers.shelters &&
          shelters.map((sh) => (
            <Marker
              key={sh.id}
              position={[sh.lat, sh.lng]}
              icon={makeShelterIcon(sh.id, sh.status)}
              eventHandlers={{
                click: () => {
                  setFocusItem({ kind: 'shelter', data: sh });
                  setFocusCoords([sh.lat, sh.lng]);
                },
              }}
            >
              <Popup>
                <div className="text-xs space-y-1.5 min-w-[205px]">
                  <div className="font-semibold text-slate-100">
                    {sh.id} · {sh.name}
                  </div>
                  <div className="text-slate-400">
                    {sh.area} · {sh.occupancy}/{sh.capacity} occupants ·{' '}
                    <span
                      className={
                        sh.status === 'critical'
                          ? 'text-red-400 font-semibold'
                          : sh.status === 'shortage'
                            ? 'text-orange-400 font-semibold'
                            : 'text-emerald-400'
                      }
                    >
                      {sh.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 border-t border-slate-700 tabular-nums">
                    <span>Water: {sh.stock.water}</span>
                    <span>Food: {sh.stock.food}</span>
                    <span>Med: {sh.stock.medicine}</span>
                    <span>Blankets: {sh.stock.blankets}</span>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

        {/* Fleet Trucks */}
        {layers.trucks &&
          trucks.map((truck) => (
            <Marker
              key={truck.id}
              position={[truck.lat, truck.lng]}
              icon={makeTruckIcon(truck)}
              zIndexOffset={truck.status === 'en_route' ? 500 : 100}
              eventHandlers={{
                click: () => {
                  setFocusItem({ kind: 'truck', data: truck });
                  setFocusCoords([truck.lat, truck.lng]);
                },
              }}
            >
              <Popup>
                <div className="text-xs space-y-1 min-w-[180px]">
                  <div className="font-semibold text-cyan-300">
                    {truck.id} · {truck.name}
                  </div>
                  <div className="text-slate-400">
                    Status: <span className="text-slate-200">{truck.status}</span> · Cap{' '}
                    {truck.capacity}
                  </div>
                  {truck.assignedOrderId && (
                    <div className="tabular-nums text-cyan-300">
                      Order {truck.assignedOrderId} · {truck.progressPct}% · ETA{' '}
                      {truck.etaMinutes ?? 0}m
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}

        {/* Brief Critical Alert Highlight Ping */}
        {alertHighlight && (
          <Marker
            key={alertHighlight.key}
            position={[alertHighlight.lat, alertHighlight.lng]}
            icon={makePingIcon(alertHighlight.severity)}
            zIndexOffset={900}
          />
        )}
      </MapContainer>

      {/* Click-to-Focus Details Inspector Card */}
      <AnimatePresence>
        {liveFocusItem && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto absolute bottom-14 left-3 z-[420] w-[290px] max-w-[calc(100%-1.5rem)] rounded-2xl border border-cyan-400/35 situation-glass p-3.5 text-xs shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="font-semibold text-cyan-300 truncate">
                {liveFocusItem.kind === 'warehouse' &&
                  `${liveFocusItem.data.id} · ${liveFocusItem.data.name}`}
                {liveFocusItem.kind === 'shelter' &&
                  `${liveFocusItem.data.id} · ${liveFocusItem.data.name}`}
                {liveFocusItem.kind === 'truck' &&
                  `${liveFocusItem.data.id} · ${liveFocusItem.data.name}`}
                {liveFocusItem.kind === 'flood' && liveFocusItem.data.name}
                {liveFocusItem.kind === 'road' && liveFocusItem.data.name}
              </div>
              <button
                type="button"
                onClick={() => setFocusItem(null)}
                aria-label="Close focus inspector"
                className="text-slate-400 hover:text-slate-100 cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {liveFocusItem.kind === 'warehouse' && (
              <div className="mt-2 space-y-1.5 text-slate-300 tabular-nums">
                <div className="text-slate-400">{liveFocusItem.data.area}</div>
                <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800">
                  <span>Water: {liveFocusItem.data.stock.water}</span>
                  <span>Food: {liveFocusItem.data.stock.food}</span>
                  <span>Medicine: {liveFocusItem.data.stock.medicine}</span>
                  <span>Blankets: {liveFocusItem.data.stock.blankets}</span>
                </div>
              </div>
            )}

            {liveFocusItem.kind === 'shelter' && (
              <div className="mt-2 space-y-1.5 text-slate-300 tabular-nums">
                <div className="text-slate-400">
                  {liveFocusItem.data.area} · {liveFocusItem.data.occupancy}/
                  {liveFocusItem.data.capacity} occ ·{' '}
                  <span
                    className={
                      liveFocusItem.data.status === 'critical'
                        ? 'text-red-400 font-semibold'
                        : liveFocusItem.data.status === 'shortage'
                          ? 'text-orange-400 font-semibold'
                          : 'text-emerald-400 font-semibold'
                    }
                  >
                    {liveFocusItem.data.status.toUpperCase()}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800">
                  <span>Water: {liveFocusItem.data.stock.water}</span>
                  <span>Food: {liveFocusItem.data.stock.food}</span>
                  <span>Medicine: {liveFocusItem.data.stock.medicine}</span>
                  <span>Blankets: {liveFocusItem.data.stock.blankets}</span>
                </div>
              </div>
            )}

            {liveFocusItem.kind === 'truck' && (
              <div className="mt-2 space-y-1 text-slate-300 tabular-nums">
                <div>
                  Home: {liveFocusItem.data.homeArea} · Cap{' '}
                  {liveFocusItem.data.capacity}
                </div>
                <div className="text-cyan-300 font-medium">
                  Status: {liveFocusItem.data.status}
                  {liveFocusItem.data.assignedOrderId
                    ? ` · ${liveFocusItem.data.assignedOrderId} (${liveFocusItem.data.progressPct}%, ETA ${liveFocusItem.data.etaMinutes ?? 0}m)`
                    : ''}
                </div>
              </div>
            )}

            {liveFocusItem.kind === 'flood' && (
              <div className="mt-1.5 text-red-300">
                Severity: {liveFocusItem.data.severity.toUpperCase()} · Routing
                Agent bypasses this polygon.
              </div>
            )}

            {liveFocusItem.kind === 'road' && (
              <div className="mt-1.5 text-red-300">
                {liveFocusItem.data.reason}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Map Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[410] max-w-[calc(100%-1.5rem)]">
        <div className="pointer-events-auto flex flex-wrap items-center gap-x-3.5 gap-y-1.5 rounded-xl border border-slate-700/80 situation-glass px-3 py-2 text-[11px] text-slate-200">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-cyan-400 bg-[#071529]" />
            Depots ({warehouses.length})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full border border-emerald-400 bg-[#062019]" />
            Shelters ({shelters.length})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-3.5 rounded-sm border border-cyan-400 bg-[#083344]" />
            Trucks ({trucks.length})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-cyan-400" />
            Active Safe Route
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-red-500/50 border border-red-400" />
            Flood / Blocked
          </span>
        </div>
      </div>
    </div>
  );
}
