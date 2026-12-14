import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { TrendingUp } from 'lucide-react';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 shadow-pop">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="mt-1 flex items-center gap-2 text-[12.5px] text-ink-soft">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="capitalize">{p.dataKey}</span>
          <span className="ml-auto font-semibold text-ink">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

export default function TicketsOverTimeChart({ data = [], loading }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">Tickets over time</h3>
          <p className="mt-0.5 text-[12px] text-ink-muted">Created vs. resolved · last 14 days</p>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <TrendingUp className="h-4 w-4" strokeWidth={2.2} />
        </span>
      </div>

      <div className="mt-4 h-[260px]">
        {loading ? (
          <div className="skeleton h-full w-full rounded-xl" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="gradCreated" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366F1" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradResolved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#12B76A" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#12B76A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F4" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} dy={8} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={40} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#CBD5E1', strokeDasharray: '3 3' }} />
              <Area
                type="monotone" dataKey="created" stroke="#6366F1" strokeWidth={2.2}
                fill="url(#gradCreated)" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
              />
              <Area
                type="monotone" dataKey="resolved" stroke="#12B76A" strokeWidth={2.2}
                fill="url(#gradResolved)" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-2 flex items-center gap-5 text-[12px] text-ink-muted">
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-500" /> Created</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-success-500" /> Resolved</span>
      </div>
    </div>
  );
}
