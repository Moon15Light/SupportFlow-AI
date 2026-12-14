import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const COLORS = ['#EC4899', '#6366F1', '#8B5CF6', '#F59E0B', '#64748B'];

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 shadow-pop">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{label}</p>
      <p className="mt-1 text-[12.5px] text-ink-soft">
        <span className="font-semibold text-ink">{payload[0].value}</span> tickets
      </p>
    </div>
  );
}

export default function CategoryChart({ data = [], loading }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">Tickets by category</h3>
          <p className="mt-0.5 text-[12px] text-ink-muted">Where your customers need help</p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11.5px] font-semibold text-ink-soft">
          {total} total
        </span>
      </div>

      <div className="mt-4 h-[240px]">
        {loading ? (
          <div className="skeleton h-full w-full rounded-xl" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 4, left: -22, bottom: 0 }} barSize={30}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F4" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} dy={8} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={40} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(99,102,241,0.05)' }} />
              <Bar dataKey="value" radius={[8, 8, 2, 2]}>
                {data.map((entry, i) => (
                  <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
