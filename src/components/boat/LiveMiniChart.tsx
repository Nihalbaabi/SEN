import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { HistorySample } from '@/types/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function LiveMiniChart({
  data,
  dataKey,
  title,
  subtitle,
  unit,
  color,
}: {
  data: HistorySample[]
  dataKey: 'depth_m' | 'motion_index'
  title: string
  subtitle: string
  unit: string
  color: string
}) {
  const hasValues = data.some((d) => d[dataKey] !== null)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-extrabold">{title}</CardTitle>
        <p className="text-xs font-medium text-slate-600">{subtitle}</p>
      </CardHeader>
      <CardContent>
        {!hasValues ? (
          <div className="flex h-44 items-center justify-center rounded-xl bg-slate-100 text-sm font-semibold text-slate-600">
            No live readings available to plot
          </div>
        ) : (
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id={`grad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={color} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={color} stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value: unknown) => [
                    typeof value === 'number' ? `${value.toFixed(1)} ${unit}` : 'No reading',
                    title,
                  ]}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #CBD5E1',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={dataKey}
                  stroke={color}
                  strokeWidth={2.5}
                  fill={`url(#grad-${dataKey})`}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
