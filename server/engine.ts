import type {
  ActivityLogEntry,
  AgentId,
  AgentStatus,
  AlertItem,
  DataSource,
  KpiMetrics,
  ReliefOrder,
  Shelter,
  SupplyStock,
  SupplyType,
  SwarmState,
  Warehouse,
} from '../src/types.ts';
import {
  createInitialAgents,
  createInitialBlockedRoads,
  createInitialFloodZones,
  createInitialShelters,
  createInitialTrucks,
  createInitialWarehouses,
} from './data.ts';
import {
  computeSafeRoute,
  explainAgentDecision,
  fetchOpenMeteoWeather,
  haversineKm,
} from './services.ts';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatItemsSummary(items: Partial<SupplyStock>): string {
  return (Object.entries(items) as Array<[SupplyType, number]>)
    .filter(([, qty]) => qty > 0)
    .map(([key, qty]) => `${qty} ${key}`)
    .join(', ');
}

export class ReliefSwarmEngine {
  private state: SwarmState;
  private onStateChange: (state: SwarmState) => void;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private orderCounter = 1001;
  private eventCounter = 1;
  private runEpoch = 0;
  private simulationRunning = false;

  constructor(onStateChange: (state: SwarmState) => void) {
    this.onStateChange = onStateChange;
    this.state = this.buildFreshState();
  }

  private buildFreshState(): SwarmState {
    const nowIso = new Date().toISOString();
    const fresh: SwarmState = {
      simulationPhase: 'standby',
      floodActive: false,
      kpis: {
        openOrders: 0,
        awaitingApproval: 0,
        vehiclesEnRoute: 0,
        totalVehicles: 5,
        averageEtaMinutes: null,
        criticalShortages: 0,
      },
      weather: {
        location: 'Hyderabad Basin (17.385°N, 78.487°E)',
        temperatureC: 28.2,
        humidityPct: 65,
        rainMm: 0.2,
        windKmh: 11.4,
        weatherCode: 2,
        conditionLabel: 'Partly cloudy',
        precipProbabilityPct: 20,
        hazardLevel: 'normal',
        simulatedStorm: false,
        source: 'mock',
        updatedAt: nowIso,
      },
      warehouses: createInitialWarehouses(),
      shelters: createInitialShelters(),
      trucks: createInitialTrucks(),
      floodZones: createInitialFloodZones(),
      blockedRoads: createInitialBlockedRoads(),
      orders: [],
      agents: createInitialAgents(nowIso),
      alerts: [],
      activityLog: [
        {
          id: `LOG-${this.eventCounter++}`,
          agent: 'coordinator',
          action: 'System initialized',
          detail:
            '3 Hyderabad depots, 4 shelters, and 5 relief vehicles online.',
          timestamp: nowIso,
        },
      ],
      serviceModes: {
        weather: 'mock',
        routing: process.env.ORS_API_KEY && process.env.ORS_API_KEY !== 'MY_ORS_API_KEY' ? 'live' : 'mock',
        ai: process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' ? 'live' : 'mock',
      },
      lastUpdated: nowIso,
    };
    this.recomputeKpis(fresh);
    return fresh;
  }

  public getState(): SwarmState {
    return structuredClone(this.state);
  }

  private emit(): void {
    this.recomputeKpis(this.state);
    this.state.lastUpdated = new Date().toISOString();
    this.onStateChange(this.getState());
  }

  private recomputeKpis(target: SwarmState): void {
    const openOrders = target.orders.filter(
      (o) => o.status === 'pending_approval' || o.status === 'en_route',
    ).length;
    const awaitingApproval = target.orders.filter(
      (o) => o.status === 'pending_approval',
    ).length;
    const activeTrucks = target.trucks.filter(
      (t) => t.status === 'en_route' || t.status === 'delivering',
    );
    const etas = activeTrucks
      .map((t) => t.etaMinutes)
      .filter((v): v is number => typeof v === 'number' && v >= 0);

    const averageEtaMinutes =
      etas.length > 0
        ? Math.round(etas.reduce((sum, v) => sum + v, 0) / etas.length)
        : null;

    const criticalShortages = target.shelters.filter(
      (s) => s.status === 'critical' || s.status === 'shortage',
    ).length;

    const kpis: KpiMetrics = {
      openOrders,
      awaitingApproval,
      vehiclesEnRoute: activeTrucks.length,
      totalVehicles: target.trucks.length,
      averageEtaMinutes,
      criticalShortages,
    };
    target.kpis = kpis;
  }

  private setAgent(
    id: AgentId,
    status: AgentStatus,
    lastAction: string,
  ): void {
    const agent = this.state.agents.find((a) => a.id === id);
    if (agent) {
      agent.status = status;
      agent.lastAction = lastAction;
      agent.updatedAt = new Date().toISOString();
    }
  }

  private pushAlert(
    severity: AlertItem['severity'],
    title: string,
    message: string,
    agent: AgentId,
  ): void {
    this.state.alerts.unshift({
      id: `ALT-${this.eventCounter++}`,
      severity,
      title,
      message,
      agent,
      timestamp: new Date().toISOString(),
    });
    if (this.state.alerts.length > 25) {
      this.state.alerts = this.state.alerts.slice(0, 25);
    }
  }

  private pushLog(
    agent: AgentId,
    action: string,
    detail: string,
    source?: DataSource,
  ): void {
    const entry: ActivityLogEntry = {
      id: `LOG-${this.eventCounter++}`,
      agent,
      action,
      detail,
      timestamp: new Date().toISOString(),
      source,
    };
    this.state.activityLog.unshift(entry);
    if (this.state.activityLog.length > 60) {
      this.state.activityLog = this.state.activityLog.slice(0, 60);
    }
  }

  public async initializeWeather(): Promise<SwarmState> {
    const epoch = this.runEpoch;
    const weather = await fetchOpenMeteoWeather();
    if (epoch !== this.runEpoch) return this.getState();

    // Preserve simulated storm overlay if flood is currently active
    if (this.state.floodActive) {
      this.state.weather = {
        ...weather,
        rainMm: 64.5,
        precipProbabilityPct: 96,
        conditionLabel: 'Severe monsoon cloudburst (Simulated)',
        hazardLevel: 'severe',
        simulatedStorm: true,
      };
    } else {
      this.state.weather = weather;
    }

    this.state.serviceModes.weather = weather.source;
    this.setAgent(
      'weather',
      this.state.floodActive ? 'active' : 'monitoring',
      `Open-Meteo (${weather.source}): ${weather.temperatureC}°C, ${weather.rainMm} mm/h`,
    );
    this.pushLog(
      'weather',
      'Telemetry synced',
      `${weather.conditionLabel}, ${weather.temperatureC}°C, ${weather.rainMm} mm/h (${weather.source})`,
      weather.source,
    );
    this.emit();
    return this.getState();
  }

  public async simulateFlood(): Promise<{ state: SwarmState; message: string }> {
    if (this.simulationRunning) {
      return {
        state: this.getState(),
        message: 'Flood response sequence already in progress.',
      };
    }

    const pendingOrder = this.state.orders.find(
      (o) => o.status === 'pending_approval',
    );
    if (pendingOrder) {
      return {
        state: this.getState(),
        message: `Order ${pendingOrder.id} is already awaiting operator approval.`,
      };
    }

    this.simulationRunning = true;
    const epoch = this.runEpoch;

    try {
      this.state.simulationPhase = 'hazard_detected';
      this.state.floodActive = true;

      // 1. Weather Agent detects severe rainfall & triggers flood polygons
      const liveBaseline = await fetchOpenMeteoWeather();
      if (epoch !== this.runEpoch) {
        return { state: this.getState(), message: 'Simulation reset.' };
      }

      this.state.serviceModes.weather = liveBaseline.source;
      this.state.weather = {
        ...liveBaseline,
        rainMm: 64.5,
        windKmh: Math.max(liveBaseline.windKmh, 38.4),
        precipProbabilityPct: 96,
        conditionLabel: 'Severe monsoon cloudburst (Simulated)',
        hazardLevel: 'severe',
        simulatedStorm: true,
      };

      for (const fz of this.state.floodZones) {
        fz.active = true;
      }
      for (const rd of this.state.blockedRoads) {
        rd.active = true;
      }

      this.setAgent(
        'weather',
        'active',
        'Severe cloudburst (64.5 mm/h) detected over Musi & Hussain Sagar basins',
      );
      this.setAgent(
        'coordinator',
        'active',
        'Activated flood protocol; evaluating road closures and shelter distress',
      );
      this.pushAlert(
        'critical',
        'Flash Flood Warning — Musi & Balkapur Basins',
        'Amberpet–Chaderghat Causeway and Begumpet Underpass blocked by rising floodwater.',
        'weather',
      );
      this.pushLog(
        'weather',
        'Hazard detected',
        '64.5 mm/h rain surge; 2 flood zones & 2 road blockages activated.',
        liveBaseline.source,
      );
      this.emit();

      await delay(350);
      if (epoch !== this.runEpoch) {
        return { state: this.getState(), message: 'Simulation reset.' };
      }

      // 2. Select affected shelter (SH-1 primary, SH-2 secondary if SH-1 already fulfilled)
      const sh1Delivered = this.state.orders.some(
        (o) => o.shelterId === 'SH-1' && o.status === 'delivered',
      );
      const targetShelter: Shelter = sh1Delivered
        ? (this.state.shelters.find((s) => s.id === 'SH-2') ??
          this.state.shelters[0])
        : this.state.shelters[0];

      const requestedItems: Partial<SupplyStock> =
        targetShelter.id === 'SH-1'
          ? { water: 800, medicine: 250 }
          : { food: 600, blankets: 300 };

      if (targetShelter.id === 'SH-1') {
        targetShelter.stock.water = 120;
        targetShelter.stock.medicine = 40;
      } else {
        targetShelter.stock.food = 95;
        targetShelter.stock.blankets = 45;
      }
      targetShelter.criticalNeeds = requestedItems;
      targetShelter.status = 'critical';

      const itemsSummary = formatItemsSummary(requestedItems);
      this.pushAlert(
        'critical',
        `Critical Shortage at ${targetShelter.name}`,
        `Emergency request received for ${itemsSummary}.`,
        'procurement',
      );
      this.pushLog(
        'procurement',
        'Distress signal received',
        `${targetShelter.name} (${targetShelter.area}) requests ${itemsSummary}.`,
      );
      this.emit();

      await delay(350);
      if (epoch !== this.runEpoch) {
        return { state: this.getState(), message: 'Simulation reset.' };
      }

      // 3. Inventory Agent finds nearest warehouse with sufficient unreserved stock
      const candidateWarehouses = this.state.warehouses
        .filter((wh) =>
          (Object.entries(requestedItems) as Array<[SupplyType, number]>).every(
            ([item, qty]) => wh.stock[item] - wh.reserved[item] >= qty,
          ),
        )
        .sort(
          (a, b) =>
            haversineKm(a.lat, a.lng, targetShelter.lat, targetShelter.lng) -
            haversineKm(b.lat, b.lng, targetShelter.lat, targetShelter.lng),
        );

      const chosenWarehouse: Warehouse | undefined = candidateWarehouses[0];
      if (!chosenWarehouse) {
        this.setAgent(
          'inventory',
          'waiting',
          'Insufficient unreserved depot stock for emergency request',
        );
        this.pushAlert(
          'warning',
          'Depot Stock Insufficient',
          `No warehouse holds sufficient unreserved stock for ${itemsSummary}.`,
          'inventory',
        );
        this.emit();
        return {
          state: this.getState(),
          message: 'No warehouse had sufficient stock for the request.',
        };
      }

      for (const [item, qty] of Object.entries(requestedItems) as Array<
        [SupplyType, number]
      >) {
        chosenWarehouse.reserved[item] += qty;
      }

      this.setAgent(
        'inventory',
        'completed',
        `Matched & reserved ${itemsSummary} at ${chosenWarehouse.name}`,
      );
      this.pushLog(
        'inventory',
        'Supplies matched & reserved',
        `${chosenWarehouse.id} (${chosenWarehouse.name}) holds sufficient stock for ${itemsSummary}.`,
      );
      this.emit();

      await delay(300);
      if (epoch !== this.runEpoch) {
        return { state: this.getState(), message: 'Simulation reset.' };
      }

      // 4. Routing preview & Procurement creates order awaiting approval
      const previewRoute = await computeSafeRoute(
        chosenWarehouse,
        targetShelter,
        this.state.floodZones,
        this.state.blockedRoads,
      );
      if (epoch !== this.runEpoch) {
        return { state: this.getState(), message: 'Simulation reset.' };
      }

      this.state.serviceModes.routing = previewRoute.source;

      const nowIso = new Date().toISOString();
      const orderId = `ORD-${this.orderCounter++}`;
      const newOrder: ReliefOrder = {
        id: orderId,
        shelterId: targetShelter.id,
        shelterName: targetShelter.name,
        warehouseId: chosenWarehouse.id,
        warehouseName: chosenWarehouse.name,
        items: requestedItems,
        priority: 'critical',
        status: 'pending_approval',
        assignedTruckId: null,
        assignedTruckName: null,
        route: previewRoute.route,
        directRoute: previewRoute.directRoute,
        distanceKm: previewRoute.distanceKm,
        etaMinutes: previewRoute.etaMinutes,
        routeSource: previewRoute.source,
        aiExplanation: 'Generating coordinator briefing...',
        aiSource: this.state.serviceModes.ai,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      this.state.orders.unshift(newOrder);
      this.state.simulationPhase = 'awaiting_approval';

      this.setAgent(
        'procurement',
        'completed',
        `Created ${orderId} (${itemsSummary}) for ${targetShelter.area}`,
      );
      this.setAgent(
        'routing',
        'completed',
        `Plotted ${previewRoute.distanceKm} km flood-safe bypass (${previewRoute.source})`,
      );
      this.setAgent(
        'coordinator',
        'waiting',
        `Holding ${orderId} for operator Approve / Reject decision`,
      );
      this.pushLog(
        'procurement',
        'Relief order created',
        `${orderId}: ${chosenWarehouse.name} → ${targetShelter.name} (${itemsSummary}).`,
      );
      this.pushLog(
        'coordinator',
        'Awaiting operator approval',
        `${orderId} queued for authorization before fleet dispatch.`,
      );
      this.emit();

      // 5. Gemini explains agent decision
      const briefing = await explainAgentDecision({
        stage: 'awaiting_approval',
        order: newOrder,
        weather: this.state.weather,
        activeFloods: this.state.floodZones.filter((f) => f.active),
        activeBlockedRoads: this.state.blockedRoads.filter((r) => r.active),
      });
      if (epoch !== this.runEpoch) {
        return { state: this.getState(), message: 'Simulation reset.' };
      }

      newOrder.aiExplanation = briefing.explanation;
      newOrder.aiSource = briefing.source;
      this.state.serviceModes.ai = briefing.source;
      this.pushLog(
        'coordinator',
        briefing.error ? 'Decision briefing fallback' : 'Decision briefing ready',
        briefing.error
          ? `${briefing.error} Showing operational summary.`
          : briefing.explanation,
        briefing.source,
      );
      this.emit();

      return {
        state: this.getState(),
        message: `Flood simulation triggered. Order ${orderId} is awaiting approval.`,
      };
    } finally {
      this.simulationRunning = false;
    }
  }

  public async approveOrder(
    orderId: string,
  ): Promise<{ ok: boolean; error?: string; state: SwarmState }> {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) {
      return { ok: false, error: `Order ${orderId} not found.`, state: this.getState() };
    }
    if (order.status !== 'pending_approval') {
      return {
        ok: false,
        error: `Order ${orderId} is already ${order.status.replace('_', ' ')}.`,
        state: this.getState(),
      };
    }

    const warehouse = this.state.warehouses.find((w) => w.id === order.warehouseId);
    const shelter = this.state.shelters.find((s) => s.id === order.shelterId);
    if (!warehouse || !shelter) {
      return {
        ok: false,
        error: 'Warehouse or shelter missing for order.',
        state: this.getState(),
      };
    }

    const totalUnits = Object.values(order.items).reduce<number>(
      (sum, v) => sum + (v ?? 0),
      0,
    );

    const idleTrucks = this.state.trucks
      .filter((t) => t.status === 'idle' && t.capacity >= totalUnits)
      .sort(
        (a, b) =>
          haversineKm(a.lat, a.lng, warehouse.lat, warehouse.lng) -
          haversineKm(b.lat, b.lng, warehouse.lat, warehouse.lng),
      );

    const truck =
      idleTrucks[0] ??
      this.state.trucks
        .filter((t) => t.status === 'idle')
        .sort(
          (a, b) =>
            haversineKm(a.lat, a.lng, warehouse.lat, warehouse.lng) -
            haversineKm(b.lat, b.lng, warehouse.lat, warehouse.lng),
        )[0];

    if (!truck) {
      return {
        ok: false,
        error: 'No idle vehicles available in fleet.',
        state: this.getState(),
      };
    }

    const epoch = this.runEpoch;
    const routeResult = await computeSafeRoute(
      warehouse,
      shelter,
      this.state.floodZones,
      this.state.blockedRoads,
    );
    if (epoch !== this.runEpoch) {
      return { ok: true, state: this.getState() };
    }

    this.state.serviceModes.routing = routeResult.source;

    order.status = 'en_route';
    order.assignedTruckId = truck.id;
    order.assignedTruckName = truck.name;
    order.route = routeResult.route;
    order.directRoute = routeResult.directRoute;
    order.distanceKm = routeResult.distanceKm;
    order.etaMinutes = routeResult.etaMinutes;
    order.routeSource = routeResult.source;
    order.updatedAt = new Date().toISOString();

    truck.status = 'en_route';
    truck.assignedOrderId = order.id;
    truck.route = routeResult.route;
    truck.lat = routeResult.route[0][0];
    truck.lng = routeResult.route[0][1];
    truck.progressPct = 0;
    truck.etaMinutes = routeResult.etaMinutes;

    this.state.simulationPhase = 'dispatch_active';

    this.setAgent(
      'coordinator',
      'active',
      `Approved ${order.id}; authorized dispatch via ${truck.id}`,
    );
    this.setAgent(
      'fleet',
      'active',
      `Dispatched ${truck.id} (${truck.name}) from ${warehouse.area}`,
    );
    this.setAgent(
      'routing',
      'active',
      `Guidance active: ${routeResult.distanceKm} km safe detour (${routeResult.source})`,
    );

    this.pushAlert(
      'info',
      `Dispatch Authorized — ${truck.id} En Route`,
      `${truck.name} departed ${warehouse.name} toward ${shelter.name} avoiding flood zones.`,
      'fleet',
    );
    this.pushLog(
      'coordinator',
      'Order approved',
      `Operator authorized ${order.id}. Dispatch sequence initiated.`,
    );
    this.pushLog(
      'fleet',
      'Vehicle assigned',
      `${truck.id} (${truck.name}) assigned to ${order.id}.`,
    );
    this.pushLog(
      'routing',
      'Safe route locked',
      `${routeResult.distanceKm} km bypass avoiding active flood polygons (ETA ${routeResult.etaMinutes} min, ${routeResult.source}).`,
      routeResult.source,
    );

    this.ensureMovementLoop();
    this.emit();

    // Update Gemini briefing in background without blocking dispatch response
    void explainAgentDecision({
      stage: 'approved',
      order,
      weather: this.state.weather,
      activeFloods: this.state.floodZones.filter((f) => f.active),
      activeBlockedRoads: this.state.blockedRoads.filter((r) => r.active),
    }).then((briefing) => {
      if (epoch !== this.runEpoch) return;
      order.aiExplanation = briefing.explanation;
      order.aiSource = briefing.source;
      this.state.serviceModes.ai = briefing.source;
      this.emit();
    });

    return { ok: true, state: this.getState() };
  }

  public async rejectOrder(
    orderId: string,
  ): Promise<{ ok: boolean; error?: string; state: SwarmState }> {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) {
      return { ok: false, error: `Order ${orderId} not found.`, state: this.getState() };
    }
    if (order.status !== 'pending_approval') {
      return {
        ok: false,
        error: `Order ${orderId} is already ${order.status.replace('_', ' ')}.`,
        state: this.getState(),
      };
    }

    const warehouse = this.state.warehouses.find((w) => w.id === order.warehouseId);
    if (warehouse) {
      for (const [item, qty] of Object.entries(order.items) as Array<
        [SupplyType, number]
      >) {
        warehouse.reserved[item] = Math.max(0, warehouse.reserved[item] - qty);
      }
    }

    order.status = 'rejected';
    order.assignedTruckId = null;
    order.assignedTruckName = null;
    order.updatedAt = new Date().toISOString();

    const hasEnRoute = this.state.orders.some((o) => o.status === 'en_route');
    if (!hasEnRoute) {
      this.state.simulationPhase = 'order_rejected';
    }

    this.setAgent(
      'coordinator',
      'idle',
      `Operator rejected ${order.id}; no truck dispatched`,
    );
    this.setAgent(
      'inventory',
      'idle',
      `Released reserved supplies back to ${order.warehouseName}`,
    );
    this.setAgent(
      'fleet',
      'monitoring',
      'No vehicle dispatched; 5 trucks remain staged',
    );
    this.setAgent('routing', 'idle', 'Route cancelled on operator rejection');

    this.pushAlert(
      'warning',
      `Order ${order.id} Rejected`,
      `No truck dispatched to ${order.shelterName}. Reserved supplies released at ${order.warehouseName}.`,
      'coordinator',
    );
    this.pushLog(
      'coordinator',
      'Order rejected',
      `Operator rejected ${order.id}. Zero vehicles dispatched; depot stock unchanged.`,
    );

    const epoch = this.runEpoch;
    const briefing = await explainAgentDecision({
      stage: 'rejected',
      order,
      weather: this.state.weather,
      activeFloods: this.state.floodZones.filter((f) => f.active),
      activeBlockedRoads: this.state.blockedRoads.filter((r) => r.active),
    });
    if (epoch !== this.runEpoch) {
      return { ok: true, state: this.getState() };
    }

    order.aiExplanation = briefing.explanation;
    order.aiSource = briefing.source;
    this.state.serviceModes.ai = briefing.source;
    this.emit();

    return { ok: true, state: this.getState() };
  }

  public async explainOrder(
    orderId: string,
  ): Promise<{ ok: boolean; error?: string; status?: number; state: SwarmState }> {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) {
      return {
        ok: false,
        error: `Order ${orderId} not found.`,
        status: 404,
        state: this.getState(),
      };
    }

    const stage =
      order.status === 'pending_approval'
        ? 'awaiting_approval'
        : order.status === 'en_route'
          ? 'approved'
          : order.status === 'rejected'
            ? 'rejected'
            : 'delivered';

    const epoch = this.runEpoch;
    const briefing = await explainAgentDecision({
      stage,
      order,
      weather: this.state.weather,
      activeFloods: this.state.floodZones.filter((f) => f.active),
      activeBlockedRoads: this.state.blockedRoads.filter((r) => r.active),
    });
    if (epoch !== this.runEpoch) return { ok: true, state: this.getState() };

    order.aiExplanation = briefing.explanation;
    order.aiSource = briefing.source;
    order.updatedAt = new Date().toISOString();
    this.state.serviceModes.ai = briefing.source;
    this.pushLog(
      'coordinator',
      briefing.error ? 'Gemini briefing API error' : 'Refreshed decision briefing',
      briefing.error
        ? `${order.id}: ${briefing.error}`
        : `${order.id} explanation updated (${briefing.source}).`,
      briefing.source,
    );
    this.emit();

    if (briefing.error) {
      return {
        ok: false,
        error: briefing.error,
        status: briefing.errorStatus ?? 502,
        state: this.getState(),
      };
    }
    return { ok: true, state: this.getState() };
  }

  private ensureMovementLoop(): void {
    if (this.tickTimer) return;
    this.tickTimer = setInterval(() => {
      this.stepFleetMovement();
    }, 550);
  }

  private stepFleetMovement(): void {
    const activeTrucks = this.state.trucks.filter(
      (t) => t.status === 'en_route' && t.assignedOrderId,
    );
    if (activeTrucks.length === 0) {
      if (this.tickTimer) {
        clearInterval(this.tickTimer);
        this.tickTimer = null;
      }
      return;
    }

    for (const truck of activeTrucks) {
      const order = this.state.orders.find((o) => o.id === truck.assignedOrderId);
      if (!order || truck.route.length < 2) {
        truck.status = 'idle';
        truck.assignedOrderId = null;
        continue;
      }

      const nextPct = Math.min(100, truck.progressPct + 5);
      truck.progressPct = nextPct;

      const routeIdx = Math.min(
        truck.route.length - 1,
        Math.floor((nextPct / 100) * (truck.route.length - 1)),
      );
      truck.lat = truck.route[routeIdx][0];
      truck.lng = truck.route[routeIdx][1];

      const remainingEta = Math.max(
        0,
        Math.ceil(order.etaMinutes * (1 - nextPct / 100)),
      );
      truck.etaMinutes = remainingEta;

      if (nextPct >= 100) {
        this.completeDelivery(order, truck.id);
      }
    }

    this.emit();
  }

  private completeDelivery(order: ReliefOrder, truckId: string): void {
    const truck = this.state.trucks.find((t) => t.id === truckId);
    const warehouse = this.state.warehouses.find((w) => w.id === order.warehouseId);
    const shelter = this.state.shelters.find((s) => s.id === order.shelterId);

    if (warehouse) {
      for (const [item, qty] of Object.entries(order.items) as Array<
        [SupplyType, number]
      >) {
        warehouse.stock[item] = Math.max(0, warehouse.stock[item] - qty);
        warehouse.reserved[item] = Math.max(0, warehouse.reserved[item] - qty);
      }
    }

    if (shelter) {
      for (const [item, qty] of Object.entries(order.items) as Array<
        [SupplyType, number]
      >) {
        shelter.stock[item] += qty;
      }
      shelter.criticalNeeds = {};
      shelter.status = 'nominal';
    }

    order.status = 'delivered';
    order.etaMinutes = 0;
    order.updatedAt = new Date().toISOString();

    if (truck) {
      truck.status = 'idle';
      truck.assignedOrderId = null;
      truck.progressPct = 0;
      truck.etaMinutes = null;
      truck.route = [];
    }

    const anyOpen = this.state.orders.some(
      (o) => o.status === 'pending_approval' || o.status === 'en_route',
    );
    if (!anyOpen) {
      this.state.simulationPhase = 'delivery_complete';
    }

    const itemsSummary = formatItemsSummary(order.items);
    this.setAgent(
      'fleet',
      'completed',
      `${truckId} delivered ${itemsSummary} to ${order.shelterName}`,
    );
    this.setAgent(
      'inventory',
      'completed',
      `Deducted ${itemsSummary} from ${order.warehouseName}`,
    );
    this.setAgent(
      'coordinator',
      'completed',
      `${order.id} fulfilled; shelter ${order.shelterId} stabilized`,
    );

    this.pushAlert(
      'resolved',
      `Delivery Completed — ${order.id}`,
      `${order.assignedTruckName ?? truckId} delivered ${itemsSummary} to ${order.shelterName}. Depot inventory updated.`,
      'coordinator',
    );
    this.pushLog(
      'fleet',
      'Cargo delivered',
      `${truckId} arrived at ${order.shelterName}.`,
    );
    this.pushLog(
      'inventory',
      'Inventory reduced',
      `${order.warehouseName} deducted ${itemsSummary}; ${order.shelterName} restocked.`,
    );

    const epoch = this.runEpoch;
    void explainAgentDecision({
      stage: 'delivered',
      order,
      weather: this.state.weather,
      activeFloods: this.state.floodZones.filter((f) => f.active),
      activeBlockedRoads: this.state.blockedRoads.filter((r) => r.active),
    }).then((briefing) => {
      if (epoch !== this.runEpoch) return;
      order.aiExplanation = briefing.explanation;
      order.aiSource = briefing.source;
      this.state.serviceModes.ai = briefing.source;
      this.emit();
    });
  }

  public async reset(): Promise<SwarmState> {
    this.runEpoch += 1;
    this.simulationRunning = false;
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }

    this.orderCounter = 1001;
    this.state = this.buildFreshState();
    this.pushLog(
      'coordinator',
      'Simulation reset',
      'All Hyderabad depots, shelters, vehicles, and hazard layers restored.',
    );
    this.emit();

    await this.initializeWeather();
    return this.getState();
  }
}
