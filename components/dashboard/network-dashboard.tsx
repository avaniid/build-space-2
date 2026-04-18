'use client'

import { useDashboardStore } from '@/lib/store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { 
  Truck, 
  AlertTriangle, 
  Clock, 
  Users, 
  Package,
  Activity,
  MapPin,
  Barcode,
  TrendingUp,
  TrendingDown
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Hub, HubStatus, BarcodeEvent } from '@/lib/types'

const statusConfig: Record<HubStatus, { color: string; bg: string; border: string; label: string }> = {
  green: { color: 'text-emerald-400', bg: 'bg-emerald-500/20', border: 'border-emerald-500/50', label: 'Normal' },
  amber: { color: 'text-amber-400', bg: 'bg-amber-500/20', border: 'border-amber-500/50', label: 'Elevated' },
  red: { color: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/50', label: 'High Alert' },
  critical: { color: 'text-red-500', bg: 'bg-red-600/30', border: 'border-red-500', label: 'CRITICAL' },
}

function HubCard({ hub, isSelected, onSelect }: { hub: Hub; isSelected: boolean; onSelect: () => void }) {
  const config = statusConfig[hub.status]
  const utilizationPercent = Math.round((hub.currentLoad / hub.maxCapacity) * 100)
  
  return (
    <Card 
      className={cn(
        'cursor-pointer transition-all hover:scale-[1.02]',
        config.border,
        config.bg,
        isSelected && 'ring-2 ring-primary'
      )}
      onClick={onSelect}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className={cn('h-4 w-4', config.color)} />
            <CardTitle className="text-base">{hub.city}</CardTitle>
          </div>
          <Badge variant="outline" className={cn(config.color, config.border)}>
            {hub.code}
          </Badge>
        </div>
        <CardDescription className="text-xs">
          Last updated: {hub.lastUpdated.toLocaleTimeString()}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Load</span>
          <span className={cn('font-mono font-semibold', config.color)}>
            {hub.currentLoad.toLocaleString()} / {hub.maxCapacity.toLocaleString()}
          </span>
        </div>
        <Progress 
          value={utilizationPercent} 
          className={cn('h-2', hub.status === 'critical' && 'animate-pulse')}
        />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Activity className="h-3 w-3" />
            <span>Stress: {hub.stressScore}%</span>
          </div>
          <Badge variant="secondary" className={cn(config.color, config.bg)}>
            {config.label}
          </Badge>
        </div>
        <div className="flex justify-between text-xs text-muted-foreground pt-1 border-t border-border/50">
          <span className="flex items-center gap-1">
            <TrendingDown className="h-3 w-3 text-emerald-400" />
            {hub.inboundTrucks} inbound
          </span>
          <span className="flex items-center gap-1">
            <TrendingUp className="h-3 w-3 text-blue-400" />
            {hub.outboundTrucks} outbound
          </span>
        </div>
      </CardContent>
    </Card>
  )
}

function KPICard({ title, value, icon: Icon, trend, color }: { 
  title: string
  value: string | number
  icon: React.ElementType
  trend?: string
  color: string 
}) {
  return (
    <Card className="bg-card/50 border-border/50">
      <CardContent className="pt-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider">{title}</p>
            <p className={cn('text-2xl font-bold font-mono mt-1', color)}>{value}</p>
            {trend && <p className="text-xs text-muted-foreground mt-1">{trend}</p>}
          </div>
          <div className={cn('p-3 rounded-lg', color.replace('text-', 'bg-').replace('-400', '-500/20'))}>
            <Icon className={cn('h-5 w-5', color)} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function HubDetailPanel({ hub }: { hub: Hub }) {
  const trucks = useDashboardStore(state => state.trucks)
  const inboundTrucks = trucks.filter(t => t.destinationHub === hub.code && t.status === 'in-transit')
  const config = statusConfig[hub.status]
  
  return (
    <Card className={cn('h-full', config.border, config.bg)}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MapPin className={cn('h-5 w-5', config.color)} />
              {hub.city} Hub
            </CardTitle>
            <CardDescription>Hub Code: {hub.code}</CardDescription>
          </div>
          <Badge variant="outline" className={cn('text-lg px-3 py-1', config.color, config.border)}>
            {hub.stressScore}%
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Current Load</p>
            <p className="text-xl font-mono font-semibold">{hub.currentLoad.toLocaleString()}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Max Capacity</p>
            <p className="text-xl font-mono font-semibold">{hub.maxCapacity.toLocaleString()}</p>
          </div>
        </div>
        
        <div>
          <p className="text-xs text-muted-foreground mb-2">Capacity Utilization</p>
          <Progress value={Math.round((hub.currentLoad / hub.maxCapacity) * 100)} className="h-3" />
          <p className="text-right text-xs text-muted-foreground mt-1">
            {Math.round((hub.currentLoad / hub.maxCapacity) * 100)}% utilized
          </p>
        </div>
        
        <div className="pt-2 border-t border-border/50">
          <p className="text-sm font-medium mb-2">Inbound Trucks ({inboundTrucks.length})</p>
          <ScrollArea className="h-[200px]">
            <div className="space-y-2">
              {inboundTrucks.slice(0, 10).map(truck => (
                <div key={truck.id} className="flex items-center justify-between p-2 rounded-lg bg-background/50">
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-mono">{truck.id}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {truck.merchantTier}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      ETA: {Math.round((truck.eta.getTime() - Date.now()) / 60000)}m
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      </CardContent>
    </Card>
  )
}

function BarcodeEventFeed({ events }: { events: BarcodeEvent[] }) {
  const eventTypeConfig = {
    departure: { color: 'text-blue-400', icon: TrendingUp },
    arrival: { color: 'text-emerald-400', icon: TrendingDown },
    reroute: { color: 'text-amber-400', icon: Activity },
    hold: { color: 'text-red-400', icon: Clock },
  }
  
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Barcode className="h-4 w-4" />
          Recent Barcode Scans
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[180px]">
          <div className="space-y-2">
            {events.slice(0, 10).map(event => {
              const config = eventTypeConfig[event.eventType]
              const Icon = config.icon
              return (
                <div key={event.id} className="flex items-center gap-3 p-2 rounded-lg bg-background/30">
                  <Icon className={cn('h-4 w-4', config.color)} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-mono truncate">
                      {event.truckId} → {event.hubId}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {event.parcelCount} parcels • {event.eventType}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {Math.round((Date.now() - event.timestamp.getTime()) / 60000)}m ago
                  </span>
                </div>
              )
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

function AlertsFeed() {
  const alerts = useDashboardStore(state => state.alerts)
  
  const alertConfig = {
    info: { color: 'text-blue-400', bg: 'bg-blue-500/10' },
    warning: { color: 'text-amber-400', bg: 'bg-amber-500/10' },
    critical: { color: 'text-red-400', bg: 'bg-red-500/10' },
  }
  
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-400" />
          Live Alerts
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[180px]">
          <div className="space-y-2">
            {alerts.map(alert => {
              const config = alertConfig[alert.type]
              return (
                <div key={alert.id} className={cn('p-2 rounded-lg', config.bg)}>
                  <p className={cn('text-xs font-medium', config.color)}>{alert.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {Math.round((Date.now() - alert.timestamp.getTime()) / 60000)}m ago
                  </p>
                </div>
              )
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

function ThresholdLegend() {
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Stress Threshold Legend</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {[
            { range: '0-55%', status: 'green' as HubStatus, label: 'Normal' },
            { range: '56-74%', status: 'amber' as HubStatus, label: 'Elevated' },
            { range: '75-89%', status: 'red' as HubStatus, label: 'High Alert' },
            { range: '90-100%', status: 'critical' as HubStatus, label: 'Critical' },
          ].map(item => {
            const config = statusConfig[item.status]
            return (
              <div key={item.status} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={cn('w-3 h-3 rounded-full', config.bg, config.border, 'border')} />
                  <span className="text-xs text-muted-foreground">{item.range}</span>
                </div>
                <Badge variant="outline" className={cn('text-xs', config.color, config.border)}>
                  {item.label}
                </Badge>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

export function NetworkDashboard() {
  const { hubs, trucks, barcodeEvents, selectedHubId, setSelectedHub, merchants } = useDashboardStore()
  const selectedHub = hubs.find(h => h.id === selectedHubId)
  
  const overloadedHubs = hubs.filter(h => h.status === 'red' || h.status === 'critical').length
  const trucksInTransit = trucks.filter(t => t.status === 'in-transit').length
  const shipmentsAtRisk = trucks.filter(t => t.status === 'delayed' || t.status === 'holding').length
  const avgEta = Math.round(trucks.reduce((acc, t) => acc + (t.eta.getTime() - Date.now()) / 60000, 0) / trucks.length)
  const guaranteedSlots = merchants.filter(m => m.tier === 'platinum' || m.tier === 'gold').length
  
  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KPICard
          title="Overloaded Hubs"
          value={overloadedHubs}
          icon={AlertTriangle}
          trend={`of ${hubs.length} total`}
          color={overloadedHubs > 0 ? 'text-red-400' : 'text-emerald-400'}
        />
        <KPICard
          title="Trucks In Transit"
          value={trucksInTransit}
          icon={Truck}
          trend="active shipments"
          color="text-blue-400"
        />
        <KPICard
          title="Shipments At Risk"
          value={shipmentsAtRisk}
          icon={Package}
          trend="delayed or held"
          color={shipmentsAtRisk > 5 ? 'text-amber-400' : 'text-emerald-400'}
        />
        <KPICard
          title="Average ETA"
          value={`${avgEta}m`}
          icon={Clock}
          trend="to destination"
          color="text-cyan-400"
        />
        <KPICard
          title="Guaranteed Slots"
          value={guaranteedSlots}
          icon={Users}
          trend="Platinum + Gold"
          color="text-yellow-400"
        />
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hub Grid */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Hub Network Status
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {hubs.map(hub => (
              <HubCard
                key={hub.id}
                hub={hub}
                isSelected={selectedHubId === hub.id}
                onSelect={() => setSelectedHub(hub.id)}
              />
            ))}
          </div>
        </div>
        
        {/* Selected Hub Detail */}
        <div>
          {selectedHub ? (
            <HubDetailPanel hub={selectedHub} />
          ) : (
            <Card className="h-full flex items-center justify-center bg-card/30 border-dashed">
              <CardContent className="text-center py-12">
                <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Select a hub to view details</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      
      {/* Bottom Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <BarcodeEventFeed events={barcodeEvents} />
        <AlertsFeed />
        <ThresholdLegend />
      </div>
    </div>
  )
}
