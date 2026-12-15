import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Art } from '../art/Art';

function ChartCard({ title, emptyText, isEmpty, children }) {
  return (
    <div
      className="kp-glass-panel rounded-2xl border p-5 space-y-3"
    >
      <h3 className="text-sm font-bold">{title}</h3>
      {isEmpty ? (
        <div
          className="h-56 flex flex-col items-center justify-center gap-3 text-xs text-center px-4"
          style={{ color: 'var(--kp-text-muted)' }}
        >
          <Art
            id="spot.empty-sessions"
            decorative
            style={{ height: 92, width: 'auto', maxWidth: '100%' }}
            className="object-contain select-none opacity-95"
          />
          <span>{emptyText}</span>
        </div>
      ) : (
        <div className="h-56 w-full">{children}</div>
      )}
    </div>
  );
}

const tooltipStyle = {
  backgroundColor: 'var(--kp-bg-elevated)',
  borderColor: 'var(--kp-border)',
  borderRadius: '12px',
  fontSize: '12px',
};

export function AnalyticsCharts({ trendSeries, dailySeries, weakKeysData }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* 1. WPM Trend */}
      <ChartCard
        title="WPM Trend"
        isEmpty={trendSeries.length === 0}
        emptyText="Complete typing sessions in this date range to view your WPM trend."
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trendSeries}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--kp-text-soft)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--kp-text-soft)' }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Line
              type="monotone"
              dataKey="wpm"
              name="WPM"
              stroke="var(--kp-accent)"
              strokeWidth={2.5}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 2. Accuracy Trend */}
      <ChartCard
        title="Accuracy Trend (%)"
        isEmpty={trendSeries.length === 0}
        emptyText="Complete typing sessions in this date range to view your accuracy trend."
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trendSeries}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--kp-text-soft)' }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--kp-text-soft)' }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Line
              type="monotone"
              dataKey="accuracy"
              name="Accuracy %"
              stroke="var(--kp-success)"
              strokeWidth={2.5}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 3. CPM Trend */}
      <ChartCard
        title="CPM (Characters Per Minute) Trend"
        isEmpty={trendSeries.length === 0}
        emptyText="Complete typing sessions to track characters per minute."
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={trendSeries}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--kp-text-soft)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--kp-text-soft)' }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Area
              type="monotone"
              dataKey="cpm"
              name="CPM"
              stroke="var(--kp-accent-blue)"
              fill="color-mix(in srgb, var(--kp-accent-blue) 22%, transparent)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 4. Practice Duration Bar Chart */}
      <ChartCard
        title="Daily Practice Duration (Minutes)"
        isEmpty={dailySeries.length === 0}
        emptyText="No practice duration recorded in this period."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={dailySeries}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--kp-text-soft)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--kp-text-soft)' }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="minutes" name="Minutes" fill="var(--kp-accent-pink)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* 5. Weak-Key Accuracy Chart */}
      <div className="lg:col-span-2">
        <ChartCard
          title="Lowest-Accuracy Keys (Min. 10 Attempts)"
          isEmpty={weakKeysData.length === 0}
          emptyText="Keys need at least 10 recorded attempts to appear in the weak-key chart."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weakKeysData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" />
              <XAxis dataKey="keyLabel" tick={{ fontSize: 11, fill: 'var(--kp-text-soft)' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--kp-text-soft)' }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="accuracy" name="Accuracy %" fill="var(--kp-accent)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
