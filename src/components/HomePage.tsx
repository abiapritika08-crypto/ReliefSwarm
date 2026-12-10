import {
  Activity,
  ArrowRight,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  CloudRain,
  Cpu,
  MapPin,
  Menu,
  Radio,
  Route,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { HeroCityMapSvg, RotatingHeroPhrase } from './HomeHeroScene.tsx';

interface HomePageProps {
  onLaunchCommandCenter: () => void;
}

const HOME_NAV_LINKS = [
  { href: '#problem', label: 'The Problem' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#agents', label: 'AI Swarm' },
  { href: '#features', label: 'Features' },
];

const PROBLEM_CARDS = [
  {
    index: '01',
    category: 'Corridor Submersion',
    title: 'Flash floods cut vital arterial roads without warning',
    description:
      'Sudden monsoon downpours surge across the Musi basin and low-lying underpasses like Begumpet, turning standard highway routes impassable within minutes.',
    illustration: (
      <svg
        viewBox="0 0 280 124"
        className="w-full h-[120px] rounded-xl bg-[#040914] border border-slate-800/70"
        aria-hidden="true"
      >
        <rect width="280" height="124" fill="#040914" />
        {/* Road */}
        <path
          d="M 16 74 L 110 74 L 175 74 L 264 74"
          stroke="#1e293b"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <line
          x1="20"
          y1="74"
          x2="260"
          y2="74"
          stroke="#475569"
          strokeWidth="1.5"
          strokeDasharray="8 6"
        />
        {/* Flood surge pool */}
        <motion.ellipse
          cx="144"
          cy="76"
          rx="52"
          ry="22"
          fill="#f97316"
          fillOpacity="0.22"
          stroke="#fb923c"
          strokeWidth="1.4"
          animate={{ rx: [48, 56, 48], opacity: [0.65, 1, 0.65] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Rain lines */}
        {[64, 118, 168, 214].map((x, idx) => (
          <motion.line
            key={x}
            x1={x}
            y1={14}
            x2={x - 6}
            y2={28}
            stroke="#38bdf8"
            strokeWidth="1.5"
            strokeLinecap="round"
            animate={{ y: [0, 30], opacity: [0, 0.8, 0] }}
            transition={{
              duration: 1.3,
              repeat: Infinity,
              delay: idx * 0.25,
              ease: 'linear',
            }}
          />
        ))}
        {/* Barrier icon */}
        <g transform="translate(144, 74)">
          <circle r="11" fill="#450a0a" stroke="#f87171" strokeWidth="1.6" />
          <line x1="-4" y1="-4" x2="4" y2="4" stroke="#fecaca" strokeWidth="1.8" />
          <line x1="4" y1="-4" x2="-4" y2="4" stroke="#fecaca" strokeWidth="1.8" />
        </g>
      </svg>
    ),
  },
  {
    index: '02',
    category: 'Shelter Shortfalls',
    title: 'Relief camps face acute water and medicine depletion',
    description:
      'High-occupancy shelters in Chaderghat, Begumpet, LB Nagar, and Kukatpally consume drinking water and medical kits unevenly as storm surges trap residents.',
    illustration: (
      <svg
        viewBox="0 0 280 124"
        className="w-full h-[120px] rounded-xl bg-[#040914] border border-slate-800/70"
        aria-hidden="true"
      >
        <rect width="280" height="124" fill="#040914" />
        {/* Shelter roofline */}
        <path
          d="M 40 52 L 80 28 L 120 52 V 96 H 40 Z"
          fill="#0a162d"
          stroke="#22d3ee"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="68" y="68" width="24" height="28" rx="2" fill="#0f2547" />
        {/* Supply level bars */}
        <g transform="translate(142, 30)">
          <text x="0" y="10" fontSize="9.5" fill="#94a3b8">Water Reserve</text>
          <rect x="0" y="15" width="110" height="7" rx="3.5" fill="#0f172a" />
          <motion.rect
            x="0"
            y="15"
            height="7"
            rx="3.5"
            fill="#f97316"
            animate={{ width: [78, 34, 78] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
          />

          <text x="0" y="42" fontSize="9.5" fill="#94a3b8">Medical Kits</text>
          <rect x="0" y="47" width="110" height="7" rx="3.5" fill="#0f172a" />
          <motion.rect
            x="0"
            y="47"
            height="7"
            rx="3.5"
            fill="#ef4444"
            animate={{ width: [62, 26, 62] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
          />
        </g>
      </svg>
    ),
  },
  {
    index: '03',
    category: 'Dispatch Bottlenecks',
    title: 'Fragmented coordination delays trucks when minutes count',
    description:
      'Without unified agent handoffs between weather telemetry, warehouse stock, and road detours, dispatchers risk sending vehicles onto flooded routes.',
    illustration: (
      <svg
        viewBox="0 0 280 124"
        className="w-full h-[120px] rounded-xl bg-[#040914] border border-slate-800/70"
        aria-hidden="true"
      >
        <rect width="280" height="124" fill="#040914" />
        <line
          x1="56"
          y1="62"
          x2="132"
          y2="38"
          stroke="#334155"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <line
          x1="56"
          y1="62"
          x2="148"
          y2="88"
          stroke="#f97316"
          strokeWidth="1.6"
          strokeDasharray="4 4"
        />
        <motion.path
          d="M 148 88 Q 190 62 226 62"
          fill="none"
          stroke="#22d3ee"
          strokeWidth="2"
          strokeDasharray="6 4"
          animate={{ strokeDashoffset: [0, -20] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
        />
        <circle cx="56" cy="62" r="14" fill="#0b1b36" stroke="#38bdf8" strokeWidth="1.6" />
        <circle cx="132" cy="38" r="12" fill="#0b1b36" stroke="#64748b" strokeWidth="1.5" />
        <circle cx="148" cy="88" r="12" fill="#2c1206" stroke="#fb923c" strokeWidth="1.6" />
        <circle cx="226" cy="62" r="15" fill="#072536" stroke="#22d3ee" strokeWidth="1.8" />
        <text x="56" y="66" textAnchor="middle" fontSize="8.5" fill="#bae6fd">Depot</text>
        <text x="226" y="66" textAnchor="middle" fontSize="8.5" fill="#67e8f9">Fleet</text>
      </svg>
    ),
  },
];

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Flood & Weather Detection',
    detail:
      'Weather Agent tracks Open-Meteo precipitation and simulated storm triggers across Hyderabad.',
    agent: 'Weather Agent',
    accent: 'text-sky-300',
    icon: CloudRain,
  },
  {
    step: '02',
    title: 'Hazard & Shelter Assessment',
    detail:
      'Submerged road corridors are flagged while shelters report acute water and medical shortfalls.',
    agent: 'Inventory Agent',
    accent: 'text-orange-300',
    icon: Boxes,
  },
  {
    step: '03',
    title: 'Relief Order Generation',
    detail:
      'Procurement Agent pairs the closest stocked depot and creates a prioritized relief order.',
    agent: 'Procurement Agent',
    accent: 'text-cyan-300',
    icon: ClipboardCheck,
  },
  {
    step: '04',
    title: 'Operator Approval Gate',
    detail:
      'Coordinator pauses dispatch until an operator reviews the briefing and clicks Approve or Reject.',
    agent: 'Coordinator Agent',
    accent: 'text-orange-300',
    icon: ShieldCheck,
  },
  {
    step: '05',
    title: 'Flood-Safe Route Dispatch',
    detail:
      'Fleet assigns the optimal idle truck and Routing plots a flood-avoiding corridor around closures.',
    agent: 'Fleet & Routing Agents',
    accent: 'text-cyan-300',
    icon: Route,
  },
  {
    step: '06',
    title: 'Verified Delivery & Restock',
    detail:
      'Live GPS progress tracks the vehicle to arrival, restocking the shelter and updating depot counts.',
    agent: 'Swarm Delivery Complete',
    accent: 'text-emerald-300',
    icon: CheckCircle2,
  },
];

interface OrbitAgentSpec {
  id: string;
  name: string;
  shortName: string;
  role: string;
  trigger: string;
  output: string;
  angleDeg: number;
  tone: 'cyan' | 'blue' | 'orange';
  icon: typeof CloudRain;
}

const ORBIT_AGENTS: OrbitAgentSpec[] = [
  {
    id: 'weather',
    name: 'Weather Agent',
    shortName: 'Weather',
    role: 'Monitors Open-Meteo rainfall & flash-flood triggers across Hyderabad.',
    trigger: 'Heavy rain threshold or simulated storm event',
    output: 'Activates Musi & Balkapur flood hazard zones',
    angleDeg: -90,
    tone: 'blue',
    icon: CloudRain,
  },
  {
    id: 'inventory',
    name: 'Inventory Agent',
    shortName: 'Inventory',
    role: 'Audits depot stock across Uppal, Gachibowli, and Shamshabad.',
    trigger: 'Shelter emergency supply request',
    output: 'Reserves water, food, medicine, and blankets',
    angleDeg: -30,
    tone: 'cyan',
    icon: Boxes,
  },
  {
    id: 'procurement',
    name: 'Procurement Agent',
    shortName: 'Procurement',
    role: 'Translates shelter shortfalls into prioritized relief orders.',
    trigger: 'Verified depot stock match',
    output: 'Creates pending relief order with AI summary',
    angleDeg: 30,
    tone: 'orange',
    icon: ClipboardCheck,
  },
  {
    id: 'coordinator',
    name: 'Coordinator Agent',
    shortName: 'Coordinator',
    role: 'Sequences the 6-agent swarm and enforces human approval.',
    trigger: 'Order queued in pending_approval state',
    output: 'Releases dispatch on Approve or halts on Reject',
    angleDeg: 90,
    tone: 'orange',
    icon: ShieldCheck,
  },
  {
    id: 'fleet',
    name: 'Fleet Agent',
    shortName: 'Fleet',
    role: 'Tracks vehicle readiness and assigns nearest staged trucks.',
    trigger: 'Operator approval confirmation',
    output: 'Dispatches Tanker, MedVan, Cargo, or Rapid unit',
    angleDeg: 150,
    tone: 'cyan',
    icon: Truck,
  },
  {
    id: 'routing',
    name: 'Routing Agent',
    shortName: 'Routing',
    role: 'Computes flood-avoiding corridors via OpenRouteService & road graph.',
    trigger: 'Blocked roads & active flood polygons',
    output: 'Delivers safe detour waypoints and ETA telemetry',
    angleDeg: 210,
    tone: 'blue',
    icon: Route,
  },
];

const FEATURE_CARDS = [
  {
    title: 'Live Situation Room Map',
    description:
      'Interactive OpenStreetMap view of Hyderabad warehouses, relief shelters, active trucks, pulsing flood zones, and blocked roads.',
    icon: MapPin,
    accent: 'text-cyan-300',
  },
  {
    title: 'Open-Meteo Weather Telemetry',
    description:
      'Real-time rainfall, wind, and hazard monitoring paired with an instant Simulate Flood scenario trigger.',
    icon: CloudRain,
    accent: 'text-sky-300',
  },
  {
    title: 'Flood-Avoiding Detour Routing',
    description:
      'Compares blocked direct paths against safe OpenRouteService and Hyderabad road-graph bypasses before trucks roll.',
    icon: Route,
    accent: 'text-cyan-300',
  },
  {
    title: 'Human Operator Approval Gate',
    description:
      'Every relief order waits for explicit operator Approve or Reject action—and Rejection ensures zero trucks are dispatched.',
    icon: ShieldCheck,
    accent: 'text-orange-400',
  },
  {
    title: 'Gemini Dispatch Briefings',
    description:
      'Generates clear tactical explanations for route choices and supply allocations with automatic rule-based fallback.',
    icon: Sparkles,
    accent: 'text-sky-300',
  },
  {
    title: 'WebSocket Live State Sync',
    description:
      'Streams sub-second state updates across KPIs, Kanban order lanes, depot heatmaps, supply flow diagrams, and activity logs.',
    icon: Activity,
    accent: 'text-cyan-300',
  },
];

export function HomePage({ onLaunchCommandCenter }: HomePageProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFlowIndex, setActiveFlowIndex] = useState(0);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('weather');

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 28);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setActiveFlowIndex((prev) => (prev + 1) % PIPELINE_STEPS.length);
    }, 2600);
    return () => clearInterval(id);
  }, []);

  const selectedAgent =
    ORBIT_AGENTS.find((a) => a.id === selectedAgentId) ?? ORBIT_AGENTS[0];

  const toneRingClass = (tone: OrbitAgentSpec['tone'], active: boolean) => {
    if (tone === 'orange') {
      return active
        ? 'border-orange-400 bg-orange-500/20 text-orange-200 shadow-[0_0_24px_rgba(249,115,22,0.38)]'
        : 'border-orange-500/35 bg-[#081326] text-orange-300 hover:border-orange-400/70';
    }
    if (tone === 'blue') {
      return active
        ? 'border-sky-400 bg-sky-500/20 text-sky-100 shadow-[0_0_24px_rgba(56,189,248,0.38)]'
        : 'border-sky-500/35 bg-[#081326] text-sky-300 hover:border-sky-400/70';
    }
    return active
      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100 shadow-[0_0_24px_rgba(34,211,238,0.42)]'
      : 'border-cyan-500/35 bg-[#081326] text-cyan-300 hover:border-cyan-400/70';
  };

  return (
    <div className="min-h-screen bg-[#040914] text-slate-100 overflow-x-hidden">
      {/* 1. Transparent Navbar that turns solid on scroll */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled || mobileMenuOpen
            ? 'bg-[#050B18]/94 backdrop-blur-md border-b border-cyan-500/20 shadow-[0_12px_36px_rgba(0,0,0,0.55)]'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-8 px-5 py-3.5 sm:px-8">
          {/* Zone 1: Wordmark */}
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-lg"
          >
            <Radio className="h-5 w-5 text-cyan-400 shrink-0" />
            <span>ReliefSwarm</span>
          </a>

          {/* Zone 2: Clean single-line anchor links */}
          <nav
            aria-label="Home Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
          >
            {HOME_NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="relative py-1 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:scale-x-0 hover:after:scale-x-100 after:bg-cyan-400 after:transition-transform after:origin-left"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onLaunchCommandCenter}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.35)] hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              <span>Launch Command Center</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/80 bg-[#071124]/80 text-slate-200 cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              aria-label="Mobile Home Navigation"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden overflow-hidden border-t border-slate-800/80 bg-[#050B18]/98 px-5 py-3 space-y-1"
            >
              {HOME_NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800/60 hover:text-cyan-300"
                >
                  {link.label}
                </a>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* 2. Full-Screen Hero */}
      <section
        id="top"
        className="relative min-h-screen flex items-center pt-24 pb-16 sm:pt-28 sm:pb-20 px-5 sm:px-8"
      >
        {/* Dark Navy, Cyan & Blue Glow Ambient Layers */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -top-32 left-1/4 h-[460px] w-[460px] rounded-full bg-cyan-500/12 blur-[120px]" />
          <div className="absolute bottom-0 right-1/6 h-[420px] w-[420px] rounded-full bg-blue-600/14 blur-[130px]" />
          <div className="absolute top-1/2 left-8 h-[240px] w-[240px] rounded-full bg-orange-500/8 blur-[110px]" />
        </div>

        <div className="relative mx-auto grid w-full max-w-[1320px] grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-cyan-300">
              Hyderabad Disaster Response · Autonomous Supply Swarm
            </p>

            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-slate-50 leading-[1.08] text-balance">
                AI Disaster Logistics for Flood-Impacted Cities.
              </h1>

              <RotatingHeroPhrase />
            </div>

            <p className="text-base sm:text-lg text-slate-300/95 leading-relaxed max-w-xl">
              ReliefSwarm coordinates six specialized AI agents across Hyderabad
              warehouses, relief shelters, and emergency trucks—detecting storm
              hazards, holding dispatch for human approval, and routing around
              submerged corridors.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onLaunchCommandCenter}
                className="min-h-[48px] inline-flex items-center gap-2.5 rounded-xl bg-cyan-500 px-6 py-3 text-sm sm:text-base font-bold text-slate-950 shadow-[0_0_32px_rgba(34,211,238,0.4)] hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                <span>Launch Command Center</span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>

              <a
                href="#how-it-works"
                className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border border-slate-700/90 bg-[#081226]/80 px-5 py-3 text-sm font-semibold text-slate-200 hover:border-cyan-400/60 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0"
              >
                See How It Works
              </a>
            </div>

            {/* Grounded Real System Scope (Zero Invented Stats) */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 max-w-lg tabular-nums">
              <div>
                <div className="text-2xl font-bold text-cyan-300">6 Agents</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Autonomous Swarm
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-100">
                  3 Depots
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Uppal · Gachibowli · Shamshabad
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-400">
                  4 Shelters
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  5 Staged Relief Trucks
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-3"
          >
            <HeroCityMapSvg />
            <div className="flex items-center justify-between gap-3 px-1">
              <span className="text-xs text-slate-400">
                Interactive OpenStreetMap · 3 Depots · 4 Shelters · 5 Trucks
              </span>
              <button
                type="button"
                onClick={onLaunchCommandCenter}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Open Live Map View</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. The Problem: Illustrated Cards Fading In on Scroll */}
      <section
        id="problem"
        className="py-20 sm:py-28 px-5 sm:px-8 border-t border-slate-800/70 bg-gradient-to-b from-[#040914] to-[#060F24]"
      >
        <div className="mx-auto max-w-[1320px] space-y-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl space-y-3"
          >
            <p className="text-xs sm:text-sm font-semibold text-orange-400">
              The Operational Challenge
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 text-balance">
              When flash floods hit, static supply chains fail in minutes.
            </h2>
            <p className="text-base text-slate-300 leading-relaxed">
              Urban flooding disrupts road access, spikes shelter demand, and
              overwhelms manual dispatch workflows simultaneously.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PROBLEM_CARDS.map((card, idx) => (
              <motion.article
                key={card.index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.38,
                  delay: idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{ y: -4 }}
                className="rounded-2xl border border-slate-800/90 situation-card p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-semibold text-orange-400 tabular-nums">
                      {card.index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-300 font-medium">
                      {card.category}
                    </span>
                  </div>
                  {card.illustration}
                  <h3 className="text-xl font-bold text-slate-50 leading-snug">
                    {card.title}
                  </h3>
                </div>
                <p className="text-sm text-slate-300/90 leading-relaxed">
                  {card.description}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. How It Works: Animated Flow from Flood Detection to Delivery */}
      <section
        id="how-it-works"
        className="py-20 sm:py-28 px-5 sm:px-8 border-t border-slate-800/70 bg-[#050C1D]"
      >
        <div className="mx-auto max-w-[1320px] space-y-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col lg:flex-row lg:items-end justify-between gap-6"
          >
            <div className="max-w-2xl space-y-3">
              <p className="text-xs sm:text-sm font-semibold text-cyan-300">
                End-to-End Autonomous Pipeline
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 text-balance">
                From storm surge detection to verified shelter restocking.
              </h2>
              <p className="text-base text-slate-300 leading-relaxed">
                Six deterministic coordination stages execute in sequence while
                preserving human operator authority before any vehicle deploys.
              </p>
            </div>

            <div className="text-xs sm:text-sm text-slate-400 tabular-nums shrink-0">
              Active Highlight:{' '}
              <span className="font-semibold text-cyan-300">
                {PIPELINE_STEPS[activeFlowIndex].step}.{' '}
                {PIPELINE_STEPS[activeFlowIndex].title}
              </span>
            </div>
          </motion.div>

          {/* Animated Progress Track */}
          <div className="relative">
            <div className="hidden lg:block h-1 w-full rounded-full bg-slate-800/90 mb-8 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-400 to-orange-400"
                animate={{
                  width: `${((activeFlowIndex + 1) / PIPELINE_STEPS.length) * 100}%`,
                }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {PIPELINE_STEPS.map((item, idx) => {
                const Icon = item.icon;
                const isActive = idx === activeFlowIndex;
                const isCompleted = idx < activeFlowIndex;

                return (
                  <motion.button
                    key={item.step}
                    type="button"
                    onMouseEnter={() => setActiveFlowIndex(idx)}
                    onFocus={() => setActiveFlowIndex(idx)}
                    onClick={() => setActiveFlowIndex(idx)}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.32,
                      delay: idx * 0.05,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`text-left rounded-2xl border p-6 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                      isActive
                        ? 'border-cyan-400/75 bg-[#091833] shadow-[0_0_32px_rgba(34,211,238,0.2)]'
                        : isCompleted
                          ? 'border-sky-500/35 bg-[#071226]/90'
                          : 'border-slate-800/90 bg-[#060F21]/85 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                          isActive
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                            : 'border-slate-700/80 bg-[#050B18] text-slate-300'
                        }`}
                      >
                        <Icon className={`h-5 w-5 ${item.accent}`} />
                      </span>
                      <span className="text-xs font-bold tabular-nums text-slate-400">
                        {item.step} · {item.agent}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-50 mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-300/90 leading-relaxed">
                      {item.detail}
                    </p>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Six AI Agents as an Orbiting Network with Hover Details */}
      <section
        id="agents"
        className="py-20 sm:py-28 px-5 sm:px-8 border-t border-slate-800/70 bg-gradient-to-b from-[#040A18] to-[#061126]"
      >
        <div className="mx-auto max-w-[1320px] space-y-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl space-y-3"
          >
            <p className="text-xs sm:text-sm font-semibold text-cyan-300">
              Multi-Agent Architecture
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 text-balance">
              Six specialized AI agents orbiting a shared state bus.
            </h2>
            <p className="text-base text-slate-300 leading-relaxed">
              Hover or select any orbiting agent to inspect how it responds to
              weather surges, stock shortages, and route hazards.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Desktop/Tablet Interactive Orbital Network */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <div className="hidden sm:flex relative h-[430px] w-full max-w-[460px] items-center justify-center">
                {/* Ambient Center Radial Glow */}
                <div
                  aria-hidden="true"
                  className="absolute h-56 w-56 rounded-full bg-cyan-500/12 blur-3xl"
                />

                {/* Rotating Dashed Orbital Track */}
                <motion.div
                  aria-hidden="true"
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 42,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  className="absolute h-[320px] w-[320px] rounded-full border border-dashed border-cyan-400/30"
                />
                <motion.div
                  aria-hidden="true"
                  animate={{ rotate: -360 }}
                  transition={{
                    duration: 28,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  className="absolute h-[210px] w-[210px] rounded-full border border-sky-500/20"
                />

                {/* SVG Connector Rays */}
                <svg
                  viewBox="-230 -215 460 430"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  {ORBIT_AGENTS.map((agent) => {
                    const rad = (agent.angleDeg * Math.PI) / 180;
                    const x = Math.cos(rad) * 158;
                    const y = Math.sin(rad) * 158;
                    const isSelected = agent.id === selectedAgent.id;
                    return (
                      <line
                        key={agent.id}
                        x1={0}
                        y1={0}
                        x2={x}
                        y2={y}
                        stroke={
                          isSelected
                            ? agent.tone === 'orange'
                              ? '#fb923c'
                              : '#22d3ee'
                            : '#1e3a5f'
                        }
                        strokeWidth={isSelected ? 2.4 : 1.2}
                        strokeDasharray={isSelected ? 'none' : '4 4'}
                      />
                    );
                  })}
                </svg>

                {/* Central Swarm Core */}
                <div className="relative z-10 flex h-28 w-28 flex-col items-center justify-center rounded-full border border-cyan-400/50 bg-[#07152C] text-center shadow-[0_0_38px_rgba(34,211,238,0.28)]">
                  <Cpu className="h-6 w-6 text-cyan-300 mb-1" />
                  <span className="text-xs font-bold text-slate-50">
                    Swarm Core
                  </span>
                  <span className="text-[10px] text-cyan-300">
                    Shared State
                  </span>
                </div>

                {/* 6 Orbiting Agent Nodes */}
                {ORBIT_AGENTS.map((agent) => {
                  const Icon = agent.icon;
                  const rad = (agent.angleDeg * Math.PI) / 180;
                  const x = Math.cos(rad) * 158;
                  const y = Math.sin(rad) * 158;
                  const isSelected = agent.id === selectedAgent.id;

                  return (
                    <motion.button
                      key={agent.id}
                      type="button"
                      onMouseEnter={() => setSelectedAgentId(agent.id)}
                      onFocus={() => setSelectedAgentId(agent.id)}
                      onClick={() => setSelectedAgentId(agent.id)}
                      whileHover={{ scale: 1.07 }}
                      whileTap={{ scale: 0.96 }}
                      style={{
                        transform: `translate(${x}px, ${y}px)`,
                      }}
                      className={`absolute z-20 flex flex-col items-center justify-center w-[98px] rounded-2xl border px-2.5 py-2.5 text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${toneRingClass(
                        agent.tone,
                        isSelected,
                      )}`}
                    >
                      <Icon className="h-4 w-4 mb-1 shrink-0" />
                      <span className="text-xs font-bold leading-tight whitespace-nowrap">
                        {agent.shortName}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Mobile Compact Orbital Selector Grid */}
              <div className="grid grid-cols-2 gap-3 w-full sm:hidden">
                {ORBIT_AGENTS.map((agent) => {
                  const Icon = agent.icon;
                  const isSelected = agent.id === selectedAgent.id;
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      onClick={() => setSelectedAgentId(agent.id)}
                      className={`flex items-center gap-2.5 rounded-xl border px-3 py-3 text-left transition-colors cursor-pointer ${toneRingClass(
                        agent.tone,
                        isSelected,
                      )}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="text-xs font-bold">{agent.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hover / Focus Agent Detail Inspector */}
            <div className="lg:col-span-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedAgent.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-2xl border border-cyan-500/30 situation-card p-6 sm:p-7 space-y-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border ${toneRingClass(
                          selectedAgent.tone,
                          true,
                        )}`}
                      >
                        <selectedAgent.icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="text-xl font-bold text-slate-50">
                          {selectedAgent.name}
                        </h3>
                        <p className="text-xs text-cyan-300 font-medium">
                          Autonomous Swarm Role
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                    {selectedAgent.role}
                  </p>

                  <div className="space-y-3 pt-4 border-t border-slate-800/80 text-sm">
                    <div>
                      <div className="text-xs font-semibold text-slate-400">
                        Activation Trigger
                      </div>
                      <div className="text-slate-100 mt-0.5">
                        {selectedAgent.trigger}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-400">
                        Coordinated Output
                      </div>
                      <div className="text-cyan-200 mt-0.5">
                        {selectedAgent.output}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Features with Icons & Hover Effects */}
      <section
        id="features"
        className="py-20 sm:py-28 px-5 sm:px-8 border-t border-slate-800/70 bg-[#040914]"
      >
        <div className="mx-auto max-w-[1320px] space-y-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl space-y-3"
          >
            <p className="text-xs sm:text-sm font-semibold text-cyan-300">
              Platform Capabilities
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 text-balance">
              Built for real-time disaster visibility and operator control.
            </h2>
            <p className="text-base text-slate-300 leading-relaxed">
              Every map layer, depot balance, vehicle marker, and AI briefing
              stays synchronized inside the command center.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURE_CARDS.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.35,
                    delay: idx * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -5 }}
                  className="group rounded-2xl border border-slate-800/90 situation-card p-6 space-y-4"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-[#050C1D] transition-colors group-hover:border-cyan-400/50 group-hover:bg-cyan-500/10">
                    <Icon className={`h-5 w-5 ${feature.accent}`} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-50 group-hover:text-cyan-200 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-slate-300/90 leading-relaxed">
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Call to Action & Quiet Footer */}
      <section className="py-20 sm:py-24 px-5 sm:px-8 border-t border-slate-800/70 bg-gradient-to-b from-[#050C1D] to-[#040914]">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto max-w-[1040px] overflow-hidden rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-[#081631] via-[#071226] to-[#0B1730] px-6 py-12 sm:px-12 sm:py-16 text-center shadow-[0_24px_70px_-20px_rgba(34,211,238,0.28)]"
        >
          <div className="mx-auto max-w-2xl space-y-5">
            <p className="text-xs sm:text-sm font-semibold text-orange-400">
              Ready for Live Flood Simulation
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 text-balance">
              Step into the Hyderabad Situation Room.
            </h2>
            <p className="text-base text-slate-300 leading-relaxed">
              Trigger a live flash-flood event, inspect agent reasoning, approve
              or reject emergency dispatch, and watch relief trucks navigate
              flood-safe corridors.
            </p>
            <div className="pt-2 flex justify-center">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onLaunchCommandCenter}
                className="min-h-[48px] inline-flex items-center gap-2.5 rounded-xl bg-cyan-500 px-7 py-3.5 text-sm sm:text-base font-bold text-slate-950 shadow-[0_0_30px_rgba(34,211,238,0.42)] hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                <span>Launch Command Center</span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-slate-800/80 bg-[#040914] px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-[1320px] flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs sm:text-sm text-slate-400">
          <div className="flex items-center gap-2.5 text-slate-200 font-semibold">
            <Radio className="h-4 w-4 text-cyan-400" />
            <span>ReliefSwarm</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="font-normal text-slate-400">
              Hyderabad Disaster Response Platform
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            {HOME_NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-cyan-300 transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={onLaunchCommandCenter}
              className="font-semibold text-cyan-300 hover:text-cyan-200 transition-colors whitespace-nowrap cursor-pointer"
            >
              Launch Command Center
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
