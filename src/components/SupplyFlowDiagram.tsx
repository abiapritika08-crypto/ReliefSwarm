import { GitMerge } from 'lucide-react';
import type { ReliefOrder, SupplyType, Warehouse } from '../types.ts';

const SUPPLY_TYPES: Array<{ key: SupplyType; label: string; color: string }> = [
  { key: 'water', label: 'Water (L)', color: '#22d3ee' },
  { key: 'food', label: 'Food Kits', color: '#38bdf8' },
  { key: 'medicine', label: 'Medicine', color: '#818cf8' },
  { key: 'blankets', label: 'Blankets', color: '#94a3b8' },
];

export function SupplyFlowDiagram({
  warehouses,
  orders,
}: {
  warehouses: Warehouse[];
  orders: ReliefOrder[];
}) {
  const activeOrders = orders.filter((o) => o.status !== 'rejected');

  const maxDepotQty = Math.max(
    1,
    ...warehouses.flatMap((wh) =>
      SUPPLY_TYPES.map((s) => wh.stock[s.key] ?? 0),
    ),
  );

  const maxOrderQty = Math.max(
    1,
    ...activeOrders.flatMap((o) =>
      SUPPLY_TYPES.map((s) => o.items[s.key] ?? 0),
    ),
  );

  const supplyTotals = Object.fromEntries(
    SUPPLY_TYPES.map((s) => [
      s.key,
      warehouses.reduce((sum, w) => sum + w.stock[s.key], 0),
    ]),
  ) as Record<SupplyType, number>;

  // Coordinates in SVG 0..900 x 0..310
  const depotY = (idx: number) => 56 + idx * 96;
  const supplyY = (idx: number) => 44 + idx * 72;
  const orderY = (idx: number, total: number) => {
    if (total <= 1) return 155;
    const step = Math.min(82, 220 / Math.max(1, total - 1));
    return 52 + idx * step;
  };

  return (
    <section
      aria-label="Supply Flow Diagram"
      className="rounded-2xl border border-slate-800/90 situation-card p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GitMerge className="h-4 w-4 text-cyan-400" />
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Supply Flow Network
            </h3>
            <p className="text-xs text-slate-400">
              Depots → Supply Types → Shelter Orders (line weight scaled by real unit quantities)
            </p>
          </div>
        </div>
        <span className="text-xs tabular-nums text-slate-400">
          {warehouses.length} depots · {activeOrders.length} active/fulfilled orders
        </span>
      </div>

      {/* Desktop SVG Sankey-style Flow */}
      <div className="hidden md:block rounded-xl border border-slate-800/90 bg-[#050A15] p-3">
        <svg
          viewBox="0 0 900 305"
          className="w-full h-[290px]"
          role="img"
          aria-label="Flow diagram from depots to supply types to shelter orders"
        >
          {/* Column Headers */}
          <text x="20" y="18" fill="#94a3b8" fontSize="11" fontWeight="600">
            DEPOTS (STOCK)
          </text>
          <text x="412" y="18" fill="#94a3b8" fontSize="11" fontWeight="600">
            SUPPLY TYPES
          </text>
          <text x="692" y="18" fill="#94a3b8" fontSize="11" fontWeight="600">
            SHELTER ORDERS
          </text>

          {/* Curves: Depots -> Supply Types */}
          {warehouses.map((wh, wIdx) =>
            SUPPLY_TYPES.map((s, sIdx) => {
              const qty = wh.stock[s.key];
              if (qty <= 0) return null;
              const width = 1.4 + (qty / maxDepotQty) * 7.5;
              const y1 = depotY(wIdx);
              const y2 = supplyY(sIdx);
              return (
                <path
                  key={`${wh.id}-${s.key}`}
                  d={`M 215 ${y1} C 305 ${y1}, 305 ${y2}, 395 ${y2}`}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={width}
                  strokeOpacity={0.34}
                >
                  <title>
                    {wh.id} → {s.label}: {qty}
                  </title>
                </path>
              );
            }),
          )}

          {/* Curves: Supply Types -> Shelter Orders */}
          {activeOrders.map((order, oIdx) =>
            SUPPLY_TYPES.map((s, sIdx) => {
              const qty = order.items[s.key] ?? 0;
              if (qty <= 0) return null;
              const width = 2.2 + (qty / maxOrderQty) * 8;
              const y1 = supplyY(sIdx);
              const y2 = orderY(oIdx, activeOrders.length);
              const strokeColor =
                order.status === 'delivered'
                  ? '#10b981'
                  : order.status === 'en_route'
                    ? '#22d3ee'
                    : '#fb923c';
              return (
                <path
                  key={`${s.key}-${order.id}`}
                  d={`M 535 ${y1} C 608 ${y1}, 608 ${y2}, 680 ${y2}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={width}
                  strokeOpacity={0.78}
                >
                  <title>
                    {s.label} → {order.id} ({order.shelterId}): {qty}
                  </title>
                </path>
              );
            }),
          )}

          {/* Left Column Nodes: Depots */}
          {warehouses.map((wh, idx) => {
            const y = depotY(idx);
            const total =
              wh.stock.water +
              wh.stock.food +
              wh.stock.medicine +
              wh.stock.blankets;
            return (
              <g key={wh.id} transform={`translate(20, ${y - 26})`}>
                <rect
                  width="195"
                  height="52"
                  rx="10"
                  fill="#0B152A"
                  stroke="#1e3a5f"
                />
                <text
                  x="12"
                  y="21"
                  fill="#f1f5f9"
                  fontSize="12"
                  fontWeight="700"
                >
                  {wh.id} · {wh.area.split(',')[0]}
                </text>
                <text x="12" y="38" fill="#38bdf8" fontSize="11">
                  {total.toLocaleString()} total units
                </text>
              </g>
            );
          })}

          {/* Middle Column Nodes: Supply Types */}
          {SUPPLY_TYPES.map((s, idx) => {
            const y = supplyY(idx);
            return (
              <g key={s.key} transform={`translate(395, ${y - 22})`}>
                <rect
                  width="140"
                  height="44"
                  rx="10"
                  fill="#0B152A"
                  stroke={s.color}
                  strokeOpacity="0.65"
                />
                <text
                  x="12"
                  y="19"
                  fill="#f8fafc"
                  fontSize="12"
                  fontWeight="600"
                >
                  {s.label}
                </text>
                <text x="12" y="34" fill={s.color} fontSize="11">
                  {supplyTotals[s.key].toLocaleString()} depot units
                </text>
              </g>
            );
          })}

          {/* Right Column Nodes: Shelter Orders or Honest Empty State */}
          {activeOrders.length === 0 ? (
            <g transform="translate(680, 118)">
              <rect
                width="200"
                height="74"
                rx="12"
                fill="#0B152A"
                stroke="#334155"
                strokeDasharray="5 4"
              />
              <text
                x="100"
                y="33"
                textAnchor="middle"
                fill="#cbd5e1"
                fontSize="12"
                fontWeight="600"
              >
                No Active Shelter Orders
              </text>
              <text
                x="100"
                y="51"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="11"
              >
                Simulate Flood to route stock
              </text>
            </g>
          ) : (
            activeOrders.slice(0, 4).map((order, idx) => {
              const y = orderY(idx, Math.min(4, activeOrders.length));
              const badgeColor =
                order.status === 'delivered'
                  ? '#10b981'
                  : order.status === 'en_route'
                    ? '#22d3ee'
                    : '#fb923c';
              const totalUnits = Object.values(order.items).reduce<number>(
                (sum, v) => sum + (v ?? 0),
                0,
              );
              return (
                <g key={order.id} transform={`translate(680, ${y - 24})`}>
                  <rect
                    width="200"
                    height="48"
                    rx="10"
                    fill="#0B152A"
                    stroke={badgeColor}
                    strokeOpacity="0.8"
                  />
                  <text
                    x="12"
                    y="20"
                    fill="#f8fafc"
                    fontSize="12"
                    fontWeight="700"
                  >
                    {order.id} → {order.shelterId}
                  </text>
                  <text x="12" y="36" fill={badgeColor} fontSize="11">
                    {totalUnits} units · {order.status.replace('_', ' ')}
                  </text>
                </g>
              );
            })
          )}
        </svg>
      </div>

      {/* Mobile Compact Supply Flow Cards */}
      <div className="space-y-2.5 md:hidden text-xs">
        <div className="grid grid-cols-2 gap-2">
          {SUPPLY_TYPES.map((s) => (
            <div
              key={s.key}
              className="rounded-xl border border-slate-800 bg-[#050A15] p-3"
            >
              <div className="text-slate-300 font-medium">{s.label}</div>
              <div
                className="text-base font-bold tabular-nums mt-0.5"
                style={{ color: s.color }}
              >
                {supplyTotals[s.key].toLocaleString()}
              </div>
            </div>
          ))}
        </div>
        {activeOrders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-[#050A15] p-3 text-center text-slate-400">
            No active shelter orders yet.
          </div>
        ) : (
          activeOrders.map((o) => (
            <div
              key={o.id}
              className="rounded-xl border border-slate-800 bg-[#050A15] p-3 flex items-center justify-between gap-2"
            >
              <span className="font-semibold text-slate-100">
                {o.warehouseId} → {o.shelterId} ({o.id})
              </span>
              <span className="text-cyan-300 uppercase text-[11px] font-semibold">
                {o.status.replace('_', ' ')}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
