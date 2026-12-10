import type {
  AgentState,
  BlockedRoad,
  FloodZone,
  Shelter,
  Truck,
  Warehouse,
} from '../src/types.ts';

export const HYDERABAD_CENTER: [number, number] = [17.395, 78.465];

export function createInitialWarehouses(): Warehouse[] {
  return [
    {
      id: 'WH-1',
      name: 'Uppal Central Relief Depot',
      area: 'Uppal, East Hyderabad',
      lat: 17.4018,
      lng: 78.5602,
      stock: {
        water: 4200,
        food: 2800,
        medicine: 1100,
        blankets: 1600,
      },
      reserved: {
        water: 0,
        food: 0,
        medicine: 0,
        blankets: 0,
      },
    },
    {
      id: 'WH-2',
      name: 'Gachibowli West Logistics Hub',
      area: 'Gachibowli, West Hyderabad',
      lat: 17.4401,
      lng: 78.3489,
      stock: {
        water: 3600,
        food: 2400,
        medicine: 950,
        blankets: 1400,
      },
      reserved: {
        water: 0,
        food: 0,
        medicine: 0,
        blankets: 0,
      },
    },
    {
      id: 'WH-3',
      name: 'Shamshabad South Cargo Store',
      area: 'Shamshabad, South Hyderabad',
      lat: 17.2543,
      lng: 78.4256,
      stock: {
        water: 5000,
        food: 3100,
        medicine: 1400,
        blankets: 2000,
      },
      reserved: {
        water: 0,
        food: 0,
        medicine: 0,
        blankets: 0,
      },
    },
  ];
}

export function createInitialShelters(): Shelter[] {
  return [
    {
      id: 'SH-1',
      name: 'Musi Riverside Shelter',
      area: 'Chaderghat',
      lat: 17.3753,
      lng: 78.4877,
      capacity: 450,
      occupancy: 380,
      stock: {
        water: 900,
        food: 620,
        medicine: 260,
        blankets: 420,
      },
      criticalNeeds: {},
      status: 'nominal',
    },
    {
      id: 'SH-2',
      name: 'Begumpet Civic Relief Center',
      area: 'Begumpet',
      lat: 17.4447,
      lng: 78.4664,
      capacity: 350,
      occupancy: 260,
      stock: {
        water: 780,
        food: 520,
        medicine: 210,
        blankets: 340,
      },
      criticalNeeds: {},
      status: 'nominal',
    },
    {
      id: 'SH-3',
      name: 'LB Nagar Stadium Shelter',
      area: 'LB Nagar',
      lat: 17.3457,
      lng: 78.5522,
      capacity: 600,
      occupancy: 410,
      stock: {
        water: 1150,
        food: 840,
        medicine: 310,
        blankets: 510,
      },
      criticalNeeds: {},
      status: 'nominal',
    },
    {
      id: 'SH-4',
      name: 'Kukatpally Municipal Shelter',
      area: 'Kukatpally',
      lat: 17.4948,
      lng: 78.3996,
      capacity: 400,
      occupancy: 290,
      stock: {
        water: 860,
        food: 590,
        medicine: 240,
        blankets: 380,
      },
      criticalNeeds: {},
      status: 'nominal',
    },
  ];
}

export function createInitialTrucks(): Truck[] {
  return [
    {
      id: 'TRK-101',
      name: 'Tanker Alpha',
      homeArea: 'Uppal Depot',
      lat: 17.4032,
      lng: 78.5584,
      homeLat: 17.4032,
      homeLng: 78.5584,
      capacity: 2000,
      status: 'idle',
      assignedOrderId: null,
      progressPct: 0,
      etaMinutes: null,
      route: [],
    },
    {
      id: 'TRK-102',
      name: 'MedVan Bravo',
      homeArea: 'Secunderabad',
      lat: 17.4399,
      lng: 78.4983,
      homeLat: 17.4399,
      homeLng: 78.4983,
      capacity: 1200,
      status: 'idle',
      assignedOrderId: null,
      progressPct: 0,
      etaMinutes: null,
      route: [],
    },
    {
      id: 'TRK-103',
      name: 'Cargo Charlie',
      homeArea: 'Gachibowli Hub',
      lat: 17.4385,
      lng: 78.352,
      homeLat: 17.4385,
      homeLng: 78.352,
      capacity: 2500,
      status: 'idle',
      assignedOrderId: null,
      progressPct: 0,
      etaMinutes: null,
      route: [],
    },
    {
      id: 'TRK-104',
      name: 'Heavy Delta',
      homeArea: 'Shamshabad Hub',
      lat: 17.261,
      lng: 78.431,
      homeLat: 17.261,
      homeLng: 78.431,
      capacity: 3000,
      status: 'idle',
      assignedOrderId: null,
      progressPct: 0,
      etaMinutes: null,
      route: [],
    },
    {
      id: 'TRK-105',
      name: 'Rapid Echo',
      homeArea: 'Banjara Hills',
      lat: 17.4156,
      lng: 78.4347,
      homeLat: 17.4156,
      homeLng: 78.4347,
      capacity: 1500,
      status: 'idle',
      assignedOrderId: null,
      progressPct: 0,
      etaMinutes: null,
      route: [],
    },
  ];
}

export function createInitialFloodZones(): FloodZone[] {
  return [
    {
      id: 'FZ-MUSI',
      name: 'Musi Basin Floodplain (Amberpet–Chaderghat)',
      severity: 'severe',
      active: false,
      coordinates: [
        [17.394, 78.498],
        [17.396, 78.532],
        [17.381, 78.534],
        [17.379, 78.497],
      ],
    },
    {
      id: 'FZ-HUSSAIN',
      name: 'Balkapur Nala Surge (Khairatabad–Begumpet)',
      severity: 'moderate',
      active: false,
      coordinates: [
        [17.435, 78.457],
        [17.437, 78.477],
        [17.422, 78.478],
        [17.421, 78.458],
      ],
    },
  ];
}

export function createInitialBlockedRoads(): BlockedRoad[] {
  return [
    {
      id: 'RD-1',
      name: 'Amberpet–Chaderghat Musi Corridor',
      reason: 'Flash flood submersion (1.4m water level)',
      active: false,
      coordinates: [
        [17.3925, 78.5315],
        [17.3882, 78.5145],
        [17.3818, 78.4965],
      ],
    },
    {
      id: 'RD-2',
      name: 'Begumpet Flyover Underpass',
      reason: 'Severe waterlogging and drainage overflow',
      active: false,
      coordinates: [
        [17.436, 78.463],
        [17.4285, 78.4675],
        [17.4225, 78.4735],
      ],
    },
  ];
}

export function createInitialAgents(nowIso: string): AgentState[] {
  return [
    {
      id: 'weather',
      name: 'Weather Agent',
      role: 'Monitors Open-Meteo rainfall & flash-flood triggers',
      status: 'monitoring',
      lastAction: 'Tracking Hyderabad basin precipitation telemetry',
      updatedAt: nowIso,
    },
    {
      id: 'inventory',
      name: 'Inventory Agent',
      role: 'Audits depot stock and reserves relief supplies',
      status: 'idle',
      lastAction: 'All 3 depots balanced above safety thresholds',
      updatedAt: nowIso,
    },
    {
      id: 'procurement',
      name: 'Procurement Agent',
      role: 'Translates shelter shortfalls into relief orders',
      status: 'idle',
      lastAction: 'Standing by for shelter distress requests',
      updatedAt: nowIso,
    },
    {
      id: 'fleet',
      name: 'Fleet Agent',
      role: 'Tracks vehicle readiness and assigns nearest trucks',
      status: 'monitoring',
      lastAction: '5 relief vehicles staged across Hyderabad',
      updatedAt: nowIso,
    },
    {
      id: 'routing',
      name: 'Routing Agent',
      role: 'Computes flood-avoiding corridors via OpenRouteService',
      status: 'idle',
      lastAction: 'Road network clear; no active detours',
      updatedAt: nowIso,
    },
    {
      id: 'coordinator',
      name: 'Coordinator Agent',
      role: 'Sequences agent pipeline & enforces operator approval',
      status: 'monitoring',
      lastAction: 'Swarm ready in autonomous standby',
      updatedAt: nowIso,
    },
  ];
}

export interface RoadNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export const HYDERABAD_ROAD_NODES: RoadNode[] = [
  { id: 'uppal', name: 'Uppal Ring Road', lat: 17.4018, lng: 78.5602 },
  { id: 'habsiguda', name: 'Habsiguda', lat: 17.4068, lng: 78.541 },
  { id: 'tarnaka', name: 'Tarnaka', lat: 17.4245, lng: 78.532 },
  { id: 'vidyanagar', name: 'Vidyanagar', lat: 17.4065, lng: 78.513 },
  { id: 'amberpet', name: 'Amberpet Central', lat: 17.3885, lng: 78.5155 },
  { id: 'kachiguda', name: 'Kachiguda', lat: 17.3885, lng: 78.4945 },
  { id: 'chaderghat', name: 'Chaderghat Shelter', lat: 17.3753, lng: 78.4877 },
  { id: 'nagole', name: 'Nagole', lat: 17.374, lng: 78.559 },
  { id: 'lbnagar', name: 'LB Nagar', lat: 17.3457, lng: 78.5522 },
  { id: 'dilsukhnagar', name: 'Dilsukhnagar', lat: 17.3688, lng: 78.5247 },
  { id: 'malakpet', name: 'Malakpet', lat: 17.3728, lng: 78.504 },
  { id: 'secunderabad', name: 'Secunderabad', lat: 17.4399, lng: 78.4983 },
  { id: 'musheerabad', name: 'Musheerabad', lat: 17.419, lng: 78.498 },
  { id: 'narayanguda', name: 'Narayanguda', lat: 17.3975, lng: 78.4885 },
  { id: 'begumpet', name: 'Begumpet Shelter', lat: 17.4447, lng: 78.4664 },
  { id: 'paradise', name: 'Paradise Circle', lat: 17.4435, lng: 78.486 },
  { id: 'khairatabad', name: 'Khairatabad', lat: 17.412, lng: 78.461 },
  { id: 'panjagutta', name: 'Panjagutta', lat: 17.4265, lng: 78.451 },
  { id: 'banjara', name: 'Banjara Hills', lat: 17.4156, lng: 78.4347 },
  { id: 'jubilee', name: 'Jubilee Hills', lat: 17.4315, lng: 78.409 },
  { id: 'gachibowli', name: 'Gachibowli Hub', lat: 17.4401, lng: 78.3489 },
  { id: 'kukatpally', name: 'Kukatpally Shelter', lat: 17.4948, lng: 78.3996 },
  { id: 'erragadda', name: 'Erragadda', lat: 17.454, lng: 78.434 },
  { id: 'mehdipatnam', name: 'Mehdipatnam', lat: 17.395, lng: 78.4405 },
  { id: 'rajendranagar', name: 'Rajendranagar', lat: 17.321, lng: 78.401 },
  { id: 'shamshabad', name: 'Shamshabad Hub', lat: 17.2543, lng: 78.4256 },
  { id: 'chandrayangutta', name: 'Chandrayangutta', lat: 17.313, lng: 78.474 },
  { id: 'koti', name: 'Koti Crossroads', lat: 17.3855, lng: 78.484 },
];

export const HYDERABAD_ROAD_EDGES: Array<[string, string]> = [
  ['uppal', 'habsiguda'],
  ['uppal', 'nagole'],
  ['habsiguda', 'tarnaka'],
  ['habsiguda', 'amberpet'],
  ['tarnaka', 'secunderabad'],
  ['tarnaka', 'vidyanagar'],
  ['vidyanagar', 'musheerabad'],
  ['vidyanagar', 'kachiguda'],
  ['amberpet', 'kachiguda'],
  ['kachiguda', 'narayanguda'],
  ['kachiguda', 'koti'],
  ['koti', 'chaderghat'],
  ['nagole', 'lbnagar'],
  ['lbnagar', 'dilsukhnagar'],
  ['dilsukhnagar', 'malakpet'],
  ['malakpet', 'chaderghat'],
  ['secunderabad', 'paradise'],
  ['secunderabad', 'musheerabad'],
  ['musheerabad', 'narayanguda'],
  ['narayanguda', 'koti'],
  ['paradise', 'begumpet'],
  ['begumpet', 'erragadda'],
  ['begumpet', 'panjagutta'],
  ['panjagutta', 'khairatabad'],
  ['panjagutta', 'banjara'],
  ['khairatabad', 'koti'],
  ['banjara', 'jubilee'],
  ['banjara', 'mehdipatnam'],
  ['jubilee', 'gachibowli'],
  ['gachibowli', 'kukatpally'],
  ['gachibowli', 'mehdipatnam'],
  ['kukatpally', 'erragadda'],
  ['mehdipatnam', 'rajendranagar'],
  ['mehdipatnam', 'koti'],
  ['rajendranagar', 'shamshabad'],
  ['shamshabad', 'chandrayangutta'],
  ['chandrayangutta', 'chaderghat'],
  ['chandrayangutta', 'lbnagar'],
];
