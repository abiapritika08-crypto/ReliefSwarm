import {
  Building2,
  Grid3X3,
  PackageCheck,
  PieChart as PieIcon,
  Truck as TruckIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  ReliefOrder,
  Shelter,
  SupplyType,
  Truck,
  Warehouse,
} from '../types.ts';

const TOOLTIP_STYLE = {
  backgroundColor: '#050A15',
  border: '1px solid rgba(34, 211, 238, 0.28)',
  borderRadius: '10px',
  color: '#f1f5f9',
  fontSize: '12px',
};

const SUPPLY_COLUMNS: Array<{
  key: SupplyType;
  label: string;
  baselineMax: number;
}> = [
  { key: 'water', label: 'Water', baselineMax: 5000 },
  { key: 'food', label: 'Food', baselineMax: 3100 },
  { key: 'medicine', label: 'Medicine', baselineMax: 1400 },
  { key: 'blankets', label: 'Blankets', baselineMax: 2000 },
];

export function DepotSupplyHeatmapCard({
  warehouses,
  shelters,
}: {
  warehouses: Warehouse[];
  shelters: Shelter[];
}) {
  const heatTone = (qty: number, maxRef: number, isShortageNeed: boolean) => {
    if (isShortageNeed || qty <= 120) {
      return 'border-red-500/55 bg-red-950/50 text-red-200';
    }
    const ratio = qty / maxRef;
    if (ratio < 0.28) {
      return 'border-orange-500/45 bg-orange-950/35 text-orange-200';
    }
    if (ratio >= 0.7) {
      return 'border-cyan-400/40 bg-cyan-950/40 text-cyan-200';
    }
    return 'border-slate-700/80 bg-[#071124] text-slate-200';
  };

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16 }}
      className="rounded-2xl border border-slate-800/90 situation-card p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Grid3X3 className="h-4 w-4 text-cyan-400" />
          <div>
            <h3 className="text-base font-bold text-slate-100">
              Depot &amp; Shelter Supply Heatmap
            </h3>
            <p className="text-xs text-slate-400">
              Matrix highlighting reserved depot allocations and shelter shortages
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-cyan-500/45 border border-cyan-400/60" />
            High
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-orange-500/40 border border-orange-400/60" />
            Low
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-red-500/50 border border-red-400/70" />
            Shortage
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-separate border-spacing-1.5">
          <thead>
            <tr className="text-slate-400">
              <th className="py-1 px-2 font-medium">Facility</th>
              {SUPPLY_COLUMNS.map((col) => (
                <th key={col.key} className="py-1 px-2 font-medium text-center">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {warehouses.map((wh) => (
              <tr key={wh.id}>
                <td className="py-1.5 px-2 whitespace-nowrap">
                  <div className="font-semibold text-cyan-300">{wh.id}</div>
                  <div className="text-[11px] text-slate-400">
                    {wh.area.split(',')[0]}
                  </div>
                </td>
                {SUPPLY_COLUMNS.map((col) => {
                  const qty = wh.stock[col.key];
                  const res = wh.reserved[col.key];
                  return (
                    <td key={col.key}>
                      <div
                        className={`rounded-lg border px-2.5 py-2 text-center ${heatTone(
                          qty,
                          col.baselineMax,
                          false,
                        )}`}
                      >
                        <div className="font-bold text-sm">
                          {qty.toLocaleString()}
                        </div>
                        {res > 0 && (
                          <div className="text-[10px] text-orange-300 font-semibold">
                            -{res} res
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}

            {shelters.map((sh) => (
              <tr key={sh.id}>
                <td className="py-1.5 px-2 whitespace-nowrap">
                  <div className="font-semibold text-slate-100">{sh.id}</div>
                  <div className="text-[11px] text-slate-400">{sh.area}</div>
                </td>
                {SUPPLY_COLUMNS.map((col) => {
                  const qty = sh.stock[col.key];
                  const need = sh.criticalNeeds[col.key] ?? 0;
                  const isShortage = sh.status !== 'nominal' && need > 0;
                  return (
                    <td key={col.key}>
                      <div
                        className={`rounded-lg border px-2.5 py-2 text-center ${heatTone(
                          qty,
                          1200,
                          isShortage,
                        )}`}
                      >
                        <div className="font-bold text-sm">
                          {qty.toLocaleString()}
                        </div>
                        {isShortage && (
                          <div className="text-[10px] font-semibold uppercase text-red-300">
                            Need +{need}
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}

export function WarehouseStockChartCard({
  warehouses,
}: {
  warehouses: Warehouse[];
}) {
  const warehouseChartData = warehouses.map((wh) => ({
    name: `${wh.id} (${wh.area.split(',')[0]})`,
    Water: wh.stock.water,
    Food: wh.stock.food,
    Medicine: wh.stock.medicine,
    Blankets: wh.stock.blankets,
  }));

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16 }}
      className="rounded-2xl border border-slate-800/90 situation-card p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PackageCheck className="h-4 w-4 text-cyan-400" />
          <h3 className="text-base font-bold text-slate-100">
            Inventory by Supply &amp; Warehouse
          </h3>
        </div>
        <span className="text-xs tabular-nums text-slate-400">
          {warehouses.length} depots
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3.5 text-xs text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#22d3ee]" />
          Water
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#38bdf8]" />
          Food
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#818cf8]" />
          Medicine
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#64748b]" />
          Blankets
        </span>
      </div>

      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={warehouseChartData}
            margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148, 163, 184, 0.12)"
              vertical={false}
            />
            <XAxis
              dataKey="name"
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(148, 163, 184, 0.2)' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="Water" stackId="a" fill="#22d3ee" />
            <Bar dataKey="Food" stackId="a" fill="#38bdf8" />
            <Bar dataKey="Medicine" stackId="a" fill="#818cf8" />
            <Bar
              dataKey="Blankets"
              stackId="a"
              fill="#64748b"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

export function ShelterStockChartCard({ shelters }: { shelters: Shelter[] }) {
  const shelterChartData = shelters.map((sh) => ({
    name: `${sh.id} (${sh.area})`,
    Water: sh.stock.water,
    Food: sh.stock.food,
    Medicine: sh.stock.medicine,
    Blankets: sh.stock.blankets,
  }));

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16 }}
      className="rounded-2xl border border-slate-800/90 situation-card p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-cyan-400" />
          <h3 className="text-base font-bold text-slate-100">
            Shelter Supply Stock
          </h3>
        </div>
        <span className="text-xs tabular-nums text-slate-400">
          {shelters.length} shelters
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3.5 text-xs text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#22d3ee]" />
          Water
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#38bdf8]" />
          Food
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#818cf8]" />
          Medicine
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#64748b]" />
          Blankets
        </span>
      </div>

      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={shelterChartData}
            margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148, 163, 184, 0.12)"
              vertical={false}
            />
            <XAxis
              dataKey="name"
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(148, 163, 184, 0.2)' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="Water" stackId="b" fill="#22d3ee" />
            <Bar dataKey="Food" stackId="b" fill="#38bdf8" />
            <Bar dataKey="Medicine" stackId="b" fill="#818cf8" />
            <Bar
              dataKey="Blankets"
              stackId="b"
              fill="#64748b"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

export function OrderStatusDonutCard({ orders }: { orders: ReliefOrder[] }) {
  const orderStatusData = [
    {
      name: 'Pending',
      value: orders.filter((o) => o.status === 'pending_approval').length,
      color: '#fb923c',
    },
    {
      name: 'En Route',
      value: orders.filter((o) => o.status === 'en_route').length,
      color: '#22d3ee',
    },
    {
      name: 'Delivered',
      value: orders.filter((o) => o.status === 'delivered').length,
      color: '#10b981',
    },
    {
      name: 'Rejected',
      value: orders.filter((o) => o.status === 'rejected').length,
      color: '#ef4444',
    },
  ].filter((d) => d.value > 0);

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16 }}
      className="rounded-2xl border border-slate-800/90 situation-card p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PieIcon className="h-4 w-4 text-cyan-400" />
          <h3 className="text-base font-bold text-slate-100">
            Relief Orders by Status
          </h3>
        </div>
        <span className="text-xs tabular-nums text-slate-400">
          {orders.length} orders
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="flex h-[263px] flex-col items-center justify-center rounded-xl border border-dashed border-cyan-500/25 bg-[#050A15]/70 px-4 text-center space-y-2.5">
          <div className="relative flex h-16 w-16 items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 rounded-full border-2 border-dashed border-cyan-400/40"
            />
            <PieIcon className="h-6 w-6 text-cyan-400/80" />
          </div>
          <p className="text-sm font-semibold text-slate-200">
            No relief orders created yet
          </p>
          <p className="text-xs text-slate-400">
            Run Simulate Flood to generate a shelter order and populate live status counts.
          </p>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-4 min-h-[263px]">
          <div className="h-[195px] w-full sm:w-[58%] min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={orderStatusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={76}
                  paddingAngle={3}
                  stroke="none"
                >
                  {orderStatusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="w-full sm:w-[42%] space-y-2 text-xs">
            {orderStatusData.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-[#050A15]/80 px-3 py-2"
              >
                <span className="inline-flex items-center gap-2 text-slate-200">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-semibold tabular-nums text-slate-100">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

export function VehicleStatusChartCard({ trucks }: { trucks: Truck[] }) {
  const vehicleStatusData = [
    {
      status: 'Idle',
      count: trucks.filter((t) => t.status === 'idle').length,
      color: '#64748b',
    },
    {
      status: 'En Route',
      count: trucks.filter((t) => t.status === 'en_route').length,
      color: '#22d3ee',
    },
    {
      status: 'Delivering',
      count: trucks.filter((t) => t.status === 'delivering').length,
      color: '#10b981',
    },
  ];

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16 }}
      className="rounded-2xl border border-slate-800/90 situation-card p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TruckIcon className="h-4 w-4 text-cyan-400" />
          <h3 className="text-base font-bold text-slate-100">
            Vehicles by Status
          </h3>
        </div>
        <span className="text-xs tabular-nums text-slate-400">
          {trucks.length} total fleet
        </span>
      </div>

      <div className="h-[263px] w-full">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={vehicleStatusData}
            layout="vertical"
            margin={{ top: 10, right: 18, left: 6, bottom: 6 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148, 163, 184, 0.12)"
              horizontal={false}
            />
            <XAxis
              type="number"
              allowDecimals={false}
              domain={[0, Math.max(5, trucks.length)]}
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(148, 163, 184, 0.2)' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="status"
              width={74}
              tick={{ fill: '#cbd5e1', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={26}>
              {vehicleStatusData.map((entry) => (
                <Cell key={entry.status} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

export function AnalyticsCharts({
  warehouses,
  trucks,
  orders,
}: {
  warehouses: Warehouse[];
  trucks: Truck[];
  orders: ReliefOrder[];
}) {
  return (
    <section
      id="charts-view"
      className="space-y-4"
      aria-label="Analytics Charts"
    >
      <div>
        <h2 className="text-lg font-bold text-slate-100">
          Operations Analytics
        </h2>
        <p className="text-sm text-slate-400">
          Live supply stock, relief order status, and fleet distribution from current operational state
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <WarehouseStockChartCard warehouses={warehouses} />
        <OrderStatusDonutCard orders={orders} />
        <VehicleStatusChartCard trucks={trucks} />
      </div>
    </section>
  );
}
