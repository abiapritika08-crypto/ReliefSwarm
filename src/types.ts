export type SupplyType = 'water' | 'food' | 'medicine' | 'blankets';

export interface SupplyStock {
  water: number;
  food: number;
  medicine: number;
  blankets: number;
}

export interface Warehouse {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  stock: SupplyStock;
  reserved: SupplyStock;
}

export interface Shelter {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  capacity: number;
  occupancy: number;
  stock: SupplyStock;
  criticalNeeds: Partial<SupplyStock>;
  status: 'nominal' | 'shortage' | 'critical';
}

export type TruckStatus = 'idle' | 'en_route' | 'delivering';

export interface Truck {
  id: string;
  name: string;
  homeArea: string;
  lat: number;
  lng: number;
  homeLat: number;
  homeLng: number;
  capacity: number;
  status: TruckStatus;
  assignedOrderId: string | null;
  progressPct: number;
  etaMinutes: number | null;
  route: [number, number][];
}

export interface FloodZone {
  id: string;
  name: string;
  severity: 'moderate' | 'severe';
  active: boolean;
  coordinates: [number, number][];
}

export interface BlockedRoad {
  id: string;
  name: string;
  reason: string;
  active: boolean;
  coordinates: [number, number][];
}

export type OrderStatus =
  | 'pending_approval'
  | 'en_route'
  | 'delivered'
  | 'rejected';

export type DataSource = 'live' | 'mock';

export interface ReliefOrder {
  id: string;
  shelterId: string;
  shelterName: string;
  warehouseId: string;
  warehouseName: string;
  items: Partial<SupplyStock>;
  priority: 'critical' | 'high' | 'normal';
  status: OrderStatus;
  assignedTruckId: string | null;
  assignedTruckName: string | null;
  route: [number, number][];
  directRoute: [number, number][];
  distanceKm: number;
  etaMinutes: number;
  routeSource: DataSource;
  aiExplanation: string;
  aiSource: DataSource;
  createdAt: string;
  updatedAt: string;
}

export interface WeatherState {
  location: string;
  temperatureC: number;
  humidityPct: number;
  rainMm: number;
  windKmh: number;
  weatherCode: number;
  conditionLabel: string;
  precipProbabilityPct: number;
  hazardLevel: 'normal' | 'advisory' | 'severe';
  simulatedStorm: boolean;
  source: DataSource;
  updatedAt: string;
}

export type AgentId =
  | 'weather'
  | 'inventory'
  | 'procurement'
  | 'fleet'
  | 'routing'
  | 'coordinator';

export type AgentStatus =
  | 'idle'
  | 'monitoring'
  | 'active'
  | 'waiting'
  | 'completed';

export interface AgentState {
  id: AgentId;
  name: string;
  role: string;
  status: AgentStatus;
  lastAction: string;
  updatedAt: string;
}

export interface AlertItem {
  id: string;
  severity: 'critical' | 'warning' | 'info' | 'resolved';
  title: string;
  message: string;
  agent: AgentId;
  timestamp: string;
}

export interface ActivityLogEntry {
  id: string;
  agent: AgentId;
  action: string;
  detail: string;
  timestamp: string;
  source?: DataSource;
}

export interface KpiMetrics {
  openOrders: number;
  awaitingApproval: number;
  vehiclesEnRoute: number;
  totalVehicles: number;
  averageEtaMinutes: number | null;
  criticalShortages: number;
}

export type SimulationPhase =
  | 'standby'
  | 'hazard_detected'
  | 'awaiting_approval'
  | 'dispatch_active'
  | 'delivery_complete'
  | 'order_rejected';

export interface SwarmState {
  simulationPhase: SimulationPhase;
  floodActive: boolean;
  kpis: KpiMetrics;
  weather: WeatherState;
  warehouses: Warehouse[];
  shelters: Shelter[];
  trucks: Truck[];
  floodZones: FloodZone[];
  blockedRoads: BlockedRoad[];
  orders: ReliefOrder[];
  agents: AgentState[];
  alerts: AlertItem[];
  activityLog: ActivityLogEntry[];
  serviceModes: {
    weather: DataSource;
    routing: DataSource;
    ai: DataSource;
  };
  lastUpdated: string;
}
