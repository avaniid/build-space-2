'use client'

import { useDashboardStore } from '@/lib/store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { 
  Play, 
  Truck, 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  RefreshCw,
  AlertTriangle,
  Zap,
  Target,
  HelpCircle,
  ChevronDown
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState } from 'react'
import type { Hub, HubStatus, SimulationResult } from '@/lib/types'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'

const statusConfig: Record<HubStatus, { color: string; bg: string; border: string }> = {
  green: { color: 'text-emerald-400', bg: 'bg-emerald-500/20', border: 'border-emerald-500/50' },
  amber: { color: 'text-amber-400', bg: 'bg-amber-500/20', border: 'border-amber-500/50' },
  red: { color: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/50' },
  critical: { color: 'text-red-500', bg: 'bg-red-600/30', border: 'border-red-500' },
}

const actionConfig = {
  allow: { color: 'text-emerald-400', bg: 'bg-emerald-500/20', icon: CheckCircle2 },
  hold: { color: 'text-amber-400', bg: 'bg-amber-500/20', icon: Clock },
  reroute: { color: 'text-blue-400', bg: 'bg-blue-500/20', icon: RefreshCw },
  'partner-out': { color: 'text-purple-400', bg: 'bg-purple-500/20', icon: Zap },
}

function HubSelector({ hubs, selectedHub, onSelect }: { 
  hubs: Hub[]
  selectedHub: Hub | null
  onSelect: (hubId: string) => void 
}) {
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Select Destination Hub</CardTitle>
        <CardDescription className="text-xs">Choose a hub to simulate surge response</CardDescription>
      </CardHeader>
      <CardContent>
        <Select value={selectedHub?.id || ''} onValueChange={onSelect}>
          <SelectTrigger>
            <SelectValue placeholder="Select a hub..." />
          </SelectTrigger>
          <SelectContent>
            {hubs.map(hub => {
              const config = statusConfig[hub.status]
              return (
                <SelectItem key={hub.id} value={hub.id}>
                  <div className="flex items-center gap-2">
                    <div className={cn('w-2 h-2 rounded-full', config.bg, config.border, 'border')} />
                    <span>{hub.city}</span>
                    <span className="text-muted-foreground">({hub.code})</span>
                    <Badge variant="outline" className={cn('ml-2 text-xs', config.color)}>
                      {hub.stressScore}%
                    </Badge>
                  </div>
                </SelectItem>
              )
            })}
          </SelectContent>
        </Select>
        
        {selectedHub && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Status</span>
              <Badge variant="outline" className={cn(statusConfig[selectedHub.status].color)}>
                {selectedHub.status.toUpperCase()}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Current Load</span>
              <span className="font-mono">{selectedHub.currentLoad.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Max Capacity</span>
              <span className="font-mono">{selectedHub.maxCapacity.toLocaleString()}</span>
            </div>
            <Progress 
              value={Math.round((selectedHub.currentLoad / selectedHub.maxCapacity) * 100)} 
              className="h-2"
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function InboundTrucksList({ hubCode }: { hubCode: string }) {
  const trucks = useDashboardStore(state => state.trucks)
  const inboundTrucks = trucks.filter(t => t.destinationHub === hubCode && t.status === 'in-transit')
  
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Truck className="h-4 w-4" />
          Inbound Trucks ({inboundTrucks.length})
        </CardTitle>
        <CardDescription className="text-xs">Trucks currently en route to this hub</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[240px]">
          <div className="space-y-2">
            {inboundTrucks.map(truck => (
              <div key={truck.id} className="p-3 rounded-lg bg-background/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm">{truck.id}</span>
                  <Badge 
                    variant="outline" 
                    className={cn(
                      truck.merchantTier === 'platinum' && 'text-slate-300 border-slate-400',
                      truck.merchantTier === 'gold' && 'text-yellow-400 border-yellow-500',
                      truck.merchantTier === 'silver' && 'text-gray-400 border-gray-500',
                      truck.merchantTier === 'watch' && 'text-orange-400 border-orange-500',
                      truck.merchantTier === 'restricted' && 'text-red-400 border-red-500',
                    )}
                  >
                    {truck.merchantTier}
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                  <div>
                    <p className="uppercase tracking-wider">ETA</p>
                    <p className="text-foreground">{Math.round((truck.eta.getTime() - Date.now()) / 60000)}m</p>
                  </div>
                  <div>
                    <p className="uppercase tracking-wider">Parcels</p>
                    <p className="text-foreground">{truck.parcelCount}</p>
                  </div>
                  <div>
                    <p className="uppercase tracking-wider">Weight</p>
                    <p className="text-foreground">{truck.weight}kg</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

function AlternateHubsList({ hubs, currentHubId }: { hubs: Hub[]; currentHubId: string }) {
  const alternateHubs = hubs.filter(h => h.id !== currentHubId && h.status !== 'critical')
  
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Target className="h-4 w-4" />
          Alternate Hubs Available
        </CardTitle>
        <CardDescription className="text-xs">Potential rerouting destinations</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {alternateHubs.map(hub => {
            const config = statusConfig[hub.status]
            return (
              <div key={hub.id} className="flex items-center justify-between p-2 rounded-lg bg-background/50">
                <div className="flex items-center gap-2">
                  <div className={cn('w-2 h-2 rounded-full', config.bg, config.border, 'border')} />
                  <span className="text-sm">{hub.city}</span>
                </div>
                <span className={cn('text-sm font-mono', config.color)}>{hub.stressScore}%</span>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

function SimulationResults({ result, hub }: { result: SimulationResult; hub: Hub }) {
  const loadReduction = result.beforeLoad - result.afterLoad
  const reductionPercent = Math.round((loadReduction / result.beforeLoad) * 100)
  
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
          Simulation Results
        </CardTitle>
        <CardDescription>Decision analysis for {hub.city} hub surge response</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Load Comparison */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Before</p>
            <p className="text-2xl font-mono font-bold text-red-400">
              {result.beforeLoad.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">parcels</p>
          </div>
          <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">After</p>
            <p className="text-2xl font-mono font-bold text-emerald-400">
              {result.afterLoad.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">parcels ({reductionPercent}% reduction)</p>
          </div>
        </div>
        
        {/* Action Summary */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Allowed', value: result.allowed, config: actionConfig.allow },
            { label: 'Held', value: result.held, config: actionConfig.hold },
            { label: 'Rerouted', value: result.rerouted, config: actionConfig.reroute },
            { label: 'Partner Out', value: result.partneredOut, config: actionConfig['partner-out'] },
          ].map(item => (
            <div key={item.label} className={cn('p-3 rounded-lg text-center', item.config.bg)}>
              <item.config.icon className={cn('h-5 w-5 mx-auto mb-1', item.config.color)} />
              <p className={cn('text-xl font-bold font-mono', item.config.color)}>{item.value}</p>
              <p className="text-xs text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </div>
        
        {/* Decision Table */}
        <div>
          <p className="text-sm font-medium mb-3">Decision Details</p>
          <ScrollArea className="h-[300px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Truck</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>New Dest</TableHead>
                  <TableHead className="w-[300px]">Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.decisions.map(decision => {
                  const config = actionConfig[decision.action]
                  return (
                    <TableRow key={decision.truckId}>
                      <TableCell className="font-mono">{decision.truckId}</TableCell>
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className={cn(
                            decision.priority === 'high' && 'text-emerald-400 border-emerald-500',
                            decision.priority === 'medium' && 'text-amber-400 border-amber-500',
                            decision.priority === 'low' && 'text-gray-400 border-gray-500',
                          )}
                        >
                          {decision.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={cn(config.bg, config.color, 'border-0')}>
                          {decision.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono">
                        {decision.newDestination || '—'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {decision.reason}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </ScrollArea>
        </div>
      </CardContent>
    </Card>
  )
}

function DecisionLogicExplainer() {
  const [isOpen, setIsOpen] = useState(false)
  
  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="bg-card/50 border-border/50">
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
            <CardTitle className="text-sm flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4" />
                How Decision Logic Works
              </div>
              <ChevronDown className={cn('h-4 w-4 transition-transform', isOpen && 'rotate-180')} />
            </CardTitle>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="pt-0 space-y-4">
            <div className="space-y-3">
              {[
                { status: 'green', rules: ['All trucks allowed', 'Normal priority queuing'] },
                { status: 'amber', rules: ['Allow with review', 'Hold non-priority (Watch/Restricted) trucks', 'Review incoming manifest'] },
                { status: 'red', rules: ['Pause most inbound except Platinum/Gold', 'Recommend Hold/Reroute/Partner-Out', 'Activate overflow network'] },
                { status: 'critical', rules: ['Full intake freeze', 'Divert all non-priority trucks', 'Only Platinum allowed intake'] },
              ].map(item => {
                const config = statusConfig[item.status as HubStatus]
                return (
                  <div key={item.status} className={cn('p-3 rounded-lg', config.bg)}>
                    <div className="flex items-center gap-2 mb-2">
                      <div className={cn('w-3 h-3 rounded-full', config.bg, config.border, 'border-2')} />
                      <span className={cn('font-medium capitalize', config.color)}>{item.status}</span>
                    </div>
                    <ul className="space-y-1">
                      {item.rules.map((rule, idx) => (
                        <li key={idx} className="text-xs text-muted-foreground flex items-start gap-2">
                          <ArrowRight className="h-3 w-3 mt-0.5 flex-shrink-0" />
                          {rule}
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}

export function ReroutingSimulator() {
  const { hubs, simulationResult, runSimulation, selectedHubId, setSelectedHub } = useDashboardStore()
  const [simHubId, setSimHubId] = useState<string>(selectedHubId || '')
  const selectedHub = hubs.find(h => h.id === simHubId)
  
  const handleHubSelect = (hubId: string) => {
    setSimHubId(hubId)
    setSelectedHub(hubId)
  }
  
  const handleRunSimulation = () => {
    if (simHubId) {
      runSimulation(simHubId)
    }
  }
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Rerouting Simulator</h3>
          <p className="text-sm text-muted-foreground">Simulate surge-event decision logic for hub overload scenarios</p>
        </div>
        <Button 
          onClick={handleRunSimulation} 
          disabled={!simHubId}
          className="gap-2"
        >
          <Play className="h-4 w-4" />
          Run Simulation
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <HubSelector hubs={hubs} selectedHub={selectedHub || null} onSelect={handleHubSelect} />
        {selectedHub && <InboundTrucksList hubCode={selectedHub.code} />}
        {selectedHub && <AlternateHubsList hubs={hubs} currentHubId={selectedHub.id} />}
      </div>
      
      <DecisionLogicExplainer />
      
      {simulationResult && selectedHub && (
        <SimulationResults result={simulationResult} hub={selectedHub} />
      )}
      
      {!simulationResult && !selectedHub && (
        <Card className="border-dashed bg-card/30">
          <CardContent className="py-12 text-center">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">Select a hub and run simulation to see rerouting decisions</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
