import { create } from 'zustand'
import type { Hub, Truck, Merchant, BarcodeEvent, Alert, ScenarioType, SimulationResult } from './types'
import { generateHubs, generateTrucks, generateMerchants, generateBarcodeEvents, generateAlerts, scenarios } from './data'

interface DashboardStore {
  // Data
  hubs: Hub[]
  trucks: Truck[]
  merchants: Merchant[]
  barcodeEvents: BarcodeEvent[]
  alerts: Alert[]
  
  // UI State
  selectedHubId: string | null
  selectedMerchantId: string | null
  activeScenario: ScenarioType
  simulationResult: SimulationResult | null
  eventLog: string[]
  
  // Actions
  setSelectedHub: (hubId: string | null) => void
  setSelectedMerchant: (merchantId: string | null) => void
  setScenario: (scenario: ScenarioType) => void
  runSimulation: (hubId: string) => void
  addEventLog: (message: string) => void
  refreshData: () => void
  bookSlot: (merchantId: string, hubId: string, window: string) => void
}

function initializeData(scenario: ScenarioType = 'normal') {
  const merchants = generateMerchants()
  const hubs = generateHubs(scenario)
  const trucks = generateTrucks(hubs, merchants)
  const barcodeEvents = generateBarcodeEvents(trucks, hubs)
  const alerts = generateAlerts(hubs, trucks)
  
  return { hubs, trucks, merchants, barcodeEvents, alerts }
}

const initialData = initializeData()

export const useDashboardStore = create<DashboardStore>((set, get) => ({
  ...initialData,
  
  selectedHubId: null,
  selectedMerchantId: initialData.merchants[0]?.id || null,
  activeScenario: 'normal',
  simulationResult: null,
  eventLog: [
    `[${new Date().toLocaleTimeString()}] System initialized - Normal operations`,
    `[${new Date().toLocaleTimeString()}] Connected to 8 hubs, monitoring ${initialData.trucks.length} trucks`,
  ],

  setSelectedHub: (hubId) => set({ selectedHubId: hubId }),
  
  setSelectedMerchant: (merchantId) => set({ selectedMerchantId: merchantId }),
  
  setScenario: (scenario) => {
    const newData = initializeData(scenario)
    const scenarioInfo = scenarios.find(s => s.id === scenario)
    set({
      ...newData,
      activeScenario: scenario,
      selectedHubId: null,
      simulationResult: null,
      eventLog: [
        ...get().eventLog,
        `[${new Date().toLocaleTimeString()}] Scenario changed to: ${scenarioInfo?.name || scenario}`,
      ],
    })
  },
  
  runSimulation: (hubId) => {
    const { hubs, trucks, merchants } = get()
    const hub = hubs.find(h => h.id === hubId)
    if (!hub) return
    
    const inboundTrucks = trucks.filter(t => t.destinationHub === hub.code && t.status === 'in-transit')
    const decisions: SimulationResult['decisions'] = []
    const alternateHubs = hubs.filter(h => h.id !== hubId && h.status !== 'critical' && h.status !== 'red')
    
    let rerouted = 0
    let held = 0
    let allowed = 0
    let partneredOut = 0
    let loadReduction = 0
    
    inboundTrucks.forEach(truck => {
      const merchant = merchants.find(m => m.id === truck.merchantId)
      let action: 'allow' | 'hold' | 'reroute' | 'partner-out'
      let reason: string
      let newDestination: string | undefined
      
      if (hub.status === 'critical') {
        if (truck.merchantTier === 'platinum') {
          action = 'allow'
          reason = 'Platinum merchant - guaranteed slot priority maintained even in crisis'
          allowed++
        } else if (alternateHubs.length > 0) {
          const altHub = alternateHubs[Math.floor(Math.random() * alternateHubs.length)]
          action = 'reroute'
          newDestination = altHub.code
          reason = `Critical freeze active - rerouting to ${altHub.city} (${altHub.stressScore}% load)`
          rerouted++
          loadReduction += truck.parcelCount
        } else {
          action = 'partner-out'
          reason = 'No alternate hubs available - routing to overflow partner network'
          partneredOut++
          loadReduction += truck.parcelCount
        }
      } else if (hub.status === 'red') {
        if (truck.merchantTier === 'platinum' || truck.merchantTier === 'gold') {
          action = 'allow'
          reason = `${truck.merchantTier.charAt(0).toUpperCase() + truck.merchantTier.slice(1)} tier - priority access maintained`
          allowed++
        } else if (alternateHubs.length > 0 && Math.random() > 0.3) {
          const altHub = alternateHubs[Math.floor(Math.random() * alternateHubs.length)]
          action = 'reroute'
          newDestination = altHub.code
          reason = `High load (${hub.stressScore}%) - rerouting ${truck.merchantTier} tier to ${altHub.city}`
          rerouted++
          loadReduction += truck.parcelCount
        } else {
          action = 'hold'
          reason = `Holding for capacity - ${truck.merchantTier} tier, ETA +2 hours recommended`
          held++
        }
      } else if (hub.status === 'amber') {
        if (truck.merchantTier === 'restricted' || truck.merchantTier === 'watch') {
          action = 'hold'
          reason = `${truck.merchantTier.charAt(0).toUpperCase() + truck.merchantTier.slice(1)} tier - held for review during elevated load`
          held++
        } else {
          action = 'allow'
          reason = 'Approved - merchant tier has priority during amber status'
          allowed++
        }
      } else {
        action = 'allow'
        reason = 'Normal operations - all trucks cleared for intake'
        allowed++
      }
      
      decisions.push({
        truckId: truck.id,
        originalHub: hub.code,
        action,
        newDestination,
        reason,
        priority: truck.priority,
      })
    })
    
    const afterLoad = hub.currentLoad - loadReduction
    
    set({
      simulationResult: {
        hubId,
        beforeLoad: hub.currentLoad,
        afterLoad: Math.max(0, afterLoad),
        decisions,
        affectedTrucks: inboundTrucks.length,
        rerouted,
        held,
        allowed,
        partneredOut,
      },
      eventLog: [
        ...get().eventLog,
        `[${new Date().toLocaleTimeString()}] Simulation run for ${hub.city}: ${rerouted} rerouted, ${held} held, ${allowed} allowed`,
      ],
    })
  },
  
  addEventLog: (message) => {
    set({
      eventLog: [...get().eventLog, `[${new Date().toLocaleTimeString()}] ${message}`],
    })
  },
  
  refreshData: () => {
    const scenario = get().activeScenario
    const newData = initializeData(scenario)
    set({
      ...newData,
      eventLog: [...get().eventLog, `[${new Date().toLocaleTimeString()}] Data refreshed`],
    })
  },
  
  bookSlot: (merchantId, hubId, window) => {
    const { merchants, eventLog } = get()
    const merchant = merchants.find(m => m.id === merchantId)
    if (!merchant) return
    
    set({
      eventLog: [
        ...eventLog,
        `[${new Date().toLocaleTimeString()}] Slot booked: ${merchant.name} at ${hubId} for ${window}`,
      ],
    })
  },
}))
