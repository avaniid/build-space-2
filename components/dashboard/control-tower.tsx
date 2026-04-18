'use client'

import { useDashboardStore } from '@/lib/store'
import { scenarios } from '@/lib/data'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Activity, 
  RefreshCw, 
  Map, 
  Route, 
  Store, 
  Shield, 
  Clock,
  ChevronDown,
  HelpCircle,
  Terminal,
  Search,
  Database
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { NetworkDashboard } from './network-dashboard'
import { ReroutingSimulator } from './rerouting-simulator'
import { MerchantPortal } from './merchant-portal'
import { CrisisPlaybook } from './crisis-playbook'
import { DataSimulator } from './data-simulator'
import { useState } from 'react'
import { Input } from '@/components/ui/input'

function Header() {
  const { activeScenario, setScenario, refreshData, hubs } = useDashboardStore()
  const criticalCount = hubs.filter(h => h.status === 'critical' || h.status === 'red').length
  
  return (
    <header className="border-b border-border/50 bg-card/30 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                <Activity className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold">Cascade Control Tower</h1>
                <p className="text-xs text-muted-foreground">Hub Operations Dashboard</p>
              </div>
            </div>
            
            {criticalCount > 0 && (
              <Badge variant="destructive" className="animate-pulse">
                {criticalCount} Hub{criticalCount > 1 ? 's' : ''} Critical
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Scenario:</span>
              <Select value={activeScenario} onValueChange={(v) => setScenario(v as typeof activeScenario)}>
                <SelectTrigger className="w-48 h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {scenarios.map(scenario => (
                    <SelectItem key={scenario.id} value={scenario.id}>
                      <div className="flex flex-col">
                        <span>{scenario.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <Button variant="outline" size="sm" onClick={refreshData} className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>Live</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

function HowItWorksExplainer() {
  const [isOpen, setIsOpen] = useState(false)
  
  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2 text-xs text-muted-foreground">
          <HelpCircle className="h-4 w-4" />
          How This Works
          <ChevronDown className={cn('h-3 w-3 transition-transform', isOpen && 'rotate-180')} />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <Card className="mt-4 bg-muted/30 border-dashed">
          <CardContent className="pt-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
              <div>
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs">1</div>
                  Departure Scan
                </h4>
                <p className="text-xs text-muted-foreground">
                  When a truck leaves origin, a barcode scan sends the manifest to the destination hub before arrival.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs">2</div>
                  Stress Calculation
                </h4>
                <p className="text-xs text-muted-foreground">
                  The hub dashboard calculates stress level based on current load and incoming volume to predict capacity.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-xs">3</div>
                  Decision Engine
                </h4>
                <p className="text-xs text-muted-foreground">
                  Based on stress level and merchant tier, the system decides: proceed, hold, reroute, or trigger crisis protocol.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2 flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs">4</div>
                  MDS Tier Priority
                </h4>
                <p className="text-xs text-muted-foreground">
                  Merchant tier affects slot access, unloading priority, and pricing. Platinum/Gold get guaranteed slots.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </CollapsibleContent>
    </Collapsible>
  )
}

function EventLogPanel() {
  const { eventLog } = useDashboardStore()
  const [filter, setFilter] = useState('')
  
  const filteredLogs = eventLog.filter(log => 
    log.toLowerCase().includes(filter.toLowerCase())
  )
  
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <Terminal className="h-4 w-4" />
            Event Log
          </CardTitle>
          <div className="relative w-48">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
            <Input 
              placeholder="Search logs..." 
              className="h-7 pl-7 text-xs"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[120px]">
          <div className="space-y-1 font-mono text-xs">
            {filteredLogs.slice().reverse().map((log, idx) => (
              <div key={idx} className="text-muted-foreground hover:text-foreground transition-colors">
                {log}
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

export function ControlTower() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-6">
        <div className="mb-4">
          <HowItWorksExplainer />
        </div>
        
        <Tabs defaultValue="network" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 h-auto p-1 bg-muted/50">
            <TabsTrigger value="network" className="gap-2 py-3">
              <Map className="h-4 w-4" />
              <span className="hidden sm:inline">Network Dashboard</span>
              <span className="sm:hidden">Network</span>
            </TabsTrigger>
            <TabsTrigger value="rerouting" className="gap-2 py-3">
              <Route className="h-4 w-4" />
              <span className="hidden sm:inline">Rerouting Simulator</span>
              <span className="sm:hidden">Rerouting</span>
            </TabsTrigger>
            <TabsTrigger value="merchant" className="gap-2 py-3">
              <Store className="h-4 w-4" />
              <span className="hidden sm:inline">Merchant Portal</span>
              <span className="sm:hidden">Merchant</span>
            </TabsTrigger>
            <TabsTrigger value="crisis" className="gap-2 py-3">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Crisis Playbook</span>
              <span className="sm:hidden">Crisis</span>
            </TabsTrigger>
            <TabsTrigger value="data" className="gap-2 py-3">
              <Database className="h-4 w-4" />
              <span className="hidden sm:inline">Data Simulator</span>
              <span className="sm:hidden">Data</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="network" className="mt-6">
            <NetworkDashboard />
          </TabsContent>
          
          <TabsContent value="rerouting" className="mt-6">
            <ReroutingSimulator />
          </TabsContent>
          
          <TabsContent value="merchant" className="mt-6">
            <MerchantPortal />
          </TabsContent>
          
          <TabsContent value="crisis" className="mt-6">
            <CrisisPlaybook />
          </TabsContent>
          
          <TabsContent value="data" className="mt-6">
            <DataSimulator />
          </TabsContent>
        </Tabs>
        
        <div className="mt-6">
          <EventLogPanel />
        </div>
      </main>
      
      <footer className="border-t border-border/50 py-4 mt-8">
        <div className="container mx-auto px-4 text-center text-xs text-muted-foreground">
          Cascade Control Tower • Logistics Operations Prototype • Case Competition Demo
        </div>
      </footer>
    </div>
  )
}
