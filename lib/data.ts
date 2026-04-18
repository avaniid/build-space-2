import type {
  Hub,
  HubStatus,
  Truck,
  Merchant,
  MerchantTier,
  BarcodeEvent,
  Alert,
  Scenario,
  CrisisProtocol,
  CrisisAction,
  SlotBooking,
} from './types'

// Helper functions
function getStatusFromStress(stress: number): HubStatus {
  if (stress >= 90) return 'critical'
  if (stress >= 75) return 'red'
  if (stress >= 56) return 'amber'
  return 'green'
}

function getTierFromScore(score: number): MerchantTier {
  if (score >= 90) return 'platinum'
  if (score >= 75) return 'gold'
  if (score >= 55) return 'silver'
  if (score >= 30) return 'watch'
  return 'restricted'
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomFromArray<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

// Generate 8 hubs with realistic data
export function generateHubs(scenario: Scenario['id'] = 'normal'): Hub[] {
  const hubConfigs = [
    { city: 'Mumbai', code: 'BOM', maxCapacity: 15000 },
    { city: 'Delhi', code: 'DEL', maxCapacity: 18000 },
    { city: 'Bangalore', code: 'BLR', maxCapacity: 12000 },
    { city: 'Chennai', code: 'MAA', maxCapacity: 10000 },
    { city: 'Hyderabad', code: 'HYD', maxCapacity: 11000 },
    { city: 'Kolkata', code: 'CCU', maxCapacity: 9000 },
    { city: 'Pune', code: 'PNQ', maxCapacity: 8000 },
    { city: 'Ahmedabad', code: 'AMD', maxCapacity: 7500 },
  ]

  return hubConfigs.map((config, index) => {
    let stressBase: number
    
    switch (scenario) {
      case 'peak-rush':
        stressBase = randomBetween(60, 95)
        break
      case 'restricted-surge':
        stressBase = randomBetween(40, 80)
        break
      case 'delhi-overload':
        stressBase = config.code === 'DEL' ? randomBetween(92, 100) : randomBetween(30, 70)
        break
      default:
        stressBase = randomBetween(20, 65)
    }

    const currentLoad = Math.floor((stressBase / 100) * config.maxCapacity)
    
    return {
      id: `hub-${index + 1}`,
      city: config.city,
      code: config.code,
      currentLoad,
      maxCapacity: config.maxCapacity,
      stressScore: stressBase,
      status: getStatusFromStress(stressBase),
      inboundTrucks: randomBetween(5, 25),
      outboundTrucks: randomBetween(3, 20),
      lastUpdated: new Date(),
    }
  })
}

// Generate 30+ trucks
export function generateTrucks(hubs: Hub[], merchants: Merchant[]): Truck[] {
  const trucks: Truck[] = []
  const statuses: Truck['status'][] = ['in-transit', 'in-transit', 'in-transit', 'delayed', 'holding']
  
  for (let i = 0; i < 35; i++) {
    const originHub = randomFromArray(hubs)
    let destHub = randomFromArray(hubs)
    while (destHub.id === originHub.id) {
      destHub = randomFromArray(hubs)
    }
    
    const merchant = randomFromArray(merchants)
    const etaMinutes = randomBetween(15, 240)
    
    trucks.push({
      id: `TRK-${String(i + 1).padStart(4, '0')}`,
      plateNumber: `${randomFromArray(['MH', 'DL', 'KA', 'TN', 'AP', 'WB', 'GJ'])}${randomBetween(10, 99)}${String.fromCharCode(65 + randomBetween(0, 25))}${String.fromCharCode(65 + randomBetween(0, 25))}${randomBetween(1000, 9999)}`,
      originHub: originHub.code,
      destinationHub: destHub.code,
      eta: new Date(Date.now() + etaMinutes * 60 * 1000),
      parcelCount: randomBetween(50, 500),
      weight: randomBetween(500, 5000),
      merchantId: merchant.id,
      merchantTier: merchant.tier,
      status: randomFromArray(statuses),
      priority: merchant.tier === 'platinum' ? 'high' : merchant.tier === 'gold' ? 'medium' : 'low',
    })
  }
  
  return trucks
}

// Generate merchants with realistic MDS scores
export function generateMerchants(): Merchant[] {
  const merchantNames = [
    { name: 'Raj Electronics', company: 'Raj Electronics Pvt Ltd' },
    { name: 'Fashion Forward', company: 'Fashion Forward India' },
    { name: 'HomeStyle', company: 'HomeStyle Decor Co' },
    { name: 'TechZone', company: 'TechZone Solutions' },
    { name: 'BookWorld', company: 'BookWorld Publishers' },
    { name: 'GreenGrocery', company: 'GreenGrocery Fresh' },
    { name: 'AutoParts Plus', company: 'AutoParts Plus Distributors' },
    { name: 'MedSupply', company: 'MedSupply Healthcare' },
    { name: 'SportsFit', company: 'SportsFit Equipment' },
    { name: 'KidsWorld', company: 'KidsWorld Toys & Games' },
    { name: 'BeautyBox', company: 'BeautyBox Cosmetics' },
    { name: 'PetCare', company: 'PetCare Supplies India' },
  ]

  return merchantNames.map((m, index) => {
    const breakdown = {
      forecastAccuracy: randomBetween(40, 100),
      dispatchDiscipline: randomBetween(35, 100),
      packagingCompliance: randomBetween(50, 100),
      volumePredictability: randomBetween(45, 100),
      returnsExceptions: randomBetween(30, 100),
      inactivityDecay: Math.random() * 0.3 + 0.7, // 0.7-1.0
    }

    const rawScore = 
      breakdown.forecastAccuracy * 0.3 +
      breakdown.dispatchDiscipline * 0.25 +
      breakdown.packagingCompliance * 0.2 +
      breakdown.volumePredictability * 0.15 +
      breakdown.returnsExceptions * 0.1

    const mdsScore = Math.round(rawScore * breakdown.inactivityDecay)

    return {
      id: `merchant-${index + 1}`,
      name: m.name,
      companyName: m.company,
      mdsScore,
      tier: getTierFromScore(mdsScore),
      scoreBreakdown: breakdown,
      lastActiveDate: new Date(Date.now() - randomBetween(0, 30) * 24 * 60 * 60 * 1000),
      bookedSlots: [],
      monthlyVolume: randomBetween(1000, 50000),
    }
  })
}

// Generate barcode events
export function generateBarcodeEvents(trucks: Truck[], hubs: Hub[]): BarcodeEvent[] {
  const events: BarcodeEvent[] = []
  const eventTypes: BarcodeEvent['eventType'][] = ['departure', 'arrival', 'reroute', 'hold']

  for (let i = 0; i < 20; i++) {
    const truck = randomFromArray(trucks)
    const hub = randomFromArray(hubs)
    const minutesAgo = randomBetween(1, 120)

    events.push({
      id: `event-${i + 1}`,
      timestamp: new Date(Date.now() - minutesAgo * 60 * 1000),
      truckId: truck.id,
      hubId: hub.id,
      eventType: randomFromArray(eventTypes),
      parcelCount: truck.parcelCount,
      merchantId: truck.merchantId,
    })
  }

  return events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
}

// Generate alerts
export function generateAlerts(hubs: Hub[], trucks: Truck[]): Alert[] {
  const alerts: Alert[] = []
  
  hubs.forEach(hub => {
    if (hub.status === 'critical') {
      alerts.push({
        id: `alert-critical-${hub.id}`,
        timestamp: new Date(),
        hubId: hub.id,
        type: 'critical',
        message: `${hub.city} hub at critical capacity (${hub.stressScore}% stress). Intake freeze active.`,
      })
    } else if (hub.status === 'red') {
      alerts.push({
        id: `alert-red-${hub.id}`,
        timestamp: new Date(Date.now() - randomBetween(5, 30) * 60 * 1000),
        hubId: hub.id,
        type: 'warning',
        message: `${hub.city} hub approaching critical levels. Overflow routing recommended.`,
      })
    }
  })

  trucks.filter(t => t.status === 'delayed').forEach(truck => {
    alerts.push({
      id: `alert-truck-${truck.id}`,
      timestamp: new Date(Date.now() - randomBetween(10, 60) * 60 * 1000),
      hubId: truck.destinationHub,
      type: 'warning',
      message: `${truck.id} delayed - ETA revised for ${truck.destinationHub}`,
      truckId: truck.id,
    })
  })

  return alerts.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, 15)
}

// Generate slot windows
export function generateSlotWindows(hubCode: string): SlotBooking[] {
  const slots: SlotBooking[] = []
  const windows = ['06:00-08:00', '08:00-10:00', '10:00-12:00', '14:00-16:00', '16:00-18:00', '20:00-22:00']
  
  for (let day = 0; day < 7; day++) {
    const date = new Date()
    date.setDate(date.getDate() + day)
    
    windows.forEach((window, idx) => {
      if (Math.random() > 0.6) {
        slots.push({
          id: `slot-${day}-${idx}`,
          merchantId: '',
          hubId: hubCode,
          scheduledDate: date,
          window,
          status: 'pending',
          parcelCount: 0,
        })
      }
    })
  }
  
  return slots
}

// Scenarios
export const scenarios: Scenario[] = [
  {
    id: 'normal',
    name: 'Normal Day',
    description: 'Standard operations with typical load distribution across all hubs.',
  },
  {
    id: 'peak-rush',
    name: 'Peak Sale Rush',
    description: 'High-volume event simulation with elevated stress across all hubs.',
  },
  {
    id: 'restricted-surge',
    name: 'Restricted Merchant Surge',
    description: 'Spike in shipments from Watch/Restricted tier merchants.',
  },
  {
    id: 'delhi-overload',
    name: 'Delhi Hub Overload',
    description: 'Critical overload scenario focused on Delhi hub.',
  },
]

// Crisis protocols
export const crisisProtocols: Record<HubStatus, CrisisProtocol> = {
  green: {
    level: 'green',
    name: 'Normal Operations',
    description: 'All systems operating within normal parameters.',
    automaticActions: ['Standard routing active', 'Normal priority queuing'],
    humanActions: [],
  },
  amber: {
    level: 'amber',
    name: 'Pre-Alert Status',
    description: 'Elevated load detected. Prepare for potential escalation.',
    automaticActions: [
      'Pre-signal alert sent to hub operators',
      'Overflow partner notification queued',
      'Non-priority trucks flagged for review',
    ],
    humanActions: [
      {
        id: 'amber-1',
        trigger: 'Load > 55%',
        action: 'Review incoming manifest queue',
        owner: 'Hub Supervisor',
        slaMinutes: 30,
        isAutomatic: false,
        isComplete: false,
      },
      {
        id: 'amber-2',
        trigger: 'Amber status active',
        action: 'Prepare hold plan for non-priority trucks',
        owner: 'Operations Lead',
        slaMinutes: 45,
        isAutomatic: false,
        isComplete: false,
      },
    ],
  },
  red: {
    level: 'red',
    name: 'High Alert',
    description: 'Hub at capacity. Active intervention required.',
    automaticActions: [
      'Auto-pause inbound routing (except Platinum)',
      'Overflow network activated',
      'Escalation alerts sent to management',
    ],
    humanActions: [
      {
        id: 'red-1',
        trigger: 'Load > 75%',
        action: 'Execute hold/reroute decisions for queued trucks',
        owner: 'Hub Manager',
        slaMinutes: 15,
        isAutomatic: false,
        isComplete: false,
      },
      {
        id: 'red-2',
        trigger: 'Red status > 30 min',
        action: 'Coordinate with overflow partners',
        owner: 'Regional Coordinator',
        slaMinutes: 20,
        isAutomatic: false,
        isComplete: false,
      },
      {
        id: 'red-3',
        trigger: 'Merchant complaints',
        action: 'Notify affected Platinum/Gold merchants',
        owner: 'Merchant Relations',
        slaMinutes: 25,
        isAutomatic: false,
        isComplete: false,
      },
    ],
  },
  critical: {
    level: 'critical',
    name: 'Crisis Mode',
    description: 'Full intake freeze. Emergency protocols active.',
    automaticActions: [
      'FULL INTAKE FREEZE - All inbound paused',
      'All non-priority trucks diverted',
      'Emergency routing to overflow hubs',
      'Crisis dashboard activated',
    ],
    humanActions: [
      {
        id: 'crit-1',
        trigger: 'Critical threshold',
        action: 'Activate emergency response team',
        owner: 'Regional Director',
        slaMinutes: 5,
        isAutomatic: false,
        isComplete: false,
      },
      {
        id: 'crit-2',
        trigger: 'Intake freeze active',
        action: 'Coordinate mass rerouting with all overflow hubs',
        owner: 'Network Operations',
        slaMinutes: 10,
        isAutomatic: false,
        isComplete: false,
      },
      {
        id: 'crit-3',
        trigger: 'Merchant impact',
        action: 'Executive communication to affected Platinum merchants',
        owner: 'VP Operations',
        slaMinutes: 15,
        isAutomatic: false,
        isComplete: false,
      },
      {
        id: 'crit-4',
        trigger: 'Extended crisis',
        action: 'Prepare incident report and recovery timeline',
        owner: 'Hub Manager',
        slaMinutes: 30,
        isAutomatic: false,
        isComplete: false,
      },
    ],
  },
}

// Tier privileges info
export const tierPrivileges = {
  platinum: {
    priority: 'First priority',
    slotAccess: 'Guaranteed slot lock',
    rateModifier: -15,
    description: '15% discount',
    color: 'bg-gradient-to-r from-slate-300 to-slate-100',
  },
  gold: {
    priority: 'High priority',
    slotAccess: 'Guaranteed slot purchase',
    rateModifier: -8,
    description: '8% discount',
    color: 'bg-gradient-to-r from-yellow-400 to-yellow-200',
  },
  silver: {
    priority: 'Standard queue',
    slotAccess: 'Standard access',
    rateModifier: 0,
    description: 'Base rate',
    color: 'bg-gradient-to-r from-gray-400 to-gray-300',
  },
  watch: {
    priority: 'Deprioritized',
    slotAccess: 'No guaranteed slots',
    rateModifier: 12,
    description: '12% surcharge',
    color: 'bg-gradient-to-r from-orange-400 to-orange-300',
  },
  restricted: {
    priority: 'Overflow/off-peak only',
    slotAccess: 'Blocked in peak season',
    rateModifier: 25,
    description: '25% surcharge',
    color: 'bg-gradient-to-r from-red-400 to-red-300',
  },
}
