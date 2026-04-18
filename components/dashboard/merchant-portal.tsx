'use client'

import { useDashboardStore } from '@/lib/store'
import { tierPrivileges } from '@/lib/data'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  User, 
  Award, 
  Calendar, 
  TrendingUp,
  Package,
  Clock,
  CheckCircle2,
  Shield,
  Percent,
  Target,
  BarChart3,
  AlertCircle,
  ChevronRight
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Merchant, MerchantTier } from '@/lib/types'
import { useState } from 'react'

const tierConfig: Record<MerchantTier, { color: string; bg: string; border: string; icon: React.ElementType }> = {
  platinum: { color: 'text-slate-300', bg: 'bg-gradient-to-br from-slate-400/20 to-slate-600/20', border: 'border-slate-400/50', icon: Award },
  gold: { color: 'text-yellow-400', bg: 'bg-gradient-to-br from-yellow-400/20 to-amber-600/20', border: 'border-yellow-500/50', icon: Award },
  silver: { color: 'text-gray-400', bg: 'bg-gradient-to-br from-gray-400/20 to-gray-600/20', border: 'border-gray-500/50', icon: Shield },
  watch: { color: 'text-orange-400', bg: 'bg-gradient-to-br from-orange-400/20 to-orange-600/20', border: 'border-orange-500/50', icon: AlertCircle },
  restricted: { color: 'text-red-400', bg: 'bg-gradient-to-br from-red-400/20 to-red-600/20', border: 'border-red-500/50', icon: AlertCircle },
}

function MerchantSelector({ merchants, selectedMerchant, onSelect }: { 
  merchants: Merchant[]
  selectedMerchant: Merchant | null
  onSelect: (merchantId: string) => void 
}) {
  return (
    <Select value={selectedMerchant?.id || ''} onValueChange={onSelect}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select merchant..." />
      </SelectTrigger>
      <SelectContent>
        {merchants.map(merchant => {
          const config = tierConfig[merchant.tier]
          return (
            <SelectItem key={merchant.id} value={merchant.id}>
              <div className="flex items-center gap-2">
                <config.icon className={cn('h-4 w-4', config.color)} />
                <span>{merchant.name}</span>
                <Badge variant="outline" className={cn('ml-2 text-xs capitalize', config.color)}>
                  {merchant.tier}
                </Badge>
              </div>
            </SelectItem>
          )
        })}
      </SelectContent>
    </Select>
  )
}

function MerchantProfile({ merchant }: { merchant: Merchant }) {
  const config = tierConfig[merchant.tier]
  const privileges = tierPrivileges[merchant.tier]
  
  return (
    <Card className={cn('h-full', config.border, config.bg)}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              {merchant.name}
            </CardTitle>
            <CardDescription>{merchant.companyName}</CardDescription>
          </div>
          <Badge className={cn('text-lg px-3 py-1 capitalize', config.color, config.bg, config.border)}>
            {merchant.tier}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-center py-4">
          <div className="relative">
            <div className={cn(
              'w-32 h-32 rounded-full border-4 flex items-center justify-center',
              config.border, config.bg
            )}>
              <div className="text-center">
                <p className={cn('text-4xl font-bold font-mono', config.color)}>{merchant.mdsScore}</p>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">MDS Score</p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-background/50">
            <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Package className="h-3 w-3" /> Monthly Volume
            </p>
            <p className="text-lg font-mono font-semibold">{merchant.monthlyVolume.toLocaleString()}</p>
          </div>
          <div className="p-3 rounded-lg bg-background/50">
            <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Clock className="h-3 w-3" /> Last Active
            </p>
            <p className="text-lg font-mono font-semibold">
              {Math.round((Date.now() - merchant.lastActiveDate.getTime()) / (1000 * 60 * 60 * 24))}d ago
            </p>
          </div>
        </div>
        
        <div className="pt-2 border-t border-border/50">
          <p className="text-sm font-medium mb-2">Tier Privileges</p>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground flex items-center gap-1">
                <TrendingUp className="h-3 w-3" /> Priority
              </span>
              <span className={config.color}>{privileges.priority}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3" /> Slot Access
              </span>
              <span className={config.color}>{privileges.slotAccess}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground flex items-center gap-1">
                <Percent className="h-3 w-3" /> Rate
              </span>
              <span className={cn(
                privileges.rateModifier < 0 ? 'text-emerald-400' : privileges.rateModifier > 0 ? 'text-red-400' : 'text-muted-foreground'
              )}>
                {privileges.description}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function ScoreBreakdown({ merchant }: { merchant: Merchant }) {
  const breakdown = merchant.scoreBreakdown
  
  const components = [
    { name: 'Forecast Accuracy', weight: '30%', score: breakdown.forecastAccuracy, icon: Target },
    { name: 'Dispatch Discipline', weight: '25%', score: breakdown.dispatchDiscipline, icon: Clock },
    { name: 'Packaging Compliance', weight: '20%', score: breakdown.packagingCompliance, icon: Package },
    { name: 'Volume Predictability', weight: '15%', score: breakdown.volumePredictability, icon: BarChart3 },
    { name: 'Returns & Exceptions', weight: '10%', score: breakdown.returnsExceptions, icon: AlertCircle },
  ]
  
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <BarChart3 className="h-4 w-4" />
          MDS Score Breakdown
        </CardTitle>
        <CardDescription className="text-xs">Merchant Delivery Score components</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {components.map(comp => (
          <div key={comp.name} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <comp.icon className="h-3 w-3 text-muted-foreground" />
                <span>{comp.name}</span>
                <span className="text-xs text-muted-foreground">({comp.weight})</span>
              </div>
              <span className={cn(
                'font-mono font-semibold',
                comp.score >= 80 ? 'text-emerald-400' : comp.score >= 60 ? 'text-amber-400' : 'text-red-400'
              )}>
                {Math.round(comp.score)}
              </span>
            </div>
            <Progress 
              value={comp.score} 
              className="h-1.5"
            />
          </div>
        ))}
        
        <div className="pt-3 border-t border-border/50">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Inactivity Decay Multiplier</span>
            <span className={cn(
              'font-mono font-semibold',
              breakdown.inactivityDecay >= 0.9 ? 'text-emerald-400' : breakdown.inactivityDecay >= 0.8 ? 'text-amber-400' : 'text-red-400'
            )}>
              ×{breakdown.inactivityDecay.toFixed(2)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function SlotBooking({ merchant }: { merchant: Merchant }) {
  const [selectedHub, setSelectedHub] = useState('BOM')
  const [selectedWindow, setSelectedWindow] = useState('')
  const [bookingComplete, setBookingComplete] = useState(false)
  const { hubs, bookSlot } = useDashboardStore()
  
  const windows = ['06:00-08:00', '08:00-10:00', '10:00-12:00', '14:00-16:00', '16:00-18:00', '20:00-22:00']
  const config = tierConfig[merchant.tier]
  const canBook = merchant.tier === 'platinum' || merchant.tier === 'gold'
  
  const handleBook = () => {
    if (selectedWindow && canBook) {
      bookSlot(merchant.id, selectedHub, selectedWindow)
      setBookingComplete(true)
      setTimeout(() => setBookingComplete(false), 3000)
    }
  }
  
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Calendar className="h-4 w-4" />
          Guaranteed Slot Booking
        </CardTitle>
        <CardDescription className="text-xs">
          {canBook 
            ? 'Book priority delivery windows at destination hubs'
            : `${merchant.tier.charAt(0).toUpperCase() + merchant.tier.slice(1)} tier cannot book guaranteed slots`
          }
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {canBook ? (
          <>
            <div className="space-y-2">
              <label className="text-xs text-muted-foreground uppercase tracking-wider">Destination Hub</label>
              <Select value={selectedHub} onValueChange={setSelectedHub}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {hubs.map(hub => (
                    <SelectItem key={hub.code} value={hub.code}>
                      {hub.city} ({hub.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <label className="text-xs text-muted-foreground uppercase tracking-wider">Available Windows</label>
              <div className="grid grid-cols-2 gap-2">
                {windows.map(window => (
                  <Button
                    key={window}
                    variant={selectedWindow === window ? 'default' : 'outline'}
                    size="sm"
                    className="text-xs"
                    onClick={() => setSelectedWindow(window)}
                  >
                    {window}
                  </Button>
                ))}
              </div>
            </div>
            
            <Button 
              className="w-full gap-2" 
              disabled={!selectedWindow || bookingComplete}
              onClick={handleBook}
            >
              {bookingComplete ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Slot Booked!
                </>
              ) : (
                <>
                  <Calendar className="h-4 w-4" />
                  Book Guaranteed Slot
                </>
              )}
            </Button>
          </>
        ) : (
          <div className="text-center py-6">
            <AlertCircle className={cn('h-12 w-12 mx-auto mb-3', config.color)} />
            <p className="text-sm text-muted-foreground">
              Upgrade to Gold or Platinum tier to access guaranteed slot booking.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function TierReference() {
  const tiers: MerchantTier[] = ['platinum', 'gold', 'silver', 'watch', 'restricted']
  
  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Award className="h-4 w-4" />
          MDS Tier Reference
        </CardTitle>
        <CardDescription className="text-xs">Score ranges and tier benefits</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[300px]">
          <div className="space-y-3">
            {tiers.map(tier => {
              const config = tierConfig[tier]
              const privileges = tierPrivileges[tier]
              const ranges = {
                platinum: '90-100',
                gold: '75-89',
                silver: '55-74',
                watch: '30-54',
                restricted: '0-29',
              }
              
              return (
                <div key={tier} className={cn('p-3 rounded-lg', config.bg, config.border, 'border')}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <config.icon className={cn('h-4 w-4', config.color)} />
                      <span className={cn('font-medium capitalize', config.color)}>{tier}</span>
                    </div>
                    <Badge variant="outline" className={cn('text-xs', config.color)}>
                      {ranges[tier]}
                    </Badge>
                  </div>
                  <div className="space-y-1 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <ChevronRight className="h-3 w-3" />
                      {privileges.priority}
                    </div>
                    <div className="flex items-center gap-1">
                      <ChevronRight className="h-3 w-3" />
                      {privileges.slotAccess}
                    </div>
                    <div className="flex items-center gap-1">
                      <ChevronRight className="h-3 w-3" />
                      {privileges.description}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

export function MerchantPortal() {
  const { merchants, selectedMerchantId, setSelectedMerchant } = useDashboardStore()
  const selectedMerchant = merchants.find(m => m.id === selectedMerchantId)
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Merchant Portal</h3>
          <p className="text-sm text-muted-foreground">View MDS scores and book guaranteed delivery slots</p>
        </div>
        <div className="w-64">
          <MerchantSelector 
            merchants={merchants} 
            selectedMerchant={selectedMerchant || null} 
            onSelect={setSelectedMerchant} 
          />
        </div>
      </div>
      
      {selectedMerchant ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <MerchantProfile merchant={selectedMerchant} />
          <ScoreBreakdown merchant={selectedMerchant} />
          <div className="space-y-4">
            <SlotBooking merchant={selectedMerchant} />
            <TierReference />
          </div>
        </div>
      ) : (
        <Card className="border-dashed bg-card/30">
          <CardContent className="py-12 text-center">
            <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">Select a merchant to view their profile and MDS details</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
