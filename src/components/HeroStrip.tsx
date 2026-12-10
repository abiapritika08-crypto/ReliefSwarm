import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import type { SimulationPhase } from '../types.ts';

export function RevealSection({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeroStrip({
  floodActive,
  simulationPhase,
}: {
  floodActive: boolean;
  simulationPhase: SimulationPhase;
}) {
  return (
    <section
      aria-label="ReliefSwarm Mission Overview"
      className="border-b border-cyan-500/15 bg-gradient-to-r from-[#060E21] via-[#0B1936] to-[#060E21]"
    >
      <div className="mx-auto flex max-w-[1640px] flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-50">
              ReliefSwarm
            </h2>
            <span className="text-xs font-medium text-cyan-300">
              Hyderabad Emergency Supply Command
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="text-xs text-slate-400">
              Phase:{' '}
              <span className="font-semibold text-slate-200">
                {simulationPhase.replace(/_/g, ' ')}
              </span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300/90 max-w-2xl">
            AI-powered disaster response and flood-safe supply chain coordination across Hyderabad depots, shelters, and fleet vehicles.
          </p>
        </div>

        {/* Animated SVG of Rain & Relief Truck Moving Along a Safe Route */}
        <div className="shrink-0 self-start sm:self-center">
          <div className="relative h-[58px] w-[240px] sm:w-[270px] overflow-hidden rounded-xl border border-cyan-400/20 bg-[#050B18]/90 px-2 shadow-inner">
            <svg
              viewBox="0 0 260 56"
              className="h-full w-full"
              role="img"
              aria-label="Animated rain and relief truck moving along a safe route"
            >
              {/* Gentle Falling Rain Streaks */}
              {[24, 58, 96, 134, 174, 212, 240].map((x, idx) => (
                <motion.line
                  key={x}
                  x1={x}
                  y1={4}
                  x2={x - 5}
                  y2={14}
                  stroke={floodActive ? '#38bdf8' : '#22d3ee'}
                  strokeWidth={1.3}
                  strokeLinecap="round"
                  strokeOpacity={floodActive ? 0.85 : 0.4}
                  initial={{ y: -6, opacity: 0 }}
                  animate={{ y: [0, 38], opacity: [0, 0.8, 0] }}
                  transition={{
                    duration: floodActive ? 0.9 : 1.5,
                    repeat: Infinity,
                    ease: 'linear',
                    delay: idx * 0.18,
                  }}
                />
              ))}

              {/* Subtle Flood Pool Indicator */}
              <ellipse
                cx="130"
                cy="39"
                rx="22"
                ry="6"
                fill={floodActive ? '#ef4444' : '#0ea5e9'}
                fillOpacity={floodActive ? 0.25 : 0.12}
                stroke={floodActive ? '#f87171' : '#38bdf8'}
                strokeOpacity={0.4}
                strokeDasharray="3 3"
              />

              {/* Curved Flood-Bypass Route */}
              <path
                d="M 22 40 Q 80 42, 130 22 T 238 40"
                fill="none"
                stroke="#0e7490"
                strokeWidth="3"
                strokeOpacity="0.45"
              />
              <motion.path
                d="M 22 40 Q 80 42, 130 22 T 238 40"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="2"
                strokeDasharray="6 5"
                animate={{ strokeDashoffset: [0, -22] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
              />

              {/* Depot (Left) & Shelter (Right) Nodes */}
              <rect
                x="14"
                y="34"
                width="12"
                height="12"
                rx="3"
                fill="#071529"
                stroke="#22d3ee"
                strokeWidth="1.5"
              />
              <circle
                cx="240"
                cy="40"
                r="6"
                fill="#062019"
                stroke="#10b981"
                strokeWidth="1.5"
              />

              {/* Animated Relief Truck Moving Along the Safe Route */}
              <motion.g
                initial={{ x: 24, y: 31 }}
                animate={{
                  x: [24, 78, 124, 178, 224],
                  y: [31, 27, 13, 27, 31],
                }}
                transition={{
                  duration: 4.8,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                <rect
                  x="-11"
                  y="-7"
                  width="18"
                  height="11"
                  rx="2.5"
                  fill="#083344"
                  stroke="#22d3ee"
                  strokeWidth="1.4"
                />
                <rect
                  x="7"
                  y="-4"
                  width="6"
                  height="8"
                  rx="1.5"
                  fill="#0e7490"
                  stroke="#67e8f9"
                  strokeWidth="1.2"
                />
                <circle cx="-6" cy="5.5" r="2.2" fill="#e2e8f0" />
                <circle cx="8" cy="5.5" r="2.2" fill="#e2e8f0" />
              </motion.g>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
