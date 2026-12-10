import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  CloudRain,
  PackageCheck,
  Route,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import type { AgentId, SwarmState } from '../types.ts';

type StageState = 'pending' | 'active' | 'waiting' | 'completed' | 'rejected';

interface TimelineStage {
  id: string;
  label: string;
  detail: string;
  state: StageState;
  icon: typeof CloudRain;
  agents: AgentId[];
  actionKeywords?: string[];
}

function formatLogTime(iso: string): string {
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

export function MissionTimeline({
  state,
  expanded: controlledExpanded,
  onToggleExpand,
  floating = false,
}: {
  state: SwarmState;
  expanded?: boolean;
  onToggleExpand?: () => void;
  floating?: boolean;
}) {
  const [localExpanded, setLocalExpanded] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);

  const isExpanded =
    controlledExpanded !== undefined ? controlledExpanded : localExpanded;
  const toggleExpand = () => {
    if (onToggleExpand) {
      onToggleExpand();
    } else {
      setLocalExpanded((v) => !v);
    }
  };

  const activeOrder =
    state.orders.find(
      (o) => o.status === 'en_route' || o.status === 'pending_approval',
    ) ?? state.orders[0];
  const assignedTruck = activeOrder?.assignedTruckId
    ? state.trucks.find((t) => t.id === activeOrder.assignedTruckId)
    : undefined;

  const weatherAgent = state.agents.find((a) => a.id === 'weather');
  const inventoryAgent = state.agents.find((a) => a.id === 'inventory');
  const fleetAgent = state.agents.find((a) => a.id === 'fleet');
  const routingAgent = state.agents.find((a) => a.id === 'routing');

  const isRejected =
    activeOrder?.status === 'rejected' ||
    state.simulationPhase === 'order_rejected';
  const isDelivered =
    activeOrder?.status === 'delivered' ||
    state.simulationPhase === 'delivery_complete';
  const isEnRoute =
    activeOrder?.status === 'en_route' ||
    state.simulationPhase === 'dispatch_active';
  const isAwaiting = activeOrder?.status === 'pending_approval';

  const stages: TimelineStage[] = [
    {
      id: 'weather',
      label: 'Weather Detection',
      detail: state.floodActive
        ? `${state.weather.rainMm} mm/h · Hazards active`
        : weatherAgent?.status === 'monitoring'
          ? `Monitoring (${state.weather.source})`
          : 'Standby',
      state: state.floodActive ? 'completed' : 'active',
      icon: CloudRain,
      agents: ['weather'],
    },
    {
      id: 'supply',
      label: 'Supply Check',
      detail: activeOrder
        ? `${activeOrder.warehouseId} matched`
        : inventoryAgent?.status === 'completed'
          ? 'Stock reserved'
          : 'Depots ready',
      state: activeOrder
        ? 'completed'
        : state.floodActive
          ? 'active'
          : 'pending',
      icon: PackageCheck,
      agents: ['inventory'],
    },
    {
      id: 'order',
      label: 'Order Created',
      detail: activeOrder
        ? `${activeOrder.id} · ${activeOrder.shelterId}`
        : 'Awaiting trigger',
      state: activeOrder ? 'completed' : 'pending',
      icon: ClipboardCheck,
      agents: ['procurement'],
    },
    {
      id: 'approval',
      label: 'Approval',
      detail: isRejected
        ? 'Rejected by operator'
        : isEnRoute || isDelivered
          ? 'Authorized'
          : isAwaiting
            ? 'Action required'
            : 'Pending order',
      state: isRejected
        ? 'rejected'
        : isEnRoute || isDelivered
          ? 'completed'
          : isAwaiting
            ? 'waiting'
            : 'pending',
      icon: isRejected ? XCircle : ShieldCheck,
      agents: ['coordinator'],
    },
    {
      id: 'fleet',
      label: 'Vehicle Assigned',
      detail: isRejected
        ? 'No truck sent'
        : activeOrder?.assignedTruckId
          ? `${activeOrder.assignedTruckId} assigned`
          : fleetAgent?.status === 'active'
            ? 'Assigning unit'
            : '5 units staged',
      state: isRejected
        ? 'rejected'
        : activeOrder?.assignedTruckId
          ? 'completed'
          : 'pending',
      icon: Truck,
      agents: ['fleet'],
      actionKeywords: ['assigned', 'Vehicle'],
    },
    {
      id: 'routing',
      label: 'Safe Routing',
      detail: isRejected
        ? 'Cancelled'
        : activeOrder && (isEnRoute || isDelivered)
          ? `${activeOrder.distanceKm} km (${activeOrder.routeSource})`
          : routingAgent?.status === 'completed'
            ? `${activeOrder?.distanceKm ?? 0} km preview`
            : 'Corridor clear',
      state: isRejected
        ? 'rejected'
        : isDelivered
          ? 'completed'
          : isEnRoute
            ? 'active'
            : isAwaiting && activeOrder
              ? 'completed'
              : 'pending',
      icon: Route,
      agents: ['routing'],
    },
    {
      id: 'delivery',
      label: 'Delivery',
      detail: isRejected
        ? 'Halted'
        : isDelivered
          ? 'Delivered & stocked'
          : isEnRoute
            ? `${assignedTruck?.progressPct ?? 0}% · ETA ${assignedTruck?.etaMinutes ?? activeOrder?.etaMinutes ?? 0}m`
            : 'Pending dispatch',
      state: isRejected
        ? 'rejected'
        : isDelivered
          ? 'completed'
          : isEnRoute
            ? 'active'
            : 'pending',
      icon: CheckCircle2,
      agents: ['fleet', 'inventory'],
      actionKeywords: ['delivered', 'reduced', 'Cargo'],
    },
  ];

  const activeStageFallback =
    stages.find((s) => s.state === 'active' || s.state === 'waiting') ??
    stages[0];
  const currentStage =
    stages.find((s) => s.id === selectedStageId) ?? activeStageFallback;

  const matchingLogs = state.activityLog.filter((entry) => {
    if (!currentStage.agents.includes(entry.agent)) return false;
    if (!currentStage.actionKeywords) return true;
    if (currentStage.id === 'delivery') {
      return currentStage.actionKeywords.some(
        (kw) =>
          entry.action.toLowerCase().includes(kw.toLowerCase()) ||
          entry.detail.toLowerCase().includes(kw.toLowerCase()),
      );
    }
    return true;
  });

  const deliveryProgress = isDelivered
    ? 100
    : isEnRoute
      ? assignedTruck?.progressPct ?? 0
      : 0;

  const toneClasses = (st: StageState) => {
    switch (st) {
      case 'completed':
        return {
          card: 'border-emerald-500/40 bg-emerald-950/20',
          ring: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300',
          label: 'text-emerald-300',
        };
      case 'active':
        return {
          card: 'border-cyan-400/75 bg-cyan-950/30 shadow-[0_0_22px_rgba(34,211,238,0.28)]',
          ring: 'border-cyan-400 bg-cyan-500/20 text-cyan-200',
          label: 'text-cyan-200',
        };
      case 'waiting':
        return {
          card: 'border-orange-400/75 bg-orange-950/30 shadow-[0_0_20px_rgba(251,146,60,0.25)]',
          ring: 'border-orange-400 bg-orange-500/20 text-orange-200',
          label: 'text-orange-200',
        };
      case 'rejected':
        return {
          card: 'border-red-500/55 bg-red-950/25',
          ring: 'border-red-500/55 bg-red-500/15 text-red-300',
          label: 'text-red-300',
        };
      default:
        return {
          card: 'border-slate-800/90 bg-[#070E1E]/85',
          ring: 'border-slate-700/80 bg-[#0B152A] text-slate-400',
          label: 'text-slate-300',
        };
    }
  };

  const handleStageClick = (stageId: string) => {
    if (selectedStageId === stageId && isExpanded) {
      toggleExpand();
      return;
    }
    setSelectedStageId(stageId);
    if (!isExpanded) {
      toggleExpand();
    }
  };

  return (
    <section
      id="mission-timeline"
      className={`rounded-2xl border border-cyan-500/25 ${
        floating ? 'situation-glass' : 'situation-card'
      } px-4 py-3 space-y-2.5`}
      aria-label="Mission Flowchart Timeline"
    >
      {/* Compact Header Bar + Progress */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <h2 className="text-sm font-semibold text-slate-100 whitespace-nowrap">
            Mission Flowchart
          </h2>
          <span className="text-xs text-slate-400 truncate">
            {activeOrder ? (
              <>
                <span className="font-semibold text-cyan-300">
                  {activeOrder.id}
                </span>{' '}
                · {activeOrder.warehouseName} → {activeOrder.shelterName}
                {assignedTruck
                  ? ` · ${assignedTruck.id} (${deliveryProgress}%)`
                  : ''}
              </>
            ) : (
              'Click any stage to inspect real agent logs · Simulate Flood to start'
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={toggleExpand}
          aria-expanded={isExpanded}
          className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#060B18]/70 px-2.5 py-1 text-xs font-medium text-cyan-200 hover:border-cyan-400/50 cursor-pointer whitespace-nowrap shrink-0"
        >
          {isExpanded ? (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              Hide Stage Logs
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Inspect Stage Logs
            </>
          )}
        </button>
      </div>

      {activeOrder && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#060B18]">
          <motion.div
            initial={false}
            animate={{ width: `${deliveryProgress}%` }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className={`h-full rounded-full ${
              isRejected
                ? 'bg-red-500/80'
                : isDelivered
                  ? 'bg-emerald-400'
                  : 'bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.7)]'
            }`}
          />
        </div>
      )}

      {/* Interactive 7-Stage Flowchart */}
      <div className="flex items-stretch gap-1.5 overflow-x-auto pb-0.5">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          const tone = toneClasses(stage.state);
          const isSelected = currentStage.id === stage.id && isExpanded;
          return (
            <div key={stage.id} className="flex items-center gap-1.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => handleStageClick(stage.id)}
                className={`w-full min-w-[126px] md:min-w-0 flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                  tone.card
                } ${isSelected ? 'ring-1 ring-cyan-400' : 'hover:border-cyan-400/45'}`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${tone.ring}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-[11px] font-semibold truncate ${tone.label}`}
                  >
                    {stage.label}
                  </span>
                  <span className="block text-[10px] text-slate-400 truncate tabular-nums">
                    {stage.detail}
                  </span>
                </span>
              </button>
              {idx < stages.length - 1 && (
                <ArrowRight
                  aria-hidden="true"
                  className={`hidden xl:block h-3.5 w-3.5 shrink-0 ${
                    stage.state === 'completed'
                      ? 'text-emerald-400'
                      : stage.state === 'active'
                        ? 'text-cyan-400'
                        : 'text-slate-600'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Expandable Real Log Entries Drawer for Selected Stage */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="mt-1 rounded-xl border border-slate-800/90 bg-[#050A15]/90 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-cyan-300">
                  {currentStage.label} — Real Stage Logs
                </span>
                <span className="tabular-nums text-slate-400">
                  {matchingLogs.length} matching entries
                </span>
              </div>

              {matchingLogs.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  No log events recorded for {currentStage.label} yet.
                </p>
              ) : (
                <div className="max-h-[120px] overflow-y-auto divide-y divide-slate-800/70">
                  {matchingLogs.slice(0, 6).map((log) => (
                    <div
                      key={log.id}
                      className="py-1.5 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-200">
                          [{log.agent}] {log.action}
                        </span>
                        {log.source && (
                          <span className="ml-1.5 text-slate-400">
                            ({log.source})
                          </span>
                        )}
                        <p className="text-slate-400 truncate">{log.detail}</p>
                      </div>
                      <span className="tabular-nums text-[11px] text-slate-500 shrink-0">
                        {formatLogTime(log.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
