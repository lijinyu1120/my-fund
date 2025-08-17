import React, { useMemo } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Line,
} from 'recharts'

const toNum = v => {
  if (v === null || v === undefined || v === '' || v === '--') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}
const parseDate = ts => {
  if (!ts) return null
  const d = new Date(ts)
  return isNaN(d.getTime()) ? null : d
}
const dateLabel = d => (d ? d.toISOString().slice(0, 10) : '')
const normalizeDateOnly = input => {
  if (!input) return null
  const d = typeof input === 'string' ? new Date(input) : input
  if (isNaN(d)) return null
  // strip time to 00:00 local so comparisons are day-accurate
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export default function PriceHistoryChart({ rows = [], height = 300, startDate }) {
  const start = useMemo(() => normalizeDateOnly(startDate), [startDate])

  const data = useMemo(() => {
    const mapped = rows.map((r, i) => {
      const d = parseDate(r?.timestamp)
      return {
        tsDate: d,
        label: d ? dateLabel(d) : (r?.timestamp ?? `#${i + 1}`),
        mid: toNum(r?.['价格_中间价']),
      }
    }).filter(d => d.mid !== null && d.tsDate)

    mapped.sort((a, b) => a.tsDate - b.tsDate)

    return start ? mapped.filter(d => d.tsDate >= start) : mapped
  }, [rows, start])

  if (!data.length) {
    return <div style={{height,display:'flex',alignItems:'center',justifyContent:'center',opacity:.8}}>暂无“中间价”可绘制数据</div>
  }

  const vals = data.map(d => d.mid)
  const min = Math.min(...vals), max = Math.max(...vals)
  const pad = Math.max(0.5, (max - min) * 0.05)

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
          <XAxis dataKey="label" tick={{ fill: '#e5f2ff' }} interval="preserveStartEnd" minTickGap={20} />
          <YAxis domain={[min - pad, max + pad]} tick={{ fill: '#e5f2ff' }} width={60} />
          <Tooltip
            contentStyle={{ backgroundColor: 'rgba(0,0,0,0.7)', border: 'none', borderRadius: 8 }}
            labelStyle={{ color: '#fff' }}
            formatter={(value) => (value == null ? ['--', '中间价'] : [value, '中间价'])}
            labelFormatter={(label) => `日期: ${label}`}
          />
          <Line
            type="monotone"
            dataKey="mid"
            name="中间价"
            dot={false}
            strokeWidth={2}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
