import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = { High: '#F04438', Medium: '#F79009', Low: '#94A3B8' };

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 shadow-pop">
      <p className="text-[12.5px] text-ink-soft">
        <span className="font-semibold text-ink">{p.value}</span> {p.name} priority
      </p>
    </div>
  );
}

export default function PriorityChart({ data = [], loading }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="card p-5">
      <div>
        <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">Tickets by priority</h3>
        <p className="mt-0.5 text-[12px] text-ink-muted">AI detection + agent overrides</p>
      </div>

      <div className="mt-2 flex items-center gap-4">
        <div className="relative h-[170px] w-[170px] shrink-0">
          {loading ? (
            <div className="skeleton h-full w-full rounded-full" />
          ) : (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={54}
                    outerRadius={78}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {data.map((entry) => (
                      <Cell key={entry.name} fill={COLORS[entry.name] || '#CBD5E1'} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[24px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums">{total}</span>
                <span className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Tickets</span>
              </div>
            </>
          )}
        </div>

        <ul className="flex-1 space-y-2.5">
          {data.map((entry) => (
            <li key={entry.name} className="flex items-center gap-2.5 text-[12.5px]">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORS[entry.name] }} />
              <span className="text-ink-soft">{entry.name}</span>
              <span className="ml-auto font-semibold tabular-nums text-ink">{entry.value}</span>
              <span className="w-10 text-right text-[11px] tabular-nums text-ink-faint">
                {total ? Math.round((entry.value / total) * 100) : 0}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
