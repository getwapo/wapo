import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@wapo/ui/chart'
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'

export interface ActivityPoint {
  day: string
  failed?: number
  inbound: number
  outbound: number
}

const config = {
  outbound: { label: 'Enviados', color: 'var(--chart-1)' },
  inbound: { label: 'Recibidos', color: 'var(--chart-2)' },
  failed: { label: 'Fallidos', color: 'var(--destructive)' },
} satisfies ChartConfig

export function ActivityChart({
  series,
  outboundLabel = 'Enviados',
}: {
  series: ActivityPoint[]
  outboundLabel?: string
}) {
  return (
    <div
      aria-label={`Mensajes ${outboundLabel.toLowerCase()} y recibidos por día en el período seleccionado`}
      role="img"
    >
      <ChartContainer
        className="aspect-auto h-[260px] w-full"
        config={{
          ...config,
          outbound: { ...config.outbound, label: outboundLabel },
        }}
      >
        <LineChart
          accessibilityLayer
          data={series}
          margin={{ top: 12, right: 12, left: -20, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            axisLine={false}
            dataKey="day"
            minTickGap={35}
            tickFormatter={(value: string) => value.slice(5).replace('-', '/')}
            tickLine={false}
            tickMargin={12}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tickMargin={8}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={(label) => `${label} / UTC`}
              />
            }
          />
          <Line
            dataKey="outbound"
            dot={false}
            isAnimationActive={false}
            stroke="var(--color-outbound)"
            strokeWidth={2}
            type="linear"
          />
          <Line
            dataKey="inbound"
            dot={false}
            isAnimationActive={false}
            stroke="var(--color-inbound)"
            strokeDasharray="4 4"
            strokeWidth={2}
            type="linear"
          />
          {series.some((point) => (point.failed || 0) > 0) && (
            <Line
              dataKey="failed"
              dot={false}
              isAnimationActive={false}
              stroke="var(--color-failed)"
              strokeWidth={2}
              type="linear"
            />
          )}
          <ChartLegend content={<ChartLegendContent />} />
        </LineChart>
      </ChartContainer>
    </div>
  )
}
