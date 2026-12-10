import {
  CloudRain,
  Cpu,
  PackageSearch,
  Route,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type {
  ActivityLogEntry,
  AgentId,
  AgentState,
  AgentStatus,
} from '../types.ts';

const AGENT_POSITIONS: Record<
  Exclude<AgentId, 'coordinator'>,
  { x: number; y: number; icon: typeof CloudRain }
> = {
  weather: { x: 18, y: 20, icon: CloudRain },
  inventory: { x: 82, y: 20, icon: PackageSearch },
  procurement: { x: 15, y: 78, icon: ShoppingBag },
  fleet: { x: 50, y: 86, icon: Truck },
  routing: { x: 85, y: 78, icon: Route },
};

interface RealEventPulse {
  id: string;
  agentId: Exclude<AgentId, 'coordinator'>;
  direction: 'inbound' | 'outbound';
}

function statusStyle(status: AgentStatus): {
  stroke: string;
  badgeText: string;
  border: string;
  activeLink: boolean;
} {
  switch (status) {
    case 'active':
      return {
        stroke: '#22d3ee',
        badgeText: 'text-cyan-300',
        border:
          'border-cyan-400/70 bg-cyan-950/35 shadow-[0_0_24px_rgba(34,211,238,0.22)]',
        activeLink: true,
      };
    case 'waiting':
      return {
        stroke: '#fb923c',
        badgeText: 'text-orange-300',
        border:
          'border-orange-400/70 bg-orange-950/30 shadow-[0_0_20px_rgba(251,146,60,0.18)]',
        activeLink: true,
      };
    case 'completed':
      return {
        stroke: '#10b981',
        badgeText: 'text-emerald-300',
        border: 'border-emerald-500/45 bg-emerald-950/20',
        activeLink: false,
      };
    case 'monitoring':
      return {
        stroke: '#22d3ee',
        badgeText: 'text-cyan-300',
        border: 'border-cyan-500/35 bg-cyan-950/20',
        activeLink: false,
      };
    default:
      return {
        stroke: '#334155',
        badgeText: 'text-slate-400',
        border: 'border-slate-800 bg-[#050A15]',
        activeLink: false,
      };
  }
}

export function AgentSwarmDiagram({
  agents,
  activityLog,
}: {
  agents: AgentState[];
  activityLog: ActivityLogEntry[];
}) {
  const [pulses, setPulses] = useState<RealEventPulse[]>([]);
  const seenLogIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  // Trigger traveling pulses ONLY when real new ActivityLogEntry events arrive
  useEffect(() => {
    if (!initializedRef.current) {
      for (const entry of activityLog) {
        seenLogIdsRef.current.add(entry.id);
      }
      initializedRef.current = true;
      return;
    }

    const newEntries = activityLog.filter((e) => !seenLogIdsRef.current.has(e.id));
    if (newEntries.length === 0) return;

    const spawned: RealEventPulse[] = [];
    for (const entry of newEntries) {
      seenLogIdsRef.current.add(entry.id);
      if (entry.agent !== 'coordinator') {
        spawned.push({
          id: `${entry.id}-${entry.agent}`,
          agentId: entry.agent,
          direction: entry.agent === 'weather' || entry.agent === 'procurement'
            ? 'inbound'
            : 'outbound',
        });
      } else {
        // Coordinator event pulses toward routing/fleet when dispatching
        if (entry.action.toLowerCase().includes('approved')) {
          spawned.push({
            id: `${entry.id}-fleet`,
            agentId: 'fleet',
            direction: 'outbound',
          });
          spawned.push({
            id: `${entry.id}-routing`,
            agentId: 'routing',
            direction: 'outbound',
          });
        }
      }
    }

    if (spawned.length > 0) {
      setPulses((prev) => [...prev, ...spawned].slice(-10));
      const timer = setTimeout(() => {
        const ids = new Set(spawned.map((p) => p.id));
        setPulses((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 1450);
      return () => clearTimeout(timer);
    }
  }, [activityLog]);

  const coordinator = agents.find((a) => a.id === 'coordinator');
  const specialists = agents.filter(
    (a): a is AgentState & { id: Exclude<AgentId, 'coordinator'> } =>
      a.id !== 'coordinator',
  );
  const coordTone = statusStyle(coordinator?.status ?? 'monitoring');
  const activeCount = agents.filter(
    (a) => a.status === 'active' || a.status === 'waiting',
  ).length;

  return (
    <section
      id="swarm-view"
      className="rounded-2xl border border-slate-800/90 situation-card p-5 space-y-4"
      aria-label="Agent Swarm Node Diagram"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Agent Swarm Network
          </h2>
          <p className="text-sm text-slate-400">
            Coordinator orchestrating 5 specialized agents · pulses fire strictly on real WebSocket events
          </p>
        </div>
        <span className="text-sm tabular-nums text-cyan-300 font-medium">
          {activeCount} active · {agents.length} agents
        </span>
      </div>

      {/* Desktop Hub-and-Spoke Event-Driven Network */}
      <div className="relative hidden md:block h-[420px] w-full rounded-xl border border-slate-800/90 bg-[#050A15] overflow-hidden">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full pointer-events-none"
          aria-hidden="true"
        >
          {specialists.map((agent) => {
            const pos = AGENT_POSITIONS[agent.id];
            const style = statusStyle(agent.status);
            return (
              <line
                key={agent.id}
                x1={50}
                y1={47}
                x2={pos.x}
                y2={pos.y}
                stroke={style.stroke}
                strokeWidth={style.activeLink ? 0.8 : 0.45}
                strokeOpacity={style.activeLink ? 0.95 : 0.45}
              />
            );
          })}

          {pulses.map((pulse) => {
            const pos = AGENT_POSITIONS[pulse.agentId];
            const startX = pulse.direction === 'inbound' ? pos.x : 50;
            const startY = pulse.direction === 'inbound' ? pos.y : 47;
            const endX = pulse.direction === 'inbound' ? 50 : pos.x;
            const endY = pulse.direction === 'inbound' ? 47 : pos.y;
            return (
              <motion.circle
                key={pulse.id}
                r={1.15}
                fill="#22d3ee"
                initial={{ cx: startX, cy: startY, opacity: 1 }}
                animate={{ cx: endX, cy: endY, opacity: 0.15 }}
                transition={{ duration: 1.25, ease: 'easeInOut' }}
              />
            );
          })}
        </svg>

        {coordinator && (
          <motion.div
            style={{ left: '50%', top: '47%' }}
            animate={{
              scale: coordinator.status === 'active' ? 1.03 : 1,
            }}
            transition={{ duration: 0.25 }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 w-[260px] rounded-2xl border p-4 shadow-xl shadow-black/60 backdrop-blur ${coordTone.border}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Cpu className="h-4 w-4 text-cyan-400 shrink-0" />
                {coordinator.name}
              </div>
              <span
                className={`uppercase text-[11px] font-semibold ${coordTone.badgeText}`}
              >
                {coordinator.status}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300 line-clamp-2">
              {coordinator.lastAction}
            </p>
          </motion.div>
        )}

        {specialists.map((agent) => {
          const pos = AGENT_POSITIONS[agent.id];
          const Icon = pos.icon;
          const tone = statusStyle(agent.status);
          return (
            <motion.div
              key={agent.id}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              whileHover={{ scale: 1.03 }}
              transition={{ duration: 0.15 }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-[220px] rounded-xl border p-3 shadow-md shadow-black/50 transition-colors ${tone.border}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100 truncate">
                  <Icon className={`h-4 w-4 shrink-0 ${tone.badgeText}`} />
                  <span className="truncate">{agent.name}</span>
                </div>
                <span
                  className={`uppercase text-[10px] font-semibold shrink-0 ${tone.badgeText}`}
                >
                  {agent.status}
                </span>
              </div>
              <p className="mt-1 text-xs leading-snug text-slate-400 line-clamp-2">
                {agent.lastAction}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Mobile / Small Tablet Responsive Node Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden">
        {agents.map((agent) => {
          const tone = statusStyle(agent.status);
          return (
            <div
              key={agent.id}
              className={`rounded-xl border p-3.5 space-y-1 ${tone.border}`}
            >
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-slate-100">
                  {agent.name}
                </span>
                <span
                  className={`uppercase text-[11px] font-semibold ${tone.badgeText}`}
                >
                  {agent.status}
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {agent.lastAction}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
