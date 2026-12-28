"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const SERIES_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

export interface ChartSeries {
  key: string;
  label: string;
  color?: string;
}

function buildConfig(series: ChartSeries[]): ChartConfig {
  const config: ChartConfig = {};
  series.forEach((item, index) => {
    config[item.key] = {
      label: item.label,
      color: item.color ?? SERIES_COLORS[index % SERIES_COLORS.length],
    };
  });
  return config;
}

/** Monthly / trend chart rendered through the shared shadcn chart wrapper. */
export function TrendChart({
  data,
  series,
  xKey = "label",
  variant = "area",
  heightClassName = "h-[260px]",
  valueFormatter,
  ariaLabel,
}: {
  data: object[];
  series: ChartSeries[];
  xKey?: string;
  variant?: "area" | "bar";
  heightClassName?: string;
  valueFormatter?: (value: number) => string;
  ariaLabel?: string;
}) {
  const config = buildConfig(series);
  const formatTick = (value: number) => {
    if (valueFormatter) return valueFormatter(value);
    return Math.abs(value) >= 1000 ? `${Math.round(value / 100) / 10}k` : String(value);
  };

  return (
    <ChartContainer
      config={config}
      className={`${heightClassName} w-full`}
      aria-label={ariaLabel}
    >
      {variant === "area" ? (
        <AreaChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="4 6" />
          <XAxis
            dataKey={xKey}
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            fontSize={11}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={46}
            fontSize={11}
            tickFormatter={formatTick}
          />
          <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
          {series.length > 1 ? (
            <ChartLegend content={<ChartLegendContent />} />
          ) : null}
          {series.map((item) => {
            const color = `var(--color-${item.key})`;
            return (
              <Area
                key={item.key}
                type="monotone"
                dataKey={item.key}
                stroke={color}
                fill={color}
                fillOpacity={0.16}
                strokeWidth={2.4}
                dot={false}
                activeDot={{ r: 4 }}
              />
            );
          })}
        </AreaChart>
      ) : (
        <BarChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="4 6" />
          <XAxis
            dataKey={xKey}
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            fontSize={11}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={46}
            fontSize={11}
            tickFormatter={formatTick}
          />
          <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
          {series.length > 1 ? (
            <ChartLegend content={<ChartLegendContent />} />
          ) : null}
          {series.map((item) => (
            <Bar
              key={item.key}
              dataKey={item.key}
              fill={`var(--color-${item.key})`}
              radius={[7, 7, 2, 2]}
              maxBarSize={42}
            />
          ))}
        </BarChart>
      )}
    </ChartContainer>
  );
}

/** Horizontal bar chart for status distributions and popular categories. */
export function DistributionChart({
  data,
  labelKey = "label",
  valueKey = "value",
  seriesLabel,
  color = "var(--chart-1)",
  heightClassName = "h-[240px]",
  ariaLabel,
}: {
  data: object[];
  labelKey?: string;
  valueKey?: string;
  seriesLabel: string;
  color?: string;
  heightClassName?: string;
  ariaLabel?: string;
}) {
  const config: ChartConfig = {
    [valueKey]: { label: seriesLabel, color },
  };

  return (
    <ChartContainer
      config={config}
      className={`${heightClassName} w-full`}
      aria-label={ariaLabel}
    >
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 18, left: 4, bottom: 4 }}
      >
        <CartesianGrid horizontal={false} strokeDasharray="4 6" />
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey={labelKey}
          tickLine={false}
          axisLine={false}
          width={112}
          fontSize={11}
          tickFormatter={(value: string) =>
            value.length > 16 ? `${value.slice(0, 15)}…` : value
          }
        />
        <ChartTooltip content={<ChartTooltipContent indicator="line" hideLabel />} />
        <Bar
          dataKey={valueKey}
          fill={`var(--color-${valueKey})`}
          radius={[2, 7, 7, 2]}
          maxBarSize={26}
        />
      </BarChart>
    </ChartContainer>
  );
}
