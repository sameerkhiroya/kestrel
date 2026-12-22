import { createFileRoute, useHydrated } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";

import { PageHeader } from "@/components/common";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { dashboardStats } from "@/lib/dashboard";
import { todayISO } from "@/lib/dates";
import { money, plural } from "@/lib/format";
import { useAppState } from "@/lib/store";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Company dashboard · Kestrel Stays" },
      {
        name: "description",
        content:
          "Hotel spend by month and department, policy compliance, nightly rates against benchmark and top cities.",
      },
      { property: "og:title", content: "Company dashboard · Kestrel Stays" },
      {
        property: "og:description",
        content: "Hotel spend, policy compliance and nightly rates for Northwind Labs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

const spendConfig = { spend: { label: "Spend", color: "var(--chart-1)" } } satisfies ChartConfig;
const rateConfig = {
  rate: { label: "Our rate", color: "var(--chart-1)" },
  benchmark: { label: "Benchmark", color: "var(--chart-5)" },
} satisfies ChartConfig;
const complianceConfig = {
  in: { label: "In policy", color: "var(--chart-1)" },
  out: { label: "Out of policy", color: "var(--chart-2)" },
} satisfies ChartConfig;
const DEPARTMENT_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];

const compactMoney = (value: number) =>
  value >= 1000
    ? `£${(value / 1000).toFixed(value >= 10_000 ? 0 : 1).replace(/\.0$/, "")}k`
    : `£${value}`;

function Panel({
  title,
  description,
  children,
  className,
  testId,
}: {
  title: string;
  description: string;
  children: ReactNode;
  className?: string;
  testId: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-border bg-card p-6 shadow-soft ${className ?? ""}`}
      data-testid={testId}
      aria-label={title}
    >
      <h2 className="font-sans text-base font-semibold tracking-normal">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Kpi({
  label,
  value,
  note,
  testId,
}: {
  label: string;
  value: string;
  note: string;
  testId: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-soft" data-testid={testId}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function DashboardPage() {
  const hydrated = useHydrated();
  const { bookings } = useAppState();
  const stats = dashboardStats(bookings, todayISO());
  const saving = stats.avgBenchmark
    ? Math.round((1 - stats.avgNightly / stats.avgBenchmark) * 100)
    : 0;
  const complianceData = [
    { name: "in", value: stats.inPolicyCount, fill: "var(--color-in)" },
    { name: "out", value: stats.outOfPolicyCount, fill: "var(--color-out)" },
  ];

  return (
    <div className="container-page py-10 md:py-14">
      <PageHeader
        eyebrow="Northwind Labs"
        title="Company dashboard"
        description="Confirmed hotel stays over the last 12 months, across all departments."
      />

      {!hydrated ? (
        <div className="mt-8 space-y-6" data-testid="dashboard-skeleton">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
            <Skeleton className="h-80 rounded-2xl" />
            <Skeleton className="h-80 rounded-2xl" />
          </div>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi
              testId="kpi-spend"
              label="Total spend"
              value={money(stats.totalSpend)}
              note={plural(stats.stays, "confirmed stay")}
            />
            <Kpi
              testId="kpi-compliance"
              label="Policy compliance"
              value={`${stats.complianceRate}%`}
              note={`${plural(stats.outOfPolicyCount, "stay")} out of policy`}
            />
            <Kpi
              testId="kpi-rate"
              label="Average nightly rate"
              value={money(stats.avgNightly)}
              note={`Benchmark ${money(stats.avgBenchmark)}`}
            />
            <Kpi
              testId="kpi-saving"
              label="Saved vs. benchmark"
              value={`${saving}%`}
              note="Negotiated rate against public rate"
            />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Panel
              className="lg:col-span-2"
              testId="chart-spend-month"
              title="Spend by month"
              description="Total including taxes, by check-in month."
            >
              <ChartContainer config={spendConfig} className="aspect-auto h-72 w-full">
                <BarChart data={stats.spendByMonth} accessibilityLayer>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={44}
                    tickFormatter={compactMoney}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    isAnimationActive={false}
                    dataKey="spend"
                    fill="var(--color-spend)"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>
            </Panel>

            <Panel
              testId="chart-spend-department"
              title="Spend by department"
              description="Based on each traveler's department."
            >
              <ChartContainer config={spendConfig} className="aspect-auto h-64 w-full">
                <BarChart data={stats.spendByDepartment} layout="vertical" accessibilityLayer>
                  <CartesianGrid horizontal={false} />
                  <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={compactMoney}
                  />
                  <YAxis
                    type="category"
                    dataKey="department"
                    tickLine={false}
                    axisLine={false}
                    width={92}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar isAnimationActive={false} dataKey="spend" radius={[0, 6, 6, 0]}>
                    {stats.spendByDepartment.map((entry, index) => (
                      <Cell
                        key={entry.department}
                        fill={
                          DEPARTMENT_COLORS[index % DEPARTMENT_COLORS.length] ?? "var(--chart-1)"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ChartContainer>
            </Panel>

            <Panel
              testId="chart-compliance"
              title="Policy compliance rate"
              description="Share of confirmed stays booked within policy."
            >
              <div className="relative">
                <ChartContainer
                  config={complianceConfig}
                  className="mx-auto aspect-auto h-64 w-full"
                >
                  <PieChart accessibilityLayer>
                    <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
                    <Pie
                      data={complianceData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={70}
                      outerRadius={100}
                      strokeWidth={3}
                      isAnimationActive={false}
                    />
                    <ChartLegend content={<ChartLegendContent nameKey="name" />} />
                  </PieChart>
                </ChartContainer>
                <p
                  className="pointer-events-none absolute inset-x-0 top-[5.4rem] text-center font-display text-4xl font-semibold"
                  data-testid="compliance-rate"
                >
                  {stats.complianceRate}%
                </p>
              </div>
            </Panel>

            <Panel
              testId="chart-rate-benchmark"
              title="Average nightly rate vs. benchmark"
              description="Our negotiated rate against the public rate, by city."
            >
              <ChartContainer config={rateConfig} className="aspect-auto h-64 w-full">
                <BarChart data={stats.rateByCity} accessibilityLayer>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="city" tickLine={false} axisLine={false} tickMargin={8} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={44}
                    tickFormatter={(v: number) => `£${v}`}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar
                    isAnimationActive={false}
                    dataKey="rate"
                    fill="var(--color-rate)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    isAnimationActive={false}
                    dataKey="benchmark"
                    fill="var(--color-benchmark)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>
            </Panel>

            <Panel
              testId="chart-top-cities"
              title="Top cities"
              description="Ranked by total spend."
            >
              <ol className="space-y-4">
                {stats.topCities.map((city, index) => {
                  const max = stats.topCities[0]?.spend ?? 1;
                  return (
                    <li key={city.city} data-testid={`top-city-${index + 1}`}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium">
                          {index + 1}. {city.city}
                        </span>
                        <span className="text-muted-foreground">
                          {money(city.spend)} · {plural(city.stays, "stay")}
                        </span>
                      </div>
                      <div
                        className="mt-1.5 h-2 rounded-full bg-muted"
                        role="img"
                        aria-label={`${Math.round((city.spend / max) * 100)}% of the top city's spend`}
                      >
                        <div
                          className="h-2 rounded-full bg-primary"
                          style={{ width: `${Math.max(4, (city.spend / max) * 100)}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
