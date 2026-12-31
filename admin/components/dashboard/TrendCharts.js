import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import styles from "./TrendCharts.module.css";

const DATE_RANGES = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "12m", label: "12 months" },
];

const METRICS = [
  { key: "newUsers", label: "New users" },
  { key: "activeUsers", label: "Active users" },
  { key: "subscriptionGrowth", label: "Subscription growth" },
  { key: "deviceActivity", label: "Device activity" },
  { key: "sosIncidents", label: "SOS incidents" },
];

function normalizePoints(value) {
  if (!Array.isArray(value)) return [];
  return value.map((point, index) => ({
    name: point.name ?? point.label ?? point.date ?? point.period ?? String(index + 1),
    value: Number(point.value ?? point.count ?? point.total ?? 0),
  }));
}

export default function TrendCharts({ trends, dateRange, onDateRangeChange, isLoading, error, onRetry }) {
  const availableMetrics = useMemo(() => METRICS.filter((metric) => Array.isArray(trends?.[metric.key])), [trends]);
  const [metricKey, setMetricKey] = useState("newUsers");

  useEffect(() => {
    if (availableMetrics.length > 0 && !availableMetrics.some((metric) => metric.key === metricKey)) {
      setMetricKey(availableMetrics[0].key);
    }
  }, [availableMetrics, metricKey]);

  const data = normalizePoints(trends?.[metricKey]);

  return (
    <section className={styles.card} aria-labelledby="trend-title">
      <div className={styles.header}>
        <div>
          <h2 id="trend-title" className={styles.title}>Platform trends</h2>
          <p className={styles.description}>One metric at a time, using the dashboard trends endpoint.</p>
        </div>
        <div className={styles.controls}>
          <label className={styles.field}>
            <span>Metric</span>
            <select value={metricKey} onChange={(event) => setMetricKey(event.target.value)}>
              {(availableMetrics.length > 0 ? availableMetrics : METRICS).map((metric) => <option key={metric.key} value={metric.key}>{metric.label}</option>)}
            </select>
          </label>
          <label className={styles.field}>
            <span>Period</span>
            <select value={dateRange} onChange={(event) => onDateRangeChange(event.target.value)}>
              {DATE_RANGES.map((range) => <option key={range.value} value={range.value}>{range.label}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className={styles.chart} aria-busy={isLoading}>
        {isLoading ? <div className={styles.loading} role="status">Loading trend data…</div> : null}
        {!isLoading && error ? (
          <div className={styles.state}><p>Trend data could not be loaded.</p><button type="button" onClick={onRetry}>Retry</button></div>
        ) : null}
        {!isLoading && !error && data.length === 0 ? <div className={styles.state}>No trend data was returned for this metric.</div> : null}
        {!isLoading && !error && data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="adminTrendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6d28d9" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#6d28d9" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} stroke="#71717a" />
              <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="#71717a" allowDecimals={false} />
              <Tooltip />
              <Area type="monotone" dataKey="value" stroke="#6d28d9" strokeWidth={2} fill="url(#adminTrendFill)" />
            </AreaChart>
          </ResponsiveContainer>
        ) : null}
      </div>
    </section>
  );
}
