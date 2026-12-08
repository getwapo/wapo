import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@wapo/ui/chart'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { ActivityChart } from './activity-chart'
import type { CustomerMetricsData } from './customer-metrics'
import { Empty, Panel } from './ui'

export default function CustomerMetricsCharts({
  data,
}: {
  data: CustomerMetricsData
}) {
  const types = [
    { name: 'Dedicada', count: data.connection_types.dedicated },
    { name: 'Coexistence', count: data.connection_types.coexistence },
    { name: 'Sin clasificar', count: data.connection_types.unknown },
  ]

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Panel title="Mensajes por día">
        <ActivityChart
          outboundLabel="Salientes"
          series={data.series}
        />
      </Panel>
      <Panel title="Tipos de conexión">
        {data.connections ? (
          <div
            aria-label="Conexiones dedicadas y Coexistence"
            role="img"
          >
            <ChartContainer
              className="aspect-auto h-[260px] w-full"
              config={{
                count: { label: 'Conexiones', color: 'var(--chart-1)' },
              }}
            >
              <BarChart
                accessibilityLayer
                data={types}
                layout="vertical"
                margin={{ left: 0, right: 20, top: 20, bottom: 20 }}
              >
                <CartesianGrid horizontal={false} />
                <XAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  type="number"
                />
                <YAxis
                  axisLine={false}
                  dataKey="name"
                  tickLine={false}
                  type="category"
                  width={100}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar
                  dataKey="count"
                  fill="var(--color-count)"
                  isAnimationActive={false}
                  maxBarSize={24}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ChartContainer>
          </div>
        ) : (
          <Empty title="Sin conexiones" />
        )}
      </Panel>
    </div>
  )
}
