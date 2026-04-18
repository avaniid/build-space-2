// Hub and Network Types
export type HubStatus = 'green' | 'amber' | 'red' | 'critical'

export interface Hub {
  id: string
  city: string
  code: string
  currentLoad: number
  maxCapacity: number
  stressScore: number
  status: HubStatus
  inboundTrucks: number
  outboundTrucks: number
  lastUpdated: Date
}

export interface Truck {
  id: string
  plateNumber: string
  originHub: string
  destinationHub: string
  eta: Date
  parcelCount: number
  weight: number
  merchantId: string
  merchantTier: MerchantTier
  status: 'in-transit' | 'arrived' | 'delayed' | 'rerouted' | 'holding'
  priority: 'high' | 'medium' | 'low'
}

export interface BarcodeEvent {
  id: string
  timestamp: Date
  truckId: string
  hubId: string
  eventType: 'departure' | 'arrival' | 'reroute' | 'hold'
  parcelCount: number
  merchantId: string
}

// Merchant Types
export type MerchantTier = 'platinum' | 'gold' | 'silver' | 'watch' | 'restricted'

export interface MerchantScoreBreakdown {
  forecastAccuracy: number // 30%
  dispatchDiscipline: number // 25%
  packagingCompliance: number // 20%
  volumePredictability: number // 15%
  returnsExceptions: number // 10%
  inactivityDecay: number // multiplier
}

export interface Merchant {
  id: string
  name: string
  companyName: string
  mdsScore: number
  tier: MerchantTier
  scoreBreakdown: MerchantScoreBreakdown
  lastActiveDate: Date
  bookedSlots: SlotBooking[]
  monthlyVolume: number
}

export interface SlotBooking {
  id: string
  merchantId: string
  hubId: string
  scheduledDate: Date
  window: string
  status: 'confirmed' | 'pending' | 'cancelled'
  parcelCount: number
}

// Rerouting Types
export interface ReroutingDecision {
  truckId: string
  originalHub: string
  action: 'allow' | 'hold' | 'reroute' | 'partner-out'
  newDestination?: string
  reason: string
  priority: 'high' | 'medium' | 'low'
}

export interface SimulationResult {
  hubId: string
  beforeLoad: number
  afterLoad: number
  decisions: ReroutingDecision[]
  affectedTrucks: number
  rerouted: number
  held: number
  allowed: number
  partneredOut: number
}

// Crisis Types
export interface CrisisAction {
  id: string
  trigger: string
  action: string
  owner: string
  slaMinutes: number
  isAutomatic: boolean
  isComplete: boolean
}

export interface CrisisProtocol {
  level: HubStatus
  name: string
  description: string
  automaticActions: string[]
  humanActions: CrisisAction[]
}

// Scenario Types
export type ScenarioType = 'normal' | 'peak-rush' | 'restricted-surge' | 'delhi-overload'

export interface Scenario {
  id: ScenarioType
  name: string
  description: string
}

// Alert Types
export interface Alert {
  id: string
  timestamp: Date
  hubId: string
  type: 'info' | 'warning' | 'critical'
  message: string
  truckId?: string
}
