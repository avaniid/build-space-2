'use client'

import { useDashboardStore } from '@/lib/store'
import { crisisProtocols } from '@/lib/data'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { 
  AlertTriangle, 
  Shield, 
  Clock,
  CheckCircle2,
  User,
  Zap,
  Radio,
  Bell,
  ChevronRight,
  Timer,
  Play
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Hub, HubStatus, CrisisAction } from '@/lib/types'
import { useState, useEffect } from 'react'

const statusConfig: Record<HubStatus, { 
  color: string
  bg: string
  border: string
  label: string
  urgency: string
}> = {
  green: { color: 'text-emerald-400', bg: 'bg-emerald-500/20', border: 'border-emerald-500/50', label: 'Normal', urgency: 'No action required' },
  amber: { color: 'text-amber-400', bg: 'bg-amber-500/20', border: 'border-amber-500/50', label: 'Pre-Alert', urgency: 'Monitor closely' },
  red: { color: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/50', label: 'High Alert', urgency: 'Intervention required' },
  critical: { color: 'text-red-500', bg: 'bg-red-600/30', border: 'border-red-500', label: 'CRISIS', urgency: 'Immediate action required' },
}

function HubAlertBanner({ hub }: { hub: Hub }) {
  const config = statusConfig[hub.status]
  
  if (hub.status === 'green') return null
  
  return (
    <div className={cn(
      'flex items-center justify-between p-4 rounded-lg border-2',
      config.bg, config.border,
      hub.status === 'critical' && 'animate-pulse'
    )}>
      <div className="flex items-center gap-3">
        <AlertTriangle className={cn('h-6 w-6', config.color)} />
        <div>
          <p className={cn('font-semibold', config.color)}>
            {hub.city} Hub - {config.label} Status
          </p>
          <p className="text-sm text-muted-foreground">{config.urgency}</p>
        </div>
      </div>
      <Badge variant="outline" className={cn('text-lg px-4 py-2', config.color, config.border)}>
        {hub.stressScore}%
      </Badge>
    </div>
  )
}

function ProtocolSelector({ selectedHub, hubs, onSelect }: { 
  selectedHub: Hub | null
  hubs: Hub[]
  onSelect: (hubId: string) => void 
}) {
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Radio className="h-4 w-4" />
          Hub Status Monitor
        </CardTitle>
        <CardDescription className="text-xs">Select a hub to view crisis protocols</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {hubs.map(hub => {
            const config = statusConfig[hub.status]
            const isSelected = selectedHub?.id === hub.id
            return (
              <button
                key={hub.id}
                onClick={() => onSelect(hub.id)}
                className={cn(
                  'w-full flex items-center justify-between p-3 rounded-lg transition-all',
                  config.bg,
                  isSelected ? 'ring-2 ring-primary' : 'hover:ring-1 hover:ring-border',
                  hub.status === 'critical' && !isSelected && 'animate-pulse'
                )}
              >
                <div className="flex items-center gap-2">
                  <div className={cn('w-3 h-3 rounded-full', config.bg, config.border, 'border-2')} />
                  <span className="font-medium">{hub.city}</span>
                  <span className="text-xs text-muted-foreground">({hub.code})</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={cn('text-xs', config.color, config.border)}>
                    {config.label}
                  </Badge>
                  <span className={cn('font-mono font-semibold', config.color)}>{hub.stressScore}%</span>
                </div>
              </button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

function AutomaticActionsPanel({ status }: { status: HubStatus }) {
  const protocol = crisisProtocols[status]
  const config = statusConfig[status]
  
  return (
    <Card className={cn('h-full', config.border, config.bg)}>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Zap className={cn('h-4 w-4', config.color)} />
          Automatic System Actions
        </CardTitle>
        <CardDescription className="text-xs">
          These actions trigger automatically at {status.toUpperCase()} threshold
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {protocol.automaticActions.map((action, idx) => (
            <div 
              key={idx} 
              className={cn(
                'flex items-start gap-3 p-3 rounded-lg bg-background/50',
                status === 'critical' && 'animate-pulse'
              )}
            >
              <CheckCircle2 className="h-5 w-5 text-emerald-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium">{action}</p>
                <p className="text-xs text-muted-foreground mt-1">Auto-triggered</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function ActionItem({ action, onToggle }: { action: CrisisAction & { isComplete: boolean }; onToggle: () => void }) {
  const [elapsed, setElapsed] = useState(0)
  
  useEffect(() => {
    if (action.isComplete) return
    const interval = setInterval(() => {
      setElapsed(prev => prev + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [action.isComplete])
  
  const progress = Math.min((elapsed / (action.slaMinutes * 60)) * 100, 100)
  const isOverdue = elapsed > action.slaMinutes * 60
  
  return (
    <div className={cn(
      'p-4 rounded-lg border',
      action.isComplete 
        ? 'bg-emerald-500/10 border-emerald-500/30' 
        : isOverdue 
          ? 'bg-red-500/10 border-red-500/30 animate-pulse'
          : 'bg-background/50 border-border/50'
    )}>
      <div className="flex items-start gap-3">
        <Checkbox 
          checked={action.isComplete} 
          onCheckedChange={onToggle}
          className="mt-1"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className={cn(
              'font-medium',
              action.isComplete && 'line-through text-muted-foreground'
            )}>
              {action.action}
            </p>
            {!action.isComplete && (
              <Badge 
                variant="outline" 
                className={cn(
                  'flex-shrink-0',
                  isOverdue ? 'text-red-400 border-red-500' : 'text-muted-foreground'
                )}
              >
                <Timer className="h-3 w-3 mr-1" />
                {action.slaMinutes}m SLA
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Bell className="h-3 w-3" />
              Trigger: {action.trigger}
            </span>
            <span className="flex items-center gap-1">
              <User className="h-3 w-3" />
              {action.owner}
            </span>
          </div>
          
          {!action.isComplete && (
            <div className="mt-3">
              <Progress 
                value={progress} 
                className={cn('h-1', isOverdue && 'bg-red-500/20')}
              />
              <p className={cn(
                'text-xs mt-1 text-right',
                isOverdue ? 'text-red-400' : 'text-muted-foreground'
              )}>
                {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')} elapsed
                {isOverdue && ' - OVERDUE'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function HumanActionsChecklist({ status }: { status: HubStatus }) {
  const protocol = crisisProtocols[status]
  const config = statusConfig[status]
  const [actions, setActions] = useState(protocol.humanActions.map(a => ({ ...a, isComplete: false })))
  
  // Reset actions when status changes
  useEffect(() => {
    setActions(protocol.humanActions.map(a => ({ ...a, isComplete: false })))
  }, [status, protocol.humanActions])
  
  const toggleAction = (actionId: string) => {
    setActions(prev => prev.map(a => 
      a.id === actionId ? { ...a, isComplete: !a.isComplete } : a
    ))
  }
  
  const completedCount = actions.filter(a => a.isComplete).length
  
  if (protocol.humanActions.length === 0) {
    return (
      <Card className="bg-card/50 border-border/50">
        <CardContent className="py-12 text-center">
          <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto mb-4" />
          <p className="text-muted-foreground">No manual actions required at {status.toUpperCase()} status</p>
        </CardContent>
      </Card>
    )
  }
  
  return (
    <Card className={cn(config.border, config.bg)}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm flex items-center gap-2">
              <Shield className={cn('h-4 w-4', config.color)} />
              Human Actions Required
            </CardTitle>
            <CardDescription className="text-xs">
              Step-by-step checklist for {protocol.name}
            </CardDescription>
          </div>
          <Badge variant="outline" className={cn(config.color)}>
            {completedCount}/{actions.length} Complete
          </Badge>
        </div>
        <Progress value={(completedCount / actions.length) * 100} className="h-2 mt-2" />
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px]">
          <div className="space-y-3 pr-4">
            {actions.map(action => (
              <ActionItem 
                key={action.id} 
                action={action} 
                onToggle={() => toggleAction(action.id)} 
              />
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

function ProtocolOverview() {
  const statuses: HubStatus[] = ['green', 'amber', 'red', 'critical']
  
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Shield className="h-4 w-4" />
          Crisis Protocol Overview
        </CardTitle>
        <CardDescription className="text-xs">Threshold-based response levels</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {statuses.map(status => {
            const config = statusConfig[status]
            const protocol = crisisProtocols[status]
            const ranges = {
              green: '0-55%',
              amber: '56-74%',
              red: '75-89%',
              critical: '90-100%',
            }
            
            return (
              <div key={status} className={cn('p-3 rounded-lg', config.bg, config.border, 'border')}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={cn('w-3 h-3 rounded-full', config.bg, config.border, 'border-2')} />
                    <span className={cn('font-medium', config.color)}>{protocol.name}</span>
                  </div>
                  <Badge variant="outline" className={cn('text-xs', config.color)}>
                    {ranges[status]}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{protocol.description}</p>
                <div className="mt-2 flex items-center gap-4 text-xs">
                  <span className="flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    {protocol.automaticActions.length} auto
                  </span>
                  <span className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {protocol.humanActions.length} manual
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

export function CrisisPlaybook() {
  const { hubs, selectedHubId, setSelectedHub } = useDashboardStore()
  const [simulatedStatus, setSimulatedStatus] = useState<HubStatus | null>(null)
  const selectedHub = hubs.find(h => h.id === selectedHubId)
  const activeStatus = simulatedStatus || selectedHub?.status || 'green'
  const config = statusConfig[activeStatus]
  
  // Find the most critical hub for the banner
  const criticalHub = hubs.find(h => h.status === 'critical') || hubs.find(h => h.status === 'red')
  
  return (
    <div className="space-y-6">
      {/* Escalation Banner */}
      {criticalHub && <HubAlertBanner hub={criticalHub} />}
      
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Crisis Playbook</h3>
          <p className="text-sm text-muted-foreground">Real-time crisis response protocols for hub operators</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Simulate status:</span>
          {(['green', 'amber', 'red', 'critical'] as HubStatus[]).map(status => {
            const cfg = statusConfig[status]
            return (
              <Button
                key={status}
                size="sm"
                variant={simulatedStatus === status ? 'default' : 'outline'}
                className={cn(
                  'h-7 px-2 text-xs capitalize',
                  simulatedStatus !== status && cfg.color
                )}
                onClick={() => setSimulatedStatus(simulatedStatus === status ? null : status)}
              >
                {status}
              </Button>
            )
          })}
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ProtocolSelector 
          selectedHub={selectedHub || null} 
          hubs={hubs} 
          onSelect={setSelectedHub} 
        />
        
        <div className="lg:col-span-2 space-y-4">
          {/* Current Status */}
          <Card className={cn(config.border, config.bg)}>
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    'w-12 h-12 rounded-full flex items-center justify-center',
                    config.bg, config.border, 'border-2',
                    activeStatus === 'critical' && 'animate-pulse'
                  )}>
                    <AlertTriangle className={cn('h-6 w-6', config.color)} />
                  </div>
                  <div>
                    <p className={cn('text-lg font-semibold', config.color)}>
                      {crisisProtocols[activeStatus].name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {crisisProtocols[activeStatus].description}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Current Level</p>
                  <p className={cn('text-3xl font-bold font-mono', config.color)}>
                    {activeStatus.toUpperCase()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AutomaticActionsPanel status={activeStatus} />
            <HumanActionsChecklist status={activeStatus} />
          </div>
        </div>
      </div>
      
      <ProtocolOverview />
    </div>
  )
}
