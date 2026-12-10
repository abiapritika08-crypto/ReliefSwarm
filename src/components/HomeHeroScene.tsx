import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

const ROTATING_WORDS: Array<{
  word: string;
  accentClass: string;
  subtitle: string;
}> = [
  {
    word: 'Predict.',
    accentClass: 'text-cyan-300',
    subtitle: 'Monitor rainfall surges and flood-prone corridors in real time.',
  },
  {
    word: 'Route.',
    accentClass: 'text-sky-400',
    subtitle: 'Bypass submerged roads dynamically across Hyderabad depots.',
  },
  {
    word: 'Deliver.',
    accentClass: 'text-orange-400',
    subtitle: 'Dispatch verified water, food, and medicine with operator control.',
  },
];

export function RotatingHeroPhrase() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
    }, 2400);
    return () => clearInterval(id);
  }, []);

  const current = ROTATING_WORDS[index];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06]">
        {ROTATING_WORDS.map((item, i) => {
          const isActive = i === index;
          return (
            <motion.span
              key={item.word}
              animate={{
                opacity: isActive ? 1 : 0.42,
                y: isActive ? 0 : 2,
              }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className={isActive ? item.accentClass : 'text-slate-300'}
            >
              {item.word}
            </motion.span>
          );
        })}
      </div>

      <div className="min-h-[44px] sm:min-h-[28px] flex items-center gap-2.5 text-sm sm:text-base text-slate-300">
        <AnimatePresence mode="wait">
          <motion.p
            key={current.word}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="text-slate-300"
          >
            {current.subtitle}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}

const RAIN_STREAKS = [
  { x: 56, y: 24, delay: 0.0, dur: 1.35 },
  { x: 112, y: 12, delay: 0.3, dur: 1.15 },
  { x: 168, y: 38, delay: 0.6, dur: 1.4 },
  { x: 224, y: 18, delay: 0.15, dur: 1.2 },
  { x: 280, y: 44, delay: 0.45, dur: 1.3 },
  { x: 336, y: 16, delay: 0.75, dur: 1.15 },
  { x: 392, y: 34, delay: 0.25, dur: 1.4 },
  { x: 448, y: 20, delay: 0.55, dur: 1.25 },
  { x: 504, y: 40, delay: 0.85, dur: 1.3 },
  { x: 548, y: 14, delay: 0.4, dur: 1.2 },
];

export function HeroCityMapSvg() {
  return (
    <div className="relative rounded-2xl border border-cyan-500/25 bg-[#060E20]/90 p-3 sm:p-4 shadow-[0_24px_64px_-18px_rgba(6,182,212,0.28)]">
      <svg
        viewBox="0 0 600 410"
        className="w-full h-auto rounded-xl bg-[#040915]"
        role="img"
        aria-label="Animated rain over Hyderabad map with flood hazard zones and a relief truck moving along a glowing safe route"
      >
        <defs>
          <radialGradient id="heroCyanGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#040915" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="heroOrangeHazard" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#f97316" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#ea580c" stopOpacity="0.06" />
          </radialGradient>
          <linearGradient id="safeRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="50%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
          <filter id="routeGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Ambient backdrop glow */}
        <rect width="600" height="410" fill="#040915" />
        <ellipse cx="310" cy="205" rx="260" ry="165" fill="url(#heroCyanGlow)" />

        {/* Hyderabad urban road network grid */}
        <g stroke="#112240" strokeWidth="1.2">
          <line x1="0" y1="80" x2="600" y2="80" />
          <line x1="0" y1="150" x2="600" y2="150" />
          <line x1="0" y1="225" x2="600" y2="225" />
          <line x1="0" y1="305" x2="600" y2="305" />
          <line x1="95" y1="0" x2="95" y2="410" />
          <line x1="205" y1="0" x2="205" y2="410" />
          <line x1="315" y1="0" x2="315" y2="410" />
          <line x1="425" y1="0" x2="425" y2="410" />
          <line x1="520" y1="0" x2="520" y2="410" />
        </g>

        {/* Secondary arterial corridors */}
        <g stroke="#172d52" strokeWidth="2.5" fill="none" strokeLinecap="round">
          <path d="M 48 115 L 185 150 L 315 110 L 465 150 L 560 120" />
          <path d="M 65 290 L 180 250 L 315 295 L 445 250 L 555 290" />
          <path d="M 145 45 L 185 150 L 180 250 L 210 365" />
          <path d="M 425 45 L 465 150 L 445 250 L 470 365" />
        </g>

        {/* Musi river channel */}
        <path
          d="M 15 250 Q 140 278 265 232 T 465 238 T 590 212"
          fill="none"
          stroke="#0c4a6e"
          strokeWidth="16"
          strokeOpacity="0.45"
          strokeLinecap="round"
        />
        <path
          d="M 15 250 Q 140 278 265 232 T 465 238 T 590 212"
          fill="none"
          stroke="#0ea5e9"
          strokeWidth="2.2"
          strokeOpacity="0.5"
          strokeDasharray="8 6"
        />

        {/* Pulsing Flood Zones */}
        <motion.path
          d="M 248 198 L 368 188 L 385 252 L 265 264 Z"
          fill="url(#heroOrangeHazard)"
          stroke="#f97316"
          strokeWidth="1.5"
          animate={{ opacity: [0.55, 0.95, 0.55] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.circle
          cx="186"
          cy="146"
          r="34"
          fill="#ef4444"
          fillOpacity="0.16"
          stroke="#f87171"
          strokeWidth="1.2"
          strokeDasharray="4 4"
          animate={{ scale: [0.95, 1.07, 0.95], opacity: [0.5, 0.9, 0.5] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '186px 146px' }}
        />

        {/* Blocked Direct Road through Flood Zone */}
        <line
          x1="104"
          y1="210"
          x2="494"
          y2="224"
          stroke="#ef4444"
          strokeWidth="2.4"
          strokeDasharray="5 6"
          strokeOpacity="0.65"
        />
        <g transform="translate(314, 218)">
          <circle r="10" fill="#450a0a" stroke="#f87171" strokeWidth="1.5" />
          <line x1="-4" y1="-4" x2="4" y2="4" stroke="#fca5a5" strokeWidth="1.8" />
          <line x1="4" y1="-4" x2="-4" y2="4" stroke="#fca5a5" strokeWidth="1.8" />
        </g>

        {/* Glowing Safe Bypass Route */}
        <path
          d="M 92 210 C 130 105, 225 78, 315 104 C 405 130, 442 135, 502 222"
          fill="none"
          stroke="#22d3ee"
          strokeWidth="6"
          strokeOpacity="0.22"
          filter="url(#routeGlow)"
        />
        <path
          d="M 92 210 C 130 105, 225 78, 315 104 C 405 130, 442 135, 502 222"
          fill="none"
          stroke="url(#safeRouteGrad)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <motion.path
          d="M 92 210 C 130 105, 225 78, 315 104 C 405 130, 442 135, 502 222"
          fill="none"
          stroke="#e0f2fe"
          strokeWidth="2"
          strokeDasharray="9 12"
          strokeLinecap="round"
          animate={{ strokeDashoffset: [0, -42] }}
          transition={{ duration: 1.35, repeat: Infinity, ease: 'linear' }}
        />

        {/* Map Labels & Landmarks */}
        <g fontSize="10" fontWeight="600" fill="#94a3b8">
          <text x="54" y="242" fill="#67e8f9">Uppal Depot</text>
          <text x="454" y="248" fill="#6ee7b7">Chaderghat Shelter</text>
          <text x="262" y="280" fill="#fdba74">Musi Floodplain</text>
          <text x="260" y="84" fill="#7dd3fc">Flood-Safe Detour</text>
        </g>

        {/* Origin Depot Node */}
        <g transform="translate(92, 210)">
          <rect
            x="-11"
            y="-11"
            width="22"
            height="22"
            rx="6"
            fill="#071b33"
            stroke="#22d3ee"
            strokeWidth="2"
          />
          <rect x="-4" y="-4" width="8" height="8" rx="1.5" fill="#22d3ee" />
        </g>

        {/* Destination Shelter Node */}
        <g transform="translate(502, 222)">
          <motion.circle
            r="17"
            fill="none"
            stroke="#34d399"
            strokeWidth="1.2"
            animate={{ scale: [0.85, 1.35, 0.85], opacity: [0.7, 0.15, 0.7] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '0px 0px' }}
          />
          <circle
            r="10"
            fill="#052e23"
            stroke="#34d399"
            strokeWidth="2"
          />
          <path
            d="M -4 1 L 0 -3 L 4 1 M -3 1 V 4 H 3 V 1"
            fill="none"
            stroke="#6ee7b7"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Animated Relief Truck Moving Along the Glowing Route */}
        <motion.g
          initial={{ x: 92, y: 210 }}
          animate={{
            x: [92, 134, 215, 315, 412, 466, 502],
            y: [210, 135, 92, 104, 128, 162, 222],
          }}
          transition={{
            duration: 5.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <circle r="18" fill="#22d3ee" fillOpacity="0.18" />
          <g transform="translate(-14, -10)">
            <rect
              x="0"
              y="2"
              width="20"
              height="13"
              rx="3"
              fill="#083344"
              stroke="#22d3ee"
              strokeWidth="1.8"
            />
            <rect
              x="20"
              y="5"
              width="8"
              height="10"
              rx="2"
              fill="#0284c7"
              stroke="#7dd3fc"
              strokeWidth="1.5"
            />
            <circle cx="6" cy="16" r="2.6" fill="#f1f5f9" />
            <circle cx="22" cy="16" r="2.6" fill="#f1f5f9" />
            <path
              d="M 7 8.5 H 13 M 10 5.5 V 11.5"
              stroke="#fb923c"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </g>
        </motion.g>

        {/* Animated Rain Streaks across the Scene */}
        <g strokeLinecap="round">
          {RAIN_STREAKS.map((drop) => (
            <motion.line
              key={drop.x}
              x1={drop.x}
              y1={drop.y}
              x2={drop.x - 10}
              y2={drop.y + 24}
              stroke="#38bdf8"
              strokeWidth="1.4"
              initial={{ y: -30, opacity: 0 }}
              animate={{ y: [0, 320], opacity: [0, 0.55, 0] }}
              transition={{
                duration: drop.dur,
                repeat: Infinity,
                ease: 'linear',
                delay: drop.delay,
              }}
            />
          ))}
        </g>

        {/* Bottom Scene Caption Strip inside SVG */}
        <g transform="translate(18, 370)">
          <rect
            width="564"
            height="26"
            rx="6"
            fill="#071124"
            fillOpacity="0.92"
            stroke="#1e3a5f"
            strokeWidth="1"
          />
          <text x="14" y="17" fontSize="10.5" fill="#cbd5e1" fontWeight="500">
            Hyderabad Sector · Avoiding Musi Floodplain &amp; Amberpet Roadblock
          </text>
          <text
            x="550"
            y="17"
            textAnchor="end"
            fontSize="10.5"
            fill="#22d3ee"
            fontWeight="600"
          >
            6 Agents Coordinated
          </text>
        </g>
      </svg>
    </div>
  );
}
