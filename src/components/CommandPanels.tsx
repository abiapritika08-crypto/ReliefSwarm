import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  CloudRain,
  Info,
  MapPin,
  Radar,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Truck as TruckIcon,
  Warehouse as WarehouseIcon,
  X,
} from 'lucide-react';
import { animate, AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type {
  ActivityLogEntry,
  AlertItem,
  BlockedRoad,
  FloodZone,
  KpiMetrics,
  OrderStatus,
  ReliefOrder,
  Shelter,
  SimulationPhase,
  SupplyStock,
  Truck,
  Warehouse,
  WeatherState,
} from '../types.ts';

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-IN', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '--:--:--';
  }
}

function formatItemsList(items: Partial<SupplyStock>): string {
  const labels: Array<[keyof SupplyStock, string]> = [
    ['water', 'Water (L)'],
    ['food', 'Food Kits'],
    ['medicine', 'Medicine'],
    ['blankets', 'Blankets'],
  ];
  return labels
    .filter(([k]) => (items[k] ?? 0) > 0)
    .map(([k, label]) => `${items[k]} ${label}`)
    .join(' · ');
}

function CountUpNumber({
  target,
  suffix = '',
  className,
}: {
  target: number | null;
  suffix?: string;
  className: string;
}) {
  const [display, setDisplay] = useState<number>(target ?? 0);
  const prevRef = useRef<number>(target ?? 0);

  useEffect(() => {
    if (target === null) return;
    const from = prevRef.current;
    prevRef.current = target;
    if (from === target) {
      setDisplay(target);
      return;
    }
    const controls = animate(from, target, {
      duration: 0.45,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [target]);

  if (target === null) {
    return <span className={`inline-block tabular-nums ${className}`}>—</span>;
  }

  return (
    <span className={`inline-block tabular-nums ${className}`}>
      {display}
      {suffix}
    </span>
  );
}

export function FloatingKpiDock({
  kpis,
  drawerOpen,
}: {
  kpis: KpiMetrics;
  drawerOpen: boolean;
}) {
  const items = [
    {
      label: 'Open Orders',
      target: kpis.openOrders,
      suffix: '',
      sub:
        kpis.awaitingApproval > 0
          ? `${kpis.awaitingApproval} awaiting approval`
          : 'No pending approvals',
      statusText: kpis.awaitingApproval > 0 ? 'Pending' : 'Nominal',
      badge:
        kpis.awaitingApproval > 0
          ? 'text-orange-300 border-orange-500/45 bg-orange-500/15'
          : 'text-emerald-300 border-emerald-500/35 bg-emerald-500/15',
      valueTone:
        kpis.awaitingApproval > 0 ? 'text-orange-300' : 'text-slate-50',
      icon: ClipboardList,
      iconColor: kpis.awaitingApproval > 0 ? 'text-orange-400' : 'text-cyan-400',
    },
    {
      label: 'Vehicles En Route',
      target: kpis.vehiclesEnRoute,
      suffix: `/${kpis.totalVehicles}`,
      sub:
        kpis.vehiclesEnRoute > 0
          ? 'Active flood-bypass transit'
          : 'All fleet staged',
      statusText: kpis.vehiclesEnRoute > 0 ? 'Active' : 'Staged',
      badge:
        kpis.vehiclesEnRoute > 0
          ? 'text-cyan-300 border-cyan-400/45 bg-cyan-500/15'
          : 'text-slate-300 border-slate-700 bg-slate-800/70',
      valueTone: kpis.vehiclesEnRoute > 0 ? 'text-cyan-300' : 'text-slate-50',
      icon: TruckIcon,
      iconColor: 'text-cyan-400',
    },
    {
      label: 'Average ETA',
      target: kpis.averageEtaMinutes,
      suffix: 'm',
      sub:
        kpis.averageEtaMinutes !== null
          ? 'Arrival to shelter'
          : 'No active dispatches',
      statusText: kpis.averageEtaMinutes !== null ? 'Tracking' : 'Idle',
      badge:
        kpis.averageEtaMinutes !== null
          ? 'text-cyan-300 border-cyan-400/45 bg-cyan-500/15'
          : 'text-slate-300 border-slate-700 bg-slate-800/70',
      valueTone: 'text-slate-50',
      icon: Clock,
      iconColor: 'text-cyan-400',
    },
    {
      label: 'Critical Shortages',
      target: kpis.criticalShortages,
      suffix: '',
      sub:
        kpis.criticalShortages > 0
          ? 'Shelters requiring relief'
          : 'All 4 shelters stocked',
      statusText: kpis.criticalShortages > 0 ? 'Critical' : 'Safe',
      badge:
        kpis.criticalShortages > 0
          ? 'text-red-300 border-red-500/45 bg-red-500/15'
          : 'text-emerald-300 border-emerald-500/35 bg-emerald-500/15',
      valueTone:
        kpis.criticalShortages > 0 ? 'text-red-400' : 'text-emerald-400',
      icon: AlertOctagon,
      iconColor: kpis.criticalShortages > 0 ? 'text-red-400' : 'text-emerald-400',
    },
  ];

  return (
    <section
      aria-label="Floating KPI Dock"
      className={`grid grid-cols-2 lg:grid-cols-4 gap-2.5 ${
        drawerOpen ? 'md:pr-2' : ''
      }`}
    >
      {items.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <motion.div
            key={kpi.label}
            layout
            whileHover={{ y: -2 }}
            transition={{ duration: 0.16 }}
            className="situation-glass rounded-2xl border border-cyan-400/25 px-3.5 py-2.5 hover:border-cyan-400/55 hover:shadow-[0_0_24px_rgba(34,211,238,0.22)] transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300 truncate">
                <Icon className={`h-3.5 w-3.5 shrink-0 ${kpi.iconColor}`} />
                <span className="truncate">{kpi.label}</span>
              </div>
              <span
                className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase shrink-0 ${kpi.badge}`}
              >
                {kpi.statusText}
              </span>
            </div>
            <div className="mt-1">
              <CountUpNumber
                target={kpi.target}
                suffix={kpi.suffix}
                className={`text-2xl xl:text-[28px] font-bold tracking-tight ${kpi.valueTone}`}
              />
            </div>
            <div className="text-[11px] text-slate-400 truncate">{kpi.sub}</div>
          </motion.div>
        );
      })}
    </section>
  );
}

export function AlertToasts({
  toasts,
  onDismiss,
  onFocusAlert,
}: {
  toasts: AlertItem[];
  onDismiss: (id: string) => void;
  onFocusAlert: (alert: AlertItem) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-[620] flex flex-col gap-2 w-[92vw] max-w-md"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const isCrit = toast.severity === 'critical';
          const isWarn = toast.severity === 'warning';
          const isRes = toast.severity === 'resolved';
          const border = isCrit
            ? 'border-red-500/70 shadow-[0_0_24px_rgba(239,68,68,0.28)]'
            : isWarn
              ? 'border-orange-500/60'
              : isRes
                ? 'border-emerald-500/55'
                : 'border-cyan-400/55';
          const badgeTone = isCrit
            ? 'text-red-300'
            : isWarn
              ? 'text-orange-300'
              : isRes
                ? 'text-emerald-300'
                : 'text-cyan-300';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto situation-glass rounded-xl border p-3 text-xs flex items-start justify-between gap-2.5 ${border}`}
            >
              <button
                type="button"
                onClick={() => onFocusAlert(toast)}
                className="flex-1 text-left cursor-pointer min-w-0"
              >
                <div className="flex items-center gap-1.5">
                  {isCrit ? (
                    <AlertOctagon className={`h-3.5 w-3.5 shrink-0 ${badgeTone}`} />
                  ) : isWarn ? (
                    <AlertTriangle className={`h-3.5 w-3.5 shrink-0 ${badgeTone}`} />
                  ) : isRes ? (
                    <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${badgeTone}`} />
                  ) : (
                    <Info className={`h-3.5 w-3.5 shrink-0 ${badgeTone}`} />
                  )}
                  <span className={`font-semibold uppercase text-[10px] ${badgeTone}`}>
                    {toast.severity}
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    {formatTime(toast.timestamp)}
                  </span>
                </div>
                <div className="mt-0.5 font-semibold text-slate-100 truncate">
                  {toast.title}
                </div>
                <div className="text-slate-300 line-clamp-2">{toast.message}</div>
              </button>

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss alert notification"
                className="text-slate-400 hover:text-slate-100 p-1 cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export function PendingApprovalsPanel({
  pendingOrder,
  floodActive,
  simulationPhase,
  floodZones,
  blockedRoads,
  busyOrderId,
  onApprove,
  onReject,
  compact = false,
}: {
  pendingOrder: ReliefOrder | undefined;
  floodActive: boolean;
  simulationPhase: SimulationPhase;
  floodZones: FloodZone[];
  blockedRoads: BlockedRoad[];
  busyOrderId: string | null;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  compact?: boolean;
}) {
  const activeZones = floodZones.filter((f) => f.active);
  const activeRoads = blockedRoads.filter((r) => r.active);

  return (
    <section
      id="approvals-view"
      className={`rounded-2xl border p-4 space-y-3 transition-colors ${
        compact ? 'bg-[#060C1A]/70' : 'situation-card'
      } ${
        pendingOrder
          ? 'border-orange-500/65 shadow-[0_0_24px_rgba(251,146,60,0.16)]'
          : 'border-slate-800/90'
      }`}
      aria-label="Operator Approvals"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck
            className={`h-4 w-4 shrink-0 ${
              pendingOrder ? 'text-orange-400' : 'text-cyan-400'
            }`}
          />
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              Pending Approval
            </h2>
            <p className="text-xs text-slate-400">
              Phase:{' '}
              <span className="font-medium text-cyan-300">
                {simulationPhase.replace(/_/g, ' ')}
              </span>
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase ${
            floodActive
              ? 'border-red-500/45 bg-red-500/15 text-red-300'
              : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {floodActive ? 'Flood Active' : 'Standby'}
        </span>
      </div>

      {pendingOrder ? (
        <motion.div
          initial={{ opacity: 0.85, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-3 rounded-xl border border-orange-500/40 bg-[#050A15]/90 p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-100 tabular-nums">
                {pendingOrder.id}
              </span>
              <span className="inline-flex items-center gap-1 rounded border border-red-500/45 bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-red-300">
                <AlertTriangle className="h-3 w-3" />
                {pendingOrder.priority}
              </span>
            </div>
            <span className="text-xs text-slate-400">
              route: {pendingOrder.routeSource}
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-sm font-semibold text-slate-100">
              {pendingOrder.warehouseName}{' '}
              <span className="text-slate-500">→</span>{' '}
              {pendingOrder.shelterName}
            </div>
            <div className="text-xs font-medium tabular-nums text-cyan-300">
              {formatItemsList(pendingOrder.items)}
            </div>
            <div className="text-xs tabular-nums text-slate-400">
              {pendingOrder.distanceKm} km safe detour · ETA{' '}
              {pendingOrder.etaMinutes} min
            </div>
          </div>

          <div className="border-t border-slate-800/80 pt-2 text-xs space-y-1">
            <div className="flex items-center gap-1.5 text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
              <span className="font-medium text-slate-200">Gemini Briefing</span>
              <span>[{pendingOrder.aiSource}]</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              {pendingOrder.aiExplanation}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.12 }}
              disabled={busyOrderId === pendingOrder.id}
              onClick={() => onApprove(pendingOrder.id)}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              <Check className="h-4 w-4" />
              Approve
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.12 }}
              disabled={busyOrderId === pendingOrder.id}
              onClick={() => onReject(pendingOrder.id)}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-500/45 bg-red-950/60 px-3.5 py-2 text-xs font-semibold text-red-200 transition-colors hover:bg-red-900/70 disabled:opacity-50 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-red-400"
            >
              <X className="h-4 w-4" />
              Reject
            </motion.button>
          </div>
        </motion.div>
      ) : (
        <div className="rounded-xl border border-dashed border-cyan-500/25 bg-[#050A15]/75 p-4 space-y-3 text-center">
          <div className="relative mx-auto flex h-10 w-10 items-center justify-center">
            <motion.span
              animate={{ scale: [1, 1.35, 1], opacity: [0.45, 0.1, 0.45] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full border border-cyan-400/50"
            />
            <ShieldCheck className="h-5 w-5 text-cyan-400" />
          </div>
          <div className="text-xs font-semibold text-slate-200">
            No orders awaiting approval
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            {floodActive
              ? 'Hazards remain active. Use Simulate Flood for secondary requests or Reset.'
              : 'Click Simulate Flood to trigger hazard detection, stock matching, and approval.'}
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs tabular-nums text-slate-300">
            <div className="rounded-lg border border-slate-800 bg-[#0B152A] px-2.5 py-1.5">
              Flood Zones: {activeZones.length}/{floodZones.length}
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#0B152A] px-2.5 py-1.5">
              Roads Closed: {activeRoads.length}/{blockedRoads.length}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function AlertsPanel({
  alerts,
  blockedRoads,
  onFocusAlert,
  onFocusRoad,
  compact = false,
}: {
  alerts: AlertItem[];
  blockedRoads: BlockedRoad[];
  onFocusAlert?: (alert: AlertItem) => void;
  onFocusRoad?: (road: BlockedRoad) => void;
  compact?: boolean;
}) {
  const activeRoads = blockedRoads.filter((r) => r.active);

  const severityMeta = (sev: AlertItem['severity']) => {
    switch (sev) {
      case 'critical':
        return {
          badge: 'border-red-500/40 bg-red-500/15 text-red-300',
          icon: AlertOctagon,
          label: 'CRITICAL',
        };
      case 'warning':
        return {
          badge: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
          icon: AlertTriangle,
          label: 'WARNING',
        };
      case 'resolved':
        return {
          badge: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
          icon: CheckCircle2,
          label: 'RESOLVED',
        };
      default:
        return {
          badge: 'border-cyan-500/35 bg-cyan-500/15 text-cyan-300',
          icon: Info,
          label: 'INFO',
        };
    }
  };

  return (
    <section
      id="alerts-view"
      className={`rounded-2xl border border-slate-800/90 ${
        compact ? 'bg-[#060C1A]/70' : 'situation-card'
      }`}
      aria-label="Live Operational Alerts"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-orange-400" />
          <h2 className="text-sm font-bold text-slate-100">
            Alerts Timeline
          </h2>
        </div>
        <span className="text-xs tabular-nums text-slate-400">
          {alerts.length} alerts
        </span>
      </div>

      {activeRoads.length > 0 && (
        <div className="border-b border-slate-800/70 bg-red-950/25 px-4 py-2 space-y-1 text-xs">
          {activeRoads.map((road) => (
            <button
              key={road.id}
              type="button"
              onClick={() => onFocusRoad?.(road)}
              className="w-full flex items-center justify-between gap-2 text-red-200 hover:text-white cursor-pointer text-left"
            >
              <span className="truncate inline-flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-red-400 shrink-0" />
                {road.name}
              </span>
              <span className="text-[10px] font-semibold text-red-400 shrink-0">
                ROAD BLOCKED
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="max-h-[290px] overflow-y-auto px-4 py-2.5">
        {alerts.length === 0 ? (
          <div className="py-7 text-center space-y-2">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
              className="mx-auto w-8 h-8 flex items-center justify-center rounded-full border border-cyan-500/25 bg-cyan-500/10"
            >
              <Radar className="h-4 w-4 text-cyan-400" />
            </motion.div>
            <div className="text-xs font-semibold text-slate-200">
              No active hazard or shortage alerts
            </div>
            <p className="text-xs text-slate-400">
              Real-time alerts slide in here newest first during flood response.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 py-0.5">
            <AnimatePresence initial={false}>
              {alerts.map((alert) => {
                const meta = severityMeta(alert.severity);
                const Icon = meta.icon;
                return (
                  <motion.div
                    key={alert.id}
                    layout
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                    onClick={() => onFocusAlert?.(alert)}
                    className={`rounded-xl border border-slate-800/80 bg-[#050A15]/75 p-3 space-y-1 text-xs ${
                      onFocusAlert
                        ? 'cursor-pointer hover:border-cyan-400/45 transition-colors'
                        : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${meta.badge}`}
                      >
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </span>
                      <span className="tabular-nums text-[11px] text-slate-400">
                        {formatTime(alert.timestamp)}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-100">
                      {alert.title}
                    </div>
                    <p className="text-slate-300 leading-snug">{alert.message}</p>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
}

export function IncidentDrawer({
  open,
  onToggle,
  pendingOrder,
  floodActive,
  simulationPhase,
  floodZones,
  blockedRoads,
  alerts,
  busyOrderId,
  onApprove,
  onReject,
  onFocusAlert,
  onFocusRoad,
}: {
  open: boolean;
  onToggle: () => void;
  pendingOrder: ReliefOrder | undefined;
  floodActive: boolean;
  simulationPhase: SimulationPhase;
  floodZones: FloodZone[];
  blockedRoads: BlockedRoad[];
  alerts: AlertItem[];
  busyOrderId: string | null;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onFocusAlert: (alert: AlertItem) => void;
  onFocusRoad: (road: BlockedRoad) => void;
}) {
  if (!open) {
    return (
      <motion.button
        type="button"
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        onClick={onToggle}
        className="hidden md:inline-flex pointer-events-auto absolute top-3 right-3 z-[430] min-h-[44px] items-center gap-2 rounded-2xl border border-cyan-400/35 situation-glass px-3.5 py-2 text-xs font-semibold text-slate-100 hover:border-cyan-400/70 cursor-pointer"
      >
        <ChevronLeft className="h-4 w-4 text-cyan-300" />
        <span>Incident Drawer</span>
        {(pendingOrder || alerts.length > 0) && (
          <span className="tabular-nums text-orange-300">
            ({pendingOrder ? '1 pending · ' : ''}
            {alerts.length} alerts)
          </span>
        )}
      </motion.button>
    );
  }

  return (
    <motion.aside
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      aria-label="Incident Drawer"
      className="hidden md:flex shrink-0 w-[336px] xl:w-[372px] h-[580px] lg:h-[calc(100vh-250px)] lg:min-h-[580px] flex-col rounded-2xl border border-cyan-500/30 situation-glass overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/90 px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-cyan-400" />
          <span className="text-sm font-bold text-slate-100">
            Incident Drawer
          </span>
        </div>
        <button
          type="button"
          onClick={onToggle}
          aria-label="Collapse Incident Drawer"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 px-2.5 py-1 text-xs text-slate-300 hover:text-white hover:border-cyan-400/50 cursor-pointer"
        >
          Hide
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        <PendingApprovalsPanel
          pendingOrder={pendingOrder}
          floodActive={floodActive}
          simulationPhase={simulationPhase}
          floodZones={floodZones}
          blockedRoads={blockedRoads}
          busyOrderId={busyOrderId}
          onApprove={onApprove}
          onReject={onReject}
          compact
        />

        <AlertsPanel
          alerts={alerts}
          blockedRoads={blockedRoads}
          onFocusAlert={onFocusAlert}
          onFocusRoad={onFocusRoad}
          compact
        />
      </div>
    </motion.aside>
  );
}

interface OrdersKanbanProps {
  orders: ReliefOrder[];
  trucks: Truck[];
  busyOrderId: string | null;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onExplain: (id: string) => void;
}

const KANBAN_LANES: Array<{
  status: OrderStatus;
  title: string;
  accent: string;
  chip: string;
  bar: string;
}> = [
  {
    status: 'pending_approval',
    title: 'Pending Approval',
    accent: 'border-orange-500/45',
    chip: 'border-orange-500/45 bg-orange-500/15 text-orange-300',
    bar: 'bg-orange-400',
  },
  {
    status: 'en_route',
    title: 'En Route',
    accent: 'border-cyan-400/45',
    chip: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-300',
    bar: 'bg-cyan-400',
  },
  {
    status: 'delivered',
    title: 'Delivered',
    accent: 'border-emerald-500/45',
    chip: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
    bar: 'bg-emerald-400',
  },
  {
    status: 'rejected',
    title: 'Rejected',
    accent: 'border-red-500/45',
    chip: 'border-red-500/45 bg-red-500/15 text-red-300',
    bar: 'bg-red-500/75',
  },
];

export function OrdersPanel({
  orders,
  trucks,
  busyOrderId,
  onApprove,
  onReject,
  onExplain,
}: OrdersKanbanProps) {
  return (
    <section id="orders-view" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-100">
            Relief Orders Kanban
          </h2>
          <p className="text-sm text-slate-400">
            Status lanes with priority markers, safe route telemetry, live truck progress, and Gemini briefings
          </p>
        </div>
        <span className="text-sm tabular-nums text-cyan-300 font-semibold">
          {orders.length} total orders
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-cyan-500/30 situation-card px-5 py-10 text-center space-y-3">
          <div className="relative mx-auto flex h-12 w-12 items-center justify-center">
            <motion.span
              animate={{ scale: [1, 1.45, 1], opacity: [0.5, 0.1, 0.5] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full border border-cyan-400/50"
            />
            <ClipboardList className="h-6 w-6 text-cyan-400" />
          </div>
          <p className="text-base font-bold text-slate-100">
            No relief orders created yet
          </p>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            Click &ldquo;Simulate Flood&rdquo; in the header to detect rainfall hazards, match depot stock, and populate the approval, en-route, delivered, and rejected lanes.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-xl mx-auto pt-2 text-xs text-slate-400">
            {KANBAN_LANES.map((lane) => (
              <div
                key={lane.status}
                className="rounded-xl border border-slate-800/90 bg-[#050A15]/70 px-3 py-2"
              >
                <div className="font-semibold text-slate-300">{lane.title}</div>
                <div className="tabular-nums text-[11px] mt-0.5">0 orders</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {KANBAN_LANES.map((lane) => {
            const laneOrders = orders.filter((o) => o.status === lane.status);
            return (
              <div
                key={lane.status}
                className={`rounded-2xl border ${lane.accent} situation-card p-3.5 space-y-3`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                  <h3 className="text-sm font-bold text-slate-100">
                    {lane.title}
                  </h3>
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums ${lane.chip}`}
                  >
                    {laneOrders.length}
                  </span>
                </div>

                {laneOrders.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-800 bg-[#050A15]/60 px-3 py-6 text-center text-xs text-slate-400">
                    No orders in {lane.title.toLowerCase()}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {laneOrders.map((order) => {
                      const assignedTruck = trucks.find(
                        (t) => t.id === order.assignedTruckId,
                      );
                      const isBusy = busyOrderId === order.id;
                      const progressValue =
                        order.status === 'delivered'
                          ? 100
                          : order.status === 'en_route'
                            ? assignedTruck?.progressPct ?? 0
                            : 0;

                      return (
                        <motion.article
                          key={order.id}
                          layout
                          whileHover={{ y: -2 }}
                          initial={{ opacity: 0.85, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                          className="rounded-xl border border-slate-800/90 bg-[#050A15]/90 p-3.5 space-y-2.5 text-xs hover:border-cyan-400/40 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-slate-100 tabular-nums">
                              {order.id}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded border border-red-500/45 bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-red-300">
                              <AlertTriangle className="h-3 w-3" />
                              {order.priority}
                            </span>
                          </div>

                          <div>
                            <div className="font-semibold text-slate-100">
                              {order.warehouseName}{' '}
                              <span className="text-slate-500">→</span>{' '}
                              {order.shelterName}
                            </div>
                            <div className="mt-1 font-medium text-cyan-300 tabular-nums">
                              {formatItemsList(order.items)}
                            </div>
                            <div className="mt-0.5 text-slate-400 tabular-nums">
                              {order.distanceKm} km · route: {order.routeSource} ·{' '}
                              {order.status === 'delivered'
                                ? 'Arrived'
                                : order.status === 'rejected'
                                  ? 'Cancelled'
                                  : `ETA ${assignedTruck?.etaMinutes ?? order.etaMinutes} min`}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-slate-300 tabular-nums">
                              <span>
                                {assignedTruck
                                  ? `${assignedTruck.id} · ${assignedTruck.name}`
                                  : order.assignedTruckId ?? 'Unassigned'}
                              </span>
                              <span>{progressValue}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                              <div
                                className={`h-full transition-all duration-300 ${lane.bar}`}
                                style={{ width: `${progressValue}%` }}
                              />
                            </div>
                          </div>

                          <div className="rounded-lg border border-slate-800 bg-[#0B152A]/80 p-2.5 space-y-1">
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                              <Sparkles className="h-3 w-3 text-cyan-400 shrink-0" />
                              <span className="font-medium text-slate-200">
                                Gemini Briefing
                              </span>
                              <span>[{order.aiSource}]</span>
                            </div>
                            <p className="text-[11px] leading-relaxed text-slate-300">
                              {order.aiExplanation}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            {order.status === 'pending_approval' && (
                              <>
                                <motion.button
                                  type="button"
                                  whileHover={{ scale: 1.02 }}
                                  whileTap={{ scale: 0.97 }}
                                  transition={{ duration: 0.12 }}
                                  disabled={isBusy}
                                  onClick={() => onApprove(order.id)}
                                  className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Approve
                                </motion.button>
                                <motion.button
                                  type="button"
                                  whileHover={{ scale: 1.02 }}
                                  whileTap={{ scale: 0.97 }}
                                  transition={{ duration: 0.12 }}
                                  disabled={isBusy}
                                  onClick={() => onReject(order.id)}
                                  className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 rounded-lg border border-red-500/45 bg-red-950/60 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-900/70 disabled:opacity-50 cursor-pointer"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Reject
                                </motion.button>
                              </>
                            )}
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.97 }}
                              transition={{ duration: 0.12 }}
                              disabled={isBusy}
                              onClick={() => onExplain(order.id)}
                              className="min-h-[38px] rounded-lg border border-slate-700/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
                            >
                              Explain
                            </motion.button>
                          </div>
                        </motion.article>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function WeatherPanel({
  weather,
  onRefresh,
  refreshing,
}: {
  weather: WeatherState;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const hazardTone =
    weather.hazardLevel === 'severe'
      ? 'text-red-400'
      : weather.hazardLevel === 'advisory'
        ? 'text-orange-400'
        : 'text-emerald-400';

  return (
    <motion.section
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16 }}
      className="rounded-2xl border border-slate-800/90 situation-card p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <CloudRain className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-bold text-slate-100">
              Hyderabad Weather
            </h2>
          </div>
          <div className="mt-0.5 text-xs text-slate-400">
            Open-Meteo · <span className="text-slate-200">{weather.source}</span>
            {weather.simulatedStorm && (
              <>
                {' '}
                ·{' '}
                <span className="text-red-400 font-semibold">
                  simulated storm
                </span>
              </>
            )}
          </div>
        </div>
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          transition={{ duration: 0.12 }}
          onClick={onRefresh}
          disabled={refreshing}
          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
          />
          Refresh
        </motion.button>
      </div>

      <div className="text-xs text-slate-400">{weather.location}</div>

      <div className="flex items-baseline justify-between border-t border-slate-800/80 pt-3.5">
        <div>
          <div className="text-3xl font-bold tabular-nums text-slate-100">
            {weather.temperatureC}°C
          </div>
          <div className="text-sm text-slate-300 mt-0.5">
            {weather.conditionLabel}
          </div>
        </div>
        <div className="text-right">
          <div className={`text-xs font-semibold uppercase ${hazardTone}`}>
            {weather.hazardLevel} hazard
          </div>
          <div className="text-sm tabular-nums text-slate-300 mt-0.5">
            {weather.rainMm} mm/h rain
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 border-t border-slate-800/80 pt-3.5 text-xs">
        <div>
          <div className="text-slate-400">Humidity</div>
          <div className="text-sm font-semibold tabular-nums text-slate-100 mt-0.5">
            {weather.humidityPct}%
          </div>
        </div>
        <div>
          <div className="text-slate-400">Wind</div>
          <div className="text-sm font-semibold tabular-nums text-slate-100 mt-0.5">
            {weather.windKmh} km/h
          </div>
        </div>
        <div>
          <div className="text-slate-400">Precip Prob</div>
          <div className="text-sm font-semibold tabular-nums text-slate-100 mt-0.5">
            {weather.precipProbabilityPct}%
          </div>
        </div>
      </div>
    </motion.section>
  );
}

export function InventoryPanel({
  warehouses,
  shelters,
}: {
  warehouses: Warehouse[];
  shelters: Shelter[];
}) {
  const [tab, setTab] = useState<'warehouses' | 'shelters'>('warehouses');

  return (
    <section
      id="inventory-view"
      className="rounded-2xl border border-slate-800/90 situation-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <WarehouseIcon className="h-4 w-4 text-cyan-400" />
          <h2 className="text-base font-bold text-slate-100">
            Depot &amp; Shelter Stock
          </h2>
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-[#050A15] p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setTab('warehouses')}
            className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'warehouses'
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/35'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            Depots ({warehouses.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('shelters')}
            className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'shelters'
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/35'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            Shelters ({shelters.length})
          </button>
        </div>
      </div>

      {tab === 'warehouses' ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800/70 text-slate-400 bg-[#050A15]/60">
              <tr>
                <th className="px-5 py-3 font-medium">Depot</th>
                <th className="px-3 py-3 font-medium text-right">Water</th>
                <th className="px-3 py-3 font-medium text-right">Food</th>
                <th className="px-3 py-3 font-medium text-right">Med</th>
                <th className="px-5 py-3 font-medium text-right">Blankets</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 tabular-nums">
              {warehouses.map((wh) => (
                <tr key={wh.id} className="hover:bg-slate-800/25">
                  <td className="px-5 py-3">
                    <div className="text-sm font-semibold text-slate-100">
                      {wh.id} · {wh.name}
                    </div>
                    <div className="text-xs text-slate-400">{wh.area}</div>
                  </td>
                  <td className="px-3 py-3 text-right text-sm text-slate-200">
                    {wh.stock.water}
                    {wh.reserved.water > 0 && (
                      <div className="text-[11px] text-orange-300">
                        -{wh.reserved.water} res
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right text-sm text-slate-200">
                    {wh.stock.food}
                    {wh.reserved.food > 0 && (
                      <div className="text-[11px] text-orange-300">
                        -{wh.reserved.food} res
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right text-sm text-slate-200">
                    {wh.stock.medicine}
                    {wh.reserved.medicine > 0 && (
                      <div className="text-[11px] text-orange-300">
                        -{wh.reserved.medicine} res
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right text-sm text-slate-200">
                    {wh.stock.blankets}
                    {wh.reserved.blankets > 0 && (
                      <div className="text-[11px] text-orange-300">
                        -{wh.reserved.blankets} res
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800/70 text-slate-400 bg-[#050A15]/60">
              <tr>
                <th className="px-5 py-3 font-medium">Shelter</th>
                <th className="px-3 py-3 font-medium text-right">Water</th>
                <th className="px-3 py-3 font-medium text-right">Food</th>
                <th className="px-3 py-3 font-medium text-right">Med</th>
                <th className="px-3 py-3 font-medium text-right">Blankets</th>
                <th className="px-5 py-3 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 tabular-nums">
              {shelters.map((sh) => (
                <tr
                  key={sh.id}
                  className={
                    sh.status === 'critical'
                      ? 'bg-red-950/25'
                      : sh.status === 'shortage'
                        ? 'bg-orange-950/20'
                        : 'hover:bg-slate-800/25'
                  }
                >
                  <td className="px-5 py-3">
                    <div className="text-sm font-semibold text-slate-100">
                      {sh.id} · {sh.name}
                    </div>
                    <div className="text-xs text-slate-400">
                      {sh.area} · {sh.occupancy}/{sh.capacity} occ
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right text-sm text-slate-200">
                    {sh.stock.water}
                  </td>
                  <td className="px-3 py-3 text-right text-sm text-slate-200">
                    {sh.stock.food}
                  </td>
                  <td className="px-3 py-3 text-right text-sm text-slate-200">
                    {sh.stock.medicine}
                  </td>
                  <td className="px-3 py-3 text-right text-sm text-slate-200">
                    {sh.stock.blankets}
                  </td>
                  <td className="px-5 py-3 text-right uppercase font-semibold">
                    <span
                      className={
                        sh.status === 'critical'
                          ? 'text-red-400'
                          : sh.status === 'shortage'
                            ? 'text-orange-400'
                            : 'text-emerald-400'
                      }
                    >
                      {sh.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function ActivityLogPanel({
  activityLog,
  maxHeightClass = 'max-h-[420px]',
}: {
  activityLog: ActivityLogEntry[];
  maxHeightClass?: string;
}) {
  return (
    <section
      id="agent-log-view"
      className="rounded-2xl border border-slate-800/90 situation-card"
      aria-label="Agent Activity Log"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-cyan-400" />
          <h2 className="text-base font-bold text-slate-100">
            Activity Log
          </h2>
        </div>
        <span className="text-xs tabular-nums text-slate-400">
          {activityLog.length} events · newest first
        </span>
      </div>

      {activityLog.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-slate-400">
          No agent events logged yet.
        </div>
      ) : (
        <div
          className={`${maxHeightClass} overflow-y-auto divide-y divide-slate-800/60`}
        >
          <AnimatePresence initial={false}>
            {activityLog.map((entry) => (
              <motion.div
                key={entry.id}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="px-5 py-3.5 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded border border-cyan-400/35 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-semibold uppercase text-cyan-300">
                      {entry.agent}
                    </span>
                    <span className="text-sm font-semibold text-slate-100">
                      {entry.action}
                    </span>
                    {entry.source && (
                      <span className="text-xs text-slate-400">
                        [{entry.source}]
                      </span>
                    )}
                  </div>
                  <span className="tabular-nums text-xs text-slate-400 shrink-0">
                    {formatTime(entry.timestamp)}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {entry.detail}
                </p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
