import {
  BarChart3,
  Boxes,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  CloudLightning,
  CloudRain,
  Cpu,
  Home,
  Map as MapIcon,
  Radio,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AgentSwarmDiagram } from './components/AgentSwarmDiagram.tsx';
import {
  AnalyticsCharts,
  DepotSupplyHeatmapCard,
  ShelterStockChartCard,
  WarehouseStockChartCard,
} from './components/AnalyticsCharts.tsx';
import {
  ActivityLogPanel,
  AlertsPanel,
  AlertToasts,
  FloatingKpiDock,
  IncidentDrawer,
  InventoryPanel,
  OrdersPanel,
  PendingApprovalsPanel,
  WeatherPanel,
} from './components/CommandPanels.tsx';
import {
  HyderabadMap,
  type MapHighlightTarget,
} from './components/HyderabadMap.tsx';
import { HeroStrip, RevealSection } from './components/HeroStrip.tsx';
import { HomePage } from './components/HomePage.tsx';
import { MissionTimeline } from './components/MissionTimeline.tsx';
import { SupplyFlowDiagram } from './components/SupplyFlowDiagram.tsx';
import type { AlertItem, BlockedRoad, SwarmState } from './types.ts';

export type DashboardView =
  | 'command'
  | 'orders'
  | 'inventory'
  | 'swarm'
  | 'analytics';

interface NavViewItem {
  id: DashboardView;
  label: string;
  mobileLabel: string;
  title: string;
  icon: typeof MapIcon;
}

const NAV_VIEWS: NavViewItem[] = [
  {
    id: 'command',
    label: 'Situation Room',
    mobileLabel: 'Map',
    title: 'Hyderabad Live Situation Room',
    icon: MapIcon,
  },
  {
    id: 'orders',
    label: 'Orders Kanban',
    mobileLabel: 'Orders',
    title: 'Relief Orders Kanban & Dispatch',
    icon: ClipboardList,
  },
  {
    id: 'inventory',
    label: 'Inventory & Flow',
    mobileLabel: 'Stock',
    title: 'Depot Inventory, Heatmap & Supply Flow',
    icon: Boxes,
  },
  {
    id: 'swarm',
    label: 'Agent Swarm',
    mobileLabel: 'Swarm',
    title: 'Autonomous Agent Swarm Network',
    icon: Cpu,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    mobileLabel: 'Stats',
    title: 'Operations Analytics & Telemetry',
    icon: BarChart3,
  },
];

async function fetchApiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...init?.headers,
    },
  });
  const contentType = res.headers.get('content-type') ?? '';
  const rawText = await res.text();
  const trimmed = rawText.trimStart();
  const looksLikeJson =
    contentType.includes('application/json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[');

  if (!looksLikeJson) {
    if (!res.ok) {
      throw new Error(
        `Request to ${url} failed with HTTP ${res.status} (non-JSON response).`,
      );
    }
    throw new Error(
      `API endpoint ${url} returned HTML instead of JSON. Please verify the ReliefSwarm backend server is running.`,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(
      `Invalid JSON received from ${url} (HTTP ${res.status}).`,
    );
  }

  if (!res.ok) {
    const errMsg =
      typeof parsed === 'object' &&
      parsed !== null &&
      'error' in parsed &&
      typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `HTTP ${res.status}`;
    throw new Error(errMsg);
  }

  return parsed as T;
}

function resolveAlertLocation(
  alert: AlertItem,
  state: SwarmState,
): { lat: number; lng: number } {
  const txt = `${alert.title} ${alert.message}`.toLowerCase();
  const matchedShelter = state.shelters.find(
    (s) =>
      txt.includes(s.name.toLowerCase()) ||
      txt.includes(s.area.toLowerCase()) ||
      txt.includes(s.id.toLowerCase()),
  );
  if (matchedShelter) {
    return { lat: matchedShelter.lat, lng: matchedShelter.lng };
  }

  const matchedWarehouse = state.warehouses.find(
    (w) =>
      txt.includes(w.name.toLowerCase()) ||
      txt.includes(w.area.toLowerCase()) ||
      txt.includes(w.id.toLowerCase()),
  );
  if (matchedWarehouse) {
    return { lat: matchedWarehouse.lat, lng: matchedWarehouse.lng };
  }

  const matchedTruck = state.trucks.find((t) =>
    txt.includes(t.id.toLowerCase()),
  );
  if (matchedTruck) {
    return { lat: matchedTruck.lat, lng: matchedTruck.lng };
  }

  // Default to active flood zone center (Musi Basin) or Hyderabad center
  const activeFz = state.floodZones.find((f) => f.active) ?? state.floodZones[0];
  if (activeFz && activeFz.coordinates.length > 0) {
    const lat =
      activeFz.coordinates.reduce((s, c) => s + c[0], 0) /
      activeFz.coordinates.length;
    const lng =
      activeFz.coordinates.reduce((s, c) => s + c[1], 0) /
      activeFz.coordinates.length;
    return { lat, lng };
  }
  return { lat: 17.392, lng: 78.465 };
}

export default function App() {
  const [page, setPage] = useState<'home' | 'dashboard'>('home');
  const [state, setState] = useState<SwarmState | null>(null);
  const [activeView, setActiveView] = useState<DashboardView>('command');
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [timelineExpanded, setTimelineExpanded] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<'incident' | 'timeline'>(
    'incident',
  );
  const [wsConnected, setWsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [weatherRefreshing, setWeatherRefreshing] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [liveClock, setLiveClock] = useState<string>(() =>
    new Date().toLocaleTimeString('en-IN', { hour12: false }),
  );
  const [toasts, setToasts] = useState<AlertItem[]>([]);
  const [alertHighlight, setAlertHighlight] =
    useState<MapHighlightTarget | null>(null);

  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seenAlertIdsRef = useRef<Set<string>>(new Set());
  const alertsInitializedRef = useRef(false);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasLoadedRef = useRef(false);

  // Live ticking clock in status ribbon
  useEffect(() => {
    const id = setInterval(() => {
      setLiveClock(new Date().toLocaleTimeString('en-IN', { hour12: false }));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const fetchInitialState = useCallback(async () => {
    try {
      const data = await fetchApiJson<SwarmState>('/api/state');
      hasLoadedRef.current = true;
      setState(data);
      setBannerError(null);
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Unable to reach ReliefSwarm server',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchInitialState();
  }, [fetchInitialState]);

  useEffect(() => {
    let active = true;
    let socket: WebSocket | null = null;

    const connect = () => {
      if (!active) return;
      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProto}//${window.location.host}/ws`;
      socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        if (!active) return;
        setWsConnected(true);
      };

      socket.onmessage = (event) => {
        if (!active) return;
        try {
          const nextState = JSON.parse(String(event.data)) as SwarmState;
          setState(nextState);
          if (!hasLoadedRef.current) {
            hasLoadedRef.current = true;
            setBannerError(null);
          }
          setLoading(false);
        } catch {
          // Ignore malformed frame
        }
      };

      socket.onclose = () => {
        if (!active) return;
        setWsConnected(false);
        reconnectTimerRef.current = setTimeout(connect, 1500);
      };

      socket.onerror = () => {
        if (!active) return;
        setWsConnected(false);
      };
    };

    connect();

    return () => {
      active = false;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (
        socket &&
        (socket.readyState === WebSocket.OPEN ||
          socket.readyState === WebSocket.CONNECTING)
      ) {
        socket.close();
      }
    };
  }, []);

  const triggerMapHighlight = useCallback(
    (lat: number, lng: number, label: string, severity: AlertItem['severity']) => {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
      setAlertHighlight({
        lat,
        lng,
        label,
        severity,
        key: `${Date.now()}-${label}`,
      });
      highlightTimerRef.current = setTimeout(() => {
        setAlertHighlight(null);
      }, 4500);
    },
    [],
  );

  // Trigger severity-coded toasts + brief map highlight when real new alerts arrive
  useEffect(() => {
    if (!state) return;
    if (!alertsInitializedRef.current) {
      for (const a of state.alerts) {
        seenAlertIdsRef.current.add(a.id);
      }
      alertsInitializedRef.current = true;
      return;
    }

    const freshAlerts = state.alerts.filter(
      (a) => !seenAlertIdsRef.current.has(a.id),
    );
    if (freshAlerts.length === 0) return;

    for (const a of freshAlerts) {
      seenAlertIdsRef.current.add(a.id);
    }

    setToasts((prev) => [...freshAlerts, ...prev].slice(0, 3));

    const newestCritical =
      freshAlerts.find((a) => a.severity === 'critical') ?? freshAlerts[0];
    if (newestCritical && newestCritical.severity === 'critical') {
      const coords = resolveAlertLocation(newestCritical, state);
      triggerMapHighlight(
        coords.lat,
        coords.lng,
        newestCritical.title,
        newestCritical.severity,
      );
    }

    const timer = setTimeout(() => {
      const ids = new Set(freshAlerts.map((a) => a.id));
      setToasts((prev) => prev.filter((t) => !ids.has(t.id)));
    }, 5000);
    return () => clearTimeout(timer);
  }, [state, triggerMapHighlight]);

  const handleFocusAlert = (alert: AlertItem) => {
    if (!state) return;
    const coords = resolveAlertLocation(alert, state);
    triggerMapHighlight(coords.lat, coords.lng, alert.title, alert.severity);
    if (activeView !== 'command') {
      setActiveView('command');
    }
  };

  const handleFocusRoad = (road: BlockedRoad) => {
    const mid =
      road.coordinates[Math.floor(road.coordinates.length / 2)] ??
      road.coordinates[0];
    if (mid) {
      triggerMapHighlight(mid[0], mid[1], road.name, 'critical');
      if (activeView !== 'command') {
        setActiveView('command');
      }
    }
  };

  const handleSimulateFlood = async () => {
    setActionBusy(true);
    setBannerError(null);
    try {
      const data = await fetchApiJson<{
        ok?: boolean;
        state?: SwarmState;
        error?: string;
      }>('/api/simulate/flood', { method: 'POST' });
      if (data.state) setState(data.state);
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Failed to start flood simulation',
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleReset = async () => {
    setActionBusy(true);
    setBannerError(null);
    try {
      const data = await fetchApiJson<{
        ok?: boolean;
        state?: SwarmState;
        error?: string;
      }>('/api/simulate/reset', { method: 'POST' });
      if (data.state) {
        setState(data.state);
        setToasts([]);
        setAlertHighlight(null);
      }
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to reset state');
    } finally {
      setActionBusy(false);
    }
  };

  const handleApprove = async (orderId: string) => {
    setBusyOrderId(orderId);
    setBannerError(null);
    try {
      const data = await fetchApiJson<{
        ok?: boolean;
        state?: SwarmState;
        error?: string;
      }>(`/api/orders/${encodeURIComponent(orderId)}/approve`, {
        method: 'POST',
      });
      if (data.state) setState(data.state);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Approval failed');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleReject = async (orderId: string) => {
    setBusyOrderId(orderId);
    setBannerError(null);
    try {
      const data = await fetchApiJson<{
        ok?: boolean;
        state?: SwarmState;
        error?: string;
      }>(`/api/orders/${encodeURIComponent(orderId)}/reject`, {
        method: 'POST',
      });
      if (data.state) setState(data.state);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Rejection failed');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleExplain = async (orderId: string) => {
    setBusyOrderId(orderId);
    setBannerError(null);
    try {
      const data = await fetchApiJson<{
        ok?: boolean;
        state?: SwarmState;
        error?: string;
      }>(`/api/orders/${encodeURIComponent(orderId)}/explain`, {
        method: 'POST',
      });
      if (data.state) setState(data.state);
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Explanation refresh failed',
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleRefreshWeather = async () => {
    setWeatherRefreshing(true);
    setBannerError(null);
    try {
      const data = await fetchApiJson<{ state?: SwarmState }>(
        '/api/weather/refresh',
        { method: 'POST' },
      );
      if (data.state) setState(data.state);
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Weather refresh failed',
      );
    } finally {
      setWeatherRefreshing(false);
    }
  };

  const pendingOrder = state?.orders.find(
    (o) => o.status === 'pending_approval',
  );
  const currentViewMeta =
    NAV_VIEWS.find((v) => v.id === activeView) ?? NAV_VIEWS[0];

  const launchCommandCenter = useCallback(() => {
    setPage('dashboard');
    setActiveView('command');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {page === 'home' ? (
        <HomePage onLaunchCommandCenter={launchCommandCenter} />
      ) : (
        <div className="min-h-screen bg-[#050A15] text-slate-100 flex overflow-x-hidden">
        {/* Left: Slim Collapsible Icon Sidebar with Labels on Hover */}
        <aside
          aria-label="Primary Sidebar Navigation"
          className={`hidden md:flex shrink-0 flex-col justify-between sticky top-0 h-screen border-r border-slate-800/90 bg-[#070E1F]/98 py-4 transition-all duration-200 z-[520] ${
            sidebarExpanded ? 'w-[214px] px-3.5' : 'w-[70px] px-2.5'
          }`}
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveView('command')}
                className="flex items-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-lg"
                title="ReliefSwarm Situation Room"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/45 bg-cyan-500/15 shadow-[0_0_18px_rgba(34,211,238,0.28)]">
                  <Radio className="h-4 w-4 text-cyan-300" />
                </span>
                {sidebarExpanded && (
                  <span className="text-base font-bold tracking-tight text-slate-50 whitespace-nowrap">
                    ReliefSwarm
                  </span>
                )}
              </button>
            </div>

            <nav className="flex flex-col gap-2" aria-label="Dashboard Views">
              {NAV_VIEWS.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                const pendingCount =
                  item.id === 'orders' ? state?.kpis.awaitingApproval ?? 0 : 0;

                return (
                  <div key={item.id} className="relative group">
                    <button
                      type="button"
                      onClick={() => setActiveView(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={item.label}
                      className={`relative w-full min-h-[44px] flex items-center ${
                        sidebarExpanded
                          ? 'justify-between px-3'
                          : 'justify-center px-2'
                      } gap-3 rounded-xl py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                        isActive
                          ? 'text-cyan-200'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/45'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="sidebar-active-indicator"
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-xl border border-cyan-400/50 bg-cyan-500/15 shadow-[0_0_20px_rgba(34,211,238,0.18)]"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-3 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-cyan-300' : 'text-slate-400'
                          }`}
                        />
                        {sidebarExpanded && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </span>
                      {pendingCount > 0 && (
                        <span
                          className={`relative z-10 text-xs font-bold tabular-nums text-orange-300 ${
                            sidebarExpanded
                              ? ''
                              : 'absolute top-1.5 right-1.5 text-[10px]'
                          }`}
                        >
                          {pendingCount}
                        </span>
                      )}
                    </button>

                    {/* Hover label tooltip when slim sidebar is collapsed */}
                    {!sidebarExpanded && (
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute left-[64px] top-1/2 -translate-y-1/2 z-[700] opacity-0 group-hover:opacity-100 transition-opacity duration-150 whitespace-nowrap rounded-lg border border-cyan-400/35 bg-[#070E1F] px-2.5 py-1.5 text-xs font-medium text-slate-100 shadow-xl"
                      >
                        {item.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3 border-t border-slate-800/80 pt-3">
            <div
              className={`flex items-center ${
                sidebarExpanded ? 'justify-between px-1.5' : 'justify-center'
              } gap-2 text-xs`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block h-2 w-2 rounded-full shrink-0 ${
                    wsConnected ? 'bg-emerald-400' : 'bg-orange-400'
                  }`}
                />
                {sidebarExpanded && (
                  <span
                    className={
                      wsConnected ? 'text-emerald-300' : 'text-orange-300'
                    }
                  >
                    {wsConnected ? 'WS Live' : 'WS Reconnecting'}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSidebarExpanded((v) => !v)}
              aria-label={
                sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'
              }
              className="w-full min-h-[38px] flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#050A15] px-2.5 py-1.5 text-xs text-slate-300 hover:border-cyan-400/45 hover:text-cyan-200 cursor-pointer"
            >
              {sidebarExpanded ? (
                <>
                  <ChevronLeft className="h-4 w-4 shrink-0" />
                  <span>Collapse</span>
                </>
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0" />
              )}
            </button>
          </div>
        </aside>

        {/* Main Shell */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Sticky Top Navbar with Logo, Smooth Active-Link Highlight, Weather Chip, Simulation Controls & Clock */}
          <header className="sticky top-0 z-[500] border-b border-cyan-500/20 bg-[#050B18]/92 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveView('command')}
                  className="inline-flex items-center gap-2 text-sm sm:text-base font-bold tracking-tight text-slate-50 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-lg"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-400/45 bg-cyan-500/15 shadow-[0_0_14px_rgba(34,211,238,0.28)]">
                    <Radio className="h-3.5 w-3.5 text-cyan-300" />
                  </span>
                  <span>ReliefSwarm</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPage('home');
                    window.scrollTo({ top: 0, behavior: 'auto' });
                  }}
                  title="Back to Home Page"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#071022]/85 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400/45 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
                >
                  <Home className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Home</span>
                </button>

                {/* Sticky Header Active-Link Navigation */}
                <nav
                  aria-label="Top Navigation"
                  className="hidden lg:flex items-center gap-1 rounded-xl border border-slate-800/80 bg-[#071022]/85 p-1"
                >
                  {NAV_VIEWS.map((item) => {
                    const isActive = activeView === item.id;
                    const pendingCount =
                      item.id === 'orders'
                        ? state?.kpis.awaitingApproval ?? 0
                        : 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveView(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`relative rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                          isActive
                            ? 'text-cyan-100'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="header-active-link"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="absolute inset-0 rounded-lg border border-cyan-400/45 bg-cyan-500/20 shadow-[0_0_16px_rgba(34,211,238,0.18)]"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          <span>{item.label}</span>
                          {pendingCount > 0 && (
                            <span className="tabular-nums text-[10px] font-bold text-orange-300">
                              ({pendingCount})
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </nav>

                <div className="hidden 2xl:flex items-center gap-2 text-xs text-slate-400">
                  <span className="font-semibold text-slate-200 truncate">
                    {currentViewMeta.title}
                  </span>
                  {state && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        weather:{state.serviceModes.weather} / routing:
                        {state.serviceModes.routing} / ai:{state.serviceModes.ai}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {/* Live Weather Status Ribbon Chip */}
                {state && (
                  <div className="hidden xl:flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0A1326] px-3 py-1.5 text-xs">
                    <CloudRain
                      className={`h-3.5 w-3.5 shrink-0 ${
                        state.weather.hazardLevel === 'severe'
                          ? 'text-red-400'
                          : state.weather.hazardLevel === 'advisory'
                            ? 'text-orange-400'
                            : 'text-cyan-400'
                      }`}
                    />
                    <span className="tabular-nums font-semibold text-slate-100">
                      {state.weather.temperatureC}°C
                    </span>
                    <span className="text-slate-300 truncate max-w-[145px]">
                      {state.weather.conditionLabel}
                    </span>
                    <span className="tabular-nums text-cyan-300">
                      {state.weather.rainMm} mm/h
                    </span>
                    <span className="text-slate-400">
                      ({state.weather.source})
                    </span>
                    {state.weather.simulatedStorm && (
                      <span className="font-semibold text-red-400">
                        simulated storm
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleRefreshWeather}
                      disabled={weatherRefreshing}
                      title="Refresh Open-Meteo weather"
                      aria-label="Refresh weather"
                      className="text-slate-400 hover:text-cyan-300 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${
                          weatherRefreshing ? 'animate-spin' : ''
                        }`}
                      />
                    </button>
                  </div>
                )}

                {/* Live Clock */}
                <div className="hidden sm:flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0A1326] px-2.5 py-1.5 text-xs tabular-nums text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-cyan-400" />
                  <span>{liveClock} IST</span>
                </div>

                {/* Primary Simulation Controls */}
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  disabled={actionBusy}
                  onClick={handleSimulateFlood}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-500 shadow-[0_0_16px_rgba(220,38,38,0.3)] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-red-400"
                >
                  <CloudLightning className="h-3.5 w-3.5" />
                  Simulate Flood
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  disabled={actionBusy}
                  onClick={handleReset}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B152A] px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:border-cyan-400/45 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </motion.button>
              </div>
            </div>
          </header>

          {/* Short Hero Strip Above the Dashboard */}
          <HeroStrip
            floodActive={state?.floodActive ?? false}
            simulationPhase={state?.simulationPhase ?? 'standby'}
          />

          {/* Severity-Coded Floating Alert Toasts */}
          <AlertToasts
            toasts={toasts}
            onDismiss={(id) =>
              setToasts((prev) => prev.filter((t) => t.id !== id))
            }
            onFocusAlert={handleFocusAlert}
          />

          {/* Error Banner */}
          {bannerError && (
            <div className="px-4 pt-3 sm:px-6">
              <div
                role="alert"
                className="rounded-xl border border-red-500/45 bg-red-950/60 px-4 py-3 text-xs text-red-200 flex items-center justify-between gap-3"
              >
                <span>{bannerError}</span>
                <button
                  type="button"
                  onClick={() => void fetchInitialState()}
                  className="rounded-lg border border-red-400/40 px-2.5 py-1 text-xs font-semibold text-red-100 hover:bg-red-900/50 cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {/* Main Content Area */}
          {loading || !state ? (
            <div className="p-4 sm:p-6 space-y-4">
              <div className="h-[520px] animate-pulse rounded-2xl border border-slate-800 bg-[#0B152A]" />
              <div className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-[#0B152A]" />
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {activeView === 'command' && (
                <motion.main
                  key="view-command"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="flex-1 flex flex-col gap-3 p-3 sm:p-4 pb-20 md:pb-4"
                >
                  {/* Top KPI Dock positioned above the map so it never covers map markers */}
                  <FloatingKpiDock kpis={state.kpis} drawerOpen={drawerOpen} />

                  {/* Unobstructed Map Stage + Collapsible Side Incident Drawer */}
                  <div className="flex flex-col md:flex-row gap-3 items-stretch">
                    <div className="relative flex-1 min-w-0">
                      <HyderabadMap
                        warehouses={state.warehouses}
                        shelters={state.shelters}
                        trucks={state.trucks}
                        floodZones={state.floodZones}
                        blockedRoads={state.blockedRoads}
                        orders={state.orders}
                        drawerOpen={drawerOpen}
                        timelineExpanded={timelineExpanded}
                        alertHighlight={alertHighlight}
                      />

                      {!drawerOpen && (
                        <IncidentDrawer
                          open={drawerOpen}
                          onToggle={() => setDrawerOpen((v) => !v)}
                          pendingOrder={pendingOrder}
                          floodActive={state.floodActive}
                          simulationPhase={state.simulationPhase}
                          floodZones={state.floodZones}
                          blockedRoads={state.blockedRoads}
                          alerts={state.alerts}
                          busyOrderId={busyOrderId}
                          onApprove={handleApprove}
                          onReject={handleReject}
                          onFocusAlert={handleFocusAlert}
                          onFocusRoad={handleFocusRoad}
                        />
                      )}
                    </div>

                    {drawerOpen && (
                      <IncidentDrawer
                        open={drawerOpen}
                        onToggle={() => setDrawerOpen((v) => !v)}
                        pendingOrder={pendingOrder}
                        floodActive={state.floodActive}
                        simulationPhase={state.simulationPhase}
                        floodZones={state.floodZones}
                        blockedRoads={state.blockedRoads}
                        alerts={state.alerts}
                        busyOrderId={busyOrderId}
                        onApprove={handleApprove}
                        onReject={handleReject}
                        onFocusAlert={handleFocusAlert}
                        onFocusRoad={handleFocusRoad}
                      />
                    )}
                  </div>

                  {/* Desktop Mission Flowchart Timeline below the map */}
                  <div className="hidden md:block">
                    <MissionTimeline
                      state={state}
                      expanded={timelineExpanded}
                      onToggleExpand={() => setTimelineExpanded((v) => !v)}
                    />
                  </div>

                  {/* Mobile Stacked / Switchable Operational Sheets */}
                  <div className="p-3 space-y-3 md:hidden">
                    <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-[#0A1326] p-1">
                      <button
                        type="button"
                        onClick={() => setMobileSheet('incident')}
                        className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          mobileSheet === 'incident'
                            ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                            : 'text-slate-400'
                        }`}
                      >
                        Incidents &amp; Approval
                      </button>
                      <button
                        type="button"
                        onClick={() => setMobileSheet('timeline')}
                        className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          mobileSheet === 'timeline'
                            ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                            : 'text-slate-400'
                        }`}
                      >
                        Mission Flowchart
                      </button>
                    </div>

                    {mobileSheet === 'incident' ? (
                      <div className="space-y-3">
                        <PendingApprovalsPanel
                          pendingOrder={pendingOrder}
                          floodActive={state.floodActive}
                          simulationPhase={state.simulationPhase}
                          floodZones={state.floodZones}
                          blockedRoads={state.blockedRoads}
                          busyOrderId={busyOrderId}
                          onApprove={handleApprove}
                          onReject={handleReject}
                        />
                        <AlertsPanel
                          alerts={state.alerts}
                          blockedRoads={state.blockedRoads}
                          onFocusAlert={handleFocusAlert}
                          onFocusRoad={handleFocusRoad}
                        />
                      </div>
                    ) : (
                      <MissionTimeline
                        state={state}
                        expanded={timelineExpanded}
                        onToggleExpand={() => setTimelineExpanded((v) => !v)}
                      />
                    )}
                  </div>
                </motion.main>
              )}

              {activeView === 'orders' && (
                <motion.main
                  key="view-orders"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="mx-auto w-full max-w-[1600px] flex-1 p-4 pb-6 md:p-6 space-y-6"
                >
                  {pendingOrder && (
                    <RevealSection>
                      <PendingApprovalsPanel
                        pendingOrder={pendingOrder}
                        floodActive={state.floodActive}
                        simulationPhase={state.simulationPhase}
                        floodZones={state.floodZones}
                        blockedRoads={state.blockedRoads}
                        busyOrderId={busyOrderId}
                        onApprove={handleApprove}
                        onReject={handleReject}
                      />
                    </RevealSection>
                  )}

                  <RevealSection>
                    <OrdersPanel
                      orders={state.orders}
                      trucks={state.trucks}
                      busyOrderId={busyOrderId}
                      onApprove={handleApprove}
                      onReject={handleReject}
                      onExplain={handleExplain}
                    />
                  </RevealSection>

                  <RevealSection>
                    <MissionTimeline state={state} />
                  </RevealSection>
                </motion.main>
              )}

              {activeView === 'inventory' && (
                <motion.main
                  key="view-inventory"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="mx-auto w-full max-w-[1600px] flex-1 p-4 pb-6 md:p-6 space-y-6"
                >
                  <RevealSection className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <WarehouseStockChartCard warehouses={state.warehouses} />
                    <ShelterStockChartCard shelters={state.shelters} />
                  </RevealSection>

                  <RevealSection>
                    <DepotSupplyHeatmapCard
                      warehouses={state.warehouses}
                      shelters={state.shelters}
                    />
                  </RevealSection>

                  <RevealSection>
                    <SupplyFlowDiagram
                      warehouses={state.warehouses}
                      orders={state.orders}
                    />
                  </RevealSection>

                  <RevealSection>
                    <InventoryPanel
                      warehouses={state.warehouses}
                      shelters={state.shelters}
                    />
                  </RevealSection>
                </motion.main>
              )}

              {activeView === 'swarm' && (
                <motion.main
                  key="view-swarm"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="mx-auto w-full max-w-[1600px] flex-1 p-4 pb-6 md:p-6 space-y-6"
                >
                  <RevealSection>
                    <AgentSwarmDiagram
                      agents={state.agents}
                      activityLog={state.activityLog}
                    />
                  </RevealSection>
                  <RevealSection>
                    <ActivityLogPanel
                      activityLog={state.activityLog}
                      maxHeightClass="max-h-[460px]"
                    />
                  </RevealSection>
                </motion.main>
              )}

              {activeView === 'analytics' && (
                <motion.main
                  key="view-analytics"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="mx-auto w-full max-w-[1600px] flex-1 p-4 pb-6 md:p-6 space-y-6"
                >
                  <RevealSection>
                    <AnalyticsCharts
                      warehouses={state.warehouses}
                      trucks={state.trucks}
                      orders={state.orders}
                    />
                  </RevealSection>

                  <RevealSection>
                    <SupplyFlowDiagram
                      warehouses={state.warehouses}
                      orders={state.orders}
                    />
                  </RevealSection>

                  <RevealSection className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-5 space-y-5">
                      <WeatherPanel
                        weather={state.weather}
                        onRefresh={handleRefreshWeather}
                        refreshing={weatherRefreshing}
                      />
                      <AlertsPanel
                        alerts={state.alerts}
                        blockedRoads={state.blockedRoads}
                        onFocusAlert={handleFocusAlert}
                        onFocusRoad={handleFocusRoad}
                      />
                    </div>
                    <div className="lg:col-span-7">
                      <ActivityLogPanel
                        activityLog={state.activityLog}
                        maxHeightClass="max-h-[480px]"
                      />
                    </div>
                  </RevealSection>
                </motion.main>
              )}
            </AnimatePresence>
          )}

          {/* Simple Footer */}
          <footer className="border-t border-slate-800/80 bg-[#040914]/90 px-4 py-3 sm:px-6 mb-16 md:mb-0">
            <div className="mx-auto flex max-w-[1640px] flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-200">
                  ReliefSwarm
                </span>
                <span aria-hidden="true">·</span>
                <span>Hyderabad Disaster Response &amp; Supply Command</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 tabular-nums">
                <span>
                  Weather: {state?.weather.source ?? 'open-meteo'} · Routing:{' '}
                  {state?.serviceModes.routing ?? 'live'} · Map: OpenStreetMap
                </span>
                <span aria-hidden="true" className="hidden sm:inline">
                  ·
                </span>
                <span className="text-slate-500">
                  Simulated disaster response workspace
                </span>
              </div>
            </div>
          </footer>
        </div>

        {/* Mobile Fixed Bottom Navigation Bar */}
        <nav
          aria-label="Mobile Navigation"
          className="fixed bottom-0 inset-x-0 z-[550] grid grid-cols-5 border-t border-slate-800/90 bg-[#050A15]/95 backdrop-blur-md md:hidden"
        >
          {NAV_VIEWS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const pendingCount =
              item.id === 'orders' ? state?.kpis.awaitingApproval ?? 0 : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative min-h-[58px] flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive ? 'text-cyan-300' : 'text-slate-400'
                }`}
              >
                <div className="relative">
                  <Icon className="h-4 w-4" />
                  {pendingCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 text-[10px] font-bold tabular-nums text-orange-400">
                      {pendingCount}
                    </span>
                  )}
                </div>
                <span className="whitespace-nowrap">{item.mobileLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
      )}
    </MotionConfig>
  );
}
