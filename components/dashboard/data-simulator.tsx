'use client'

import { useState, useRef } from 'react'
import { useDashboardStore } from '@/lib/store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { 
  Scan, 
  Upload, 
  Truck, 
  Package, 
  Zap, 
  FileJson, 
  Play, 
  Square,
  CheckCircle2,
  AlertCircle,
  Clock,
  Barcode,
  RefreshCw,
  Download,
  PlusCircle,
  Trash2,
  Send
} from 'lucide-react'
import { cn } from '@/lib/utils'

// Generate random barcode
function generateBarcode(): string {
  const prefix = ['PKG', 'TRK', 'MAN', 'HUB'][Math.floor(Math.random() * 4)]
  const num = Math.random().toString(36).substring(2, 10).toUpperCase()
  return `${prefix}-${num}`
}

// Generate random truck ID
function generateTruckId(): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  return `${letters[Math.floor(Math.random() * 26)]}${letters[Math.floor(Math.random() * 26)]}-${Math.floor(Math.random() * 9000) + 1000}`
}

interface ScanRecord {
  id: string
  barcode: string
  timestamp: Date
  type: 'departure' | 'arrival' | 'checkpoint'
  hub: string
  status: 'success' | 'error' | 'pending'
  parcelCount?: number
}

interface UploadedManifest {
  id: string
  truckId: string
  origin: string
  destination: string
  parcelCount: number
  merchantTier: string
  eta: string
  status: 'uploaded' | 'processing' | 'validated' | 'error'
}

export function DataSimulator() {
  const { hubs, addEventLog } = useDashboardStore()
  const [activeTab, setActiveTab] = useState('barcode')
  
  // Barcode scanner state
  const [scanRecords, setScanRecords] = useState<ScanRecord[]>([])
  const [isScanning, setIsScanning] = useState(false)
  const [manualBarcode, setManualBarcode] = useState('')
  const [scanType, setScanType] = useState<'departure' | 'arrival' | 'checkpoint'>('departure')
  const [selectedHub, setSelectedHub] = useState(hubs[0]?.code || 'BLR')
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null)
  
  // Manifest upload state
  const [manifests, setManifests] = useState<UploadedManifest[]>([])
  const [bulkJson, setBulkJson] = useState('')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isUploading, setIsUploading] = useState(false)
  
  // Quick inject state
  const [injectTruckId, setInjectTruckId] = useState('')
  const [injectOrigin, setInjectOrigin] = useState('')
  const [injectDestination, setInjectDestination] = useState('')
  const [injectParcels, setInjectParcels] = useState('500')
  const [injectTier, setInjectTier] = useState('silver')

  // Barcode scanning functions
  const simulateScan = () => {
    const barcode = generateBarcode()
    const newRecord: ScanRecord = {
      id: crypto.randomUUID(),
      barcode,
      timestamp: new Date(),
      type: scanType,
      hub: selectedHub,
      status: Math.random() > 0.1 ? 'success' : 'error',
      parcelCount: Math.floor(Math.random() * 2000) + 100,
    }
    
    setScanRecords(prev => [newRecord, ...prev].slice(0, 50))
    addEventLog(`Barcode scanned: ${barcode} at ${selectedHub} (${scanType})`)
  }

  const startAutoScan = () => {
    setIsScanning(true)
    scanIntervalRef.current = setInterval(() => {
      simulateScan()
    }, 1500)
  }

  const stopAutoScan = () => {
    setIsScanning(false)
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current)
      scanIntervalRef.current = null
    }
  }

  const handleManualScan = () => {
    if (!manualBarcode.trim()) return
    
    const newRecord: ScanRecord = {
      id: crypto.randomUUID(),
      barcode: manualBarcode.toUpperCase(),
      timestamp: new Date(),
      type: scanType,
      hub: selectedHub,
      status: 'success',
      parcelCount: Math.floor(Math.random() * 2000) + 100,
    }
    
    setScanRecords(prev => [newRecord, ...prev].slice(0, 50))
    addEventLog(`Manual barcode entered: ${manualBarcode} at ${selectedHub}`)
    setManualBarcode('')
  }

  // Manifest upload functions
  const generateSampleManifest = () => {
    const origins = hubs.map(h => h.code)
    const tiers = ['platinum', 'gold', 'silver', 'bronze', 'restricted']
    
    const manifest: UploadedManifest = {
      id: crypto.randomUUID(),
      truckId: generateTruckId(),
      origin: origins[Math.floor(Math.random() * origins.length)],
      destination: origins[Math.floor(Math.random() * origins.length)],
      parcelCount: Math.floor(Math.random() * 2500) + 200,
      merchantTier: tiers[Math.floor(Math.random() * tiers.length)],
      eta: `${Math.floor(Math.random() * 4) + 1}h ${Math.floor(Math.random() * 60)}m`,
      status: 'uploaded',
    }
    
    return manifest
  }

  const uploadSingleManifest = () => {
    const manifest = generateSampleManifest()
    setManifests(prev => [manifest, ...prev])
    addEventLog(`Manifest uploaded: Truck ${manifest.truckId} from ${manifest.origin} to ${manifest.destination}`)
    
    // Simulate processing
    setTimeout(() => {
      setManifests(prev => 
        prev.map(m => m.id === manifest.id ? { ...m, status: 'processing' } : m)
      )
    }, 500)
    
    setTimeout(() => {
      setManifests(prev => 
        prev.map(m => m.id === manifest.id ? { ...m, status: 'validated' } : m)
      )
      addEventLog(`Manifest validated: Truck ${manifest.truckId} - ${manifest.parcelCount} parcels`)
    }, 1500)
  }

  const uploadBulkManifests = async () => {
    setIsUploading(true)
    setUploadProgress(0)
    
    const count = 10
    for (let i = 0; i < count; i++) {
      await new Promise(resolve => setTimeout(resolve, 300))
      const manifest = generateSampleManifest()
      manifest.status = 'validated'
      setManifests(prev => [manifest, ...prev])
      setUploadProgress(((i + 1) / count) * 100)
    }
    
    setIsUploading(false)
    addEventLog(`Bulk upload complete: ${count} manifests processed`)
  }

  const handleJsonUpload = () => {
    try {
      const data = JSON.parse(bulkJson)
      const items = Array.isArray(data) ? data : [data]
      
      items.forEach(item => {
        const manifest: UploadedManifest = {
          id: crypto.randomUUID(),
          truckId: item.truckId || generateTruckId(),
          origin: item.origin || 'BLR',
          destination: item.destination || 'DEL',
          parcelCount: item.parcelCount || 500,
          merchantTier: item.merchantTier || 'silver',
          eta: item.eta || '2h 30m',
          status: 'validated',
        }
        setManifests(prev => [manifest, ...prev])
      })
      
      addEventLog(`JSON import: ${items.length} manifest(s) loaded`)
      setBulkJson('')
    } catch (e) {
      addEventLog(`JSON import failed: Invalid JSON format`)
    }
  }

  // Quick inject function
  const handleQuickInject = () => {
    const manifest: UploadedManifest = {
      id: crypto.randomUUID(),
      truckId: injectTruckId || generateTruckId(),
      origin: injectOrigin || hubs[0]?.code || 'BLR',
      destination: injectDestination || hubs[1]?.code || 'DEL',
      parcelCount: parseInt(injectParcels) || 500,
      merchantTier: injectTier,
      eta: '1h 45m',
      status: 'validated',
    }
    
    setManifests(prev => [manifest, ...prev])
    addEventLog(`Quick inject: Truck ${manifest.truckId} (${manifest.merchantTier}) - ${manifest.parcelCount} parcels to ${manifest.destination}`)
    
    // Reset form
    setInjectTruckId('')
    setInjectParcels('500')
  }

  const clearAllData = () => {
    setScanRecords([])
    setManifests([])
    addEventLog('All synthetic data cleared')
  }

  const exportData = () => {
    const data = {
      scanRecords: scanRecords.map(r => ({
        ...r,
        timestamp: r.timestamp.toISOString(),
      })),
      manifests,
      exportedAt: new Date().toISOString(),
    }
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cascade-data-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
    
    addEventLog('Data exported to JSON file')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Data Simulator</h2>
          <p className="text-muted-foreground">Upload synthetic data, simulate barcode scans, and inject test scenarios</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportData} className="gap-2">
            <Download className="h-4 w-4" />
            Export Data
          </Button>
          <Button variant="outline" size="sm" onClick={clearAllData} className="gap-2 text-destructive hover:text-destructive">
            <Trash2 className="h-4 w-4" />
            Clear All
          </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-card/50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-500/10">
                <Scan className="h-5 w-5 text-cyan-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{scanRecords.length}</p>
                <p className="text-xs text-muted-foreground">Scans Recorded</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <Truck className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{manifests.length}</p>
                <p className="text-xs text-muted-foreground">Manifests Uploaded</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Package className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {manifests.reduce((acc, m) => acc + m.parcelCount, 0).toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground">Total Parcels</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/10">
                <Zap className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {scanRecords.filter(r => r.status === 'success').length}
                </p>
                <p className="text-xs text-muted-foreground">Successful Scans</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 h-auto p-1 bg-muted/50">
          <TabsTrigger value="barcode" className="gap-2 py-3">
            <Barcode className="h-4 w-4" />
            Barcode Scanner
          </TabsTrigger>
          <TabsTrigger value="manifest" className="gap-2 py-3">
            <Upload className="h-4 w-4" />
            Manifest Upload
          </TabsTrigger>
          <TabsTrigger value="inject" className="gap-2 py-3">
            <Zap className="h-4 w-4" />
            Quick Inject
          </TabsTrigger>
        </TabsList>

        {/* Barcode Scanner Tab */}
        <TabsContent value="barcode" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Scanner Controls */}
            <Card className="bg-card/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Scan className="h-5 w-5" />
                  Barcode Scanner Simulator
                </CardTitle>
                <CardDescription>
                  Simulate departure scans when trucks leave origin hubs
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Auto Scan Controls */}
                <div className="p-4 rounded-lg bg-muted/30 border border-dashed space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Auto-Scan Mode</Label>
                    {isScanning ? (
                      <Button onClick={stopAutoScan} variant="destructive" size="sm" className="gap-2">
                        <Square className="h-4 w-4" />
                        Stop Scanning
                      </Button>
                    ) : (
                      <Button onClick={startAutoScan} variant="default" size="sm" className="gap-2">
                        <Play className="h-4 w-4" />
                        Start Auto-Scan
                      </Button>
                    )}
                  </div>
                  {isScanning && (
                    <div className="flex items-center gap-2 text-sm text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Scanning every 1.5 seconds...
                    </div>
                  )}
                </div>

                {/* Scan Settings */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="scanType">Scan Type</Label>
                    <Select value={scanType} onValueChange={(v) => setScanType(v as typeof scanType)}>
                      <SelectTrigger id="scanType">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="departure">Departure Scan</SelectItem>
                        <SelectItem value="arrival">Arrival Scan</SelectItem>
                        <SelectItem value="checkpoint">Checkpoint Scan</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="scanHub">Hub Location</Label>
                    <Select value={selectedHub} onValueChange={setSelectedHub}>
                      <SelectTrigger id="scanHub">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {hubs.map(hub => (
                          <SelectItem key={hub.id} value={hub.code}>
                            {hub.code} - {hub.city}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Manual Barcode Entry */}
                <div className="space-y-2">
                  <Label htmlFor="manualBarcode">Manual Barcode Entry</Label>
                  <div className="flex gap-2">
                    <Input
                      id="manualBarcode"
                      placeholder="Enter barcode (e.g., PKG-ABC12345)"
                      value={manualBarcode}
                      onChange={(e) => setManualBarcode(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleManualScan()}
                    />
                    <Button onClick={handleManualScan} className="gap-2">
                      <Send className="h-4 w-4" />
                      Scan
                    </Button>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={simulateScan} className="gap-2">
                    <Scan className="h-4 w-4" />
                    Single Scan
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => {
                    for (let i = 0; i < 5; i++) {
                      setTimeout(simulateScan, i * 200)
                    }
                  }} className="gap-2">
                    <RefreshCw className="h-4 w-4" />
                    Burst (5x)
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Scan History */}
            <Card className="bg-card/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Scan History
                </CardTitle>
                <CardDescription>
                  {scanRecords.length} records captured
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[350px]">
                  <div className="space-y-2">
                    {scanRecords.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Barcode className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No scans recorded yet</p>
                        <p className="text-xs">Start auto-scan or enter a barcode manually</p>
                      </div>
                    ) : (
                      scanRecords.map(record => (
                        <div
                          key={record.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            {record.status === 'success' ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : (
                              <AlertCircle className="h-4 w-4 text-destructive" />
                            )}
                            <div>
                              <p className="font-mono text-sm">{record.barcode}</p>
                              <p className="text-xs text-muted-foreground">
                                {record.hub} • {record.type} • {record.parcelCount} parcels
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge variant={record.status === 'success' ? 'default' : 'destructive'} className="text-xs">
                              {record.status}
                            </Badge>
                            <p className="text-xs text-muted-foreground mt-1">
                              {record.timestamp.toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Manifest Upload Tab */}
        <TabsContent value="manifest" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Upload Controls */}
            <Card className="bg-card/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Manifest Upload
                </CardTitle>
                <CardDescription>
                  Upload truck manifests with parcel counts and routing info
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Quick Upload Buttons */}
                <div className="grid grid-cols-2 gap-3">
                  <Button onClick={uploadSingleManifest} variant="outline" className="h-auto py-4 flex-col gap-2">
                    <PlusCircle className="h-6 w-6" />
                    <span>Single Manifest</span>
                    <span className="text-xs text-muted-foreground">Generate one random</span>
                  </Button>
                  <Button 
                    onClick={uploadBulkManifests} 
                    variant="outline" 
                    className="h-auto py-4 flex-col gap-2"
                    disabled={isUploading}
                  >
                    <Upload className="h-6 w-6" />
                    <span>Bulk Upload (10)</span>
                    <span className="text-xs text-muted-foreground">Generate batch</span>
                  </Button>
                </div>

                {isUploading && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>Uploading manifests...</span>
                      <span>{Math.round(uploadProgress)}%</span>
                    </div>
                    <Progress value={uploadProgress} className="h-2" />
                  </div>
                )}

                {/* JSON Import */}
                <div className="space-y-2">
                  <Label htmlFor="jsonInput">JSON Import</Label>
                  <Textarea
                    id="jsonInput"
                    placeholder={`[
  {
    "truckId": "AB-1234",
    "origin": "BLR",
    "destination": "DEL",
    "parcelCount": 1500,
    "merchantTier": "gold"
  }
]`}
                    value={bulkJson}
                    onChange={(e) => setBulkJson(e.target.value)}
                    className="h-32 font-mono text-xs"
                  />
                  <Button onClick={handleJsonUpload} variant="secondary" className="w-full gap-2">
                    <FileJson className="h-4 w-4" />
                    Import JSON Data
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Manifest List */}
            <Card className="bg-card/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-5 w-5" />
                  Uploaded Manifests
                </CardTitle>
                <CardDescription>
                  {manifests.length} manifests in queue
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[350px]">
                  <div className="space-y-2">
                    {manifests.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Truck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No manifests uploaded</p>
                        <p className="text-xs">Upload single or bulk manifests</p>
                      </div>
                    ) : (
                      manifests.map(manifest => (
                        <div
                          key={manifest.id}
                          className="p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Truck className="h-4 w-4 text-muted-foreground" />
                              <span className="font-mono font-medium">{manifest.truckId}</span>
                            </div>
                            <Badge 
                              variant={manifest.status === 'validated' ? 'default' : 
                                      manifest.status === 'error' ? 'destructive' : 'secondary'}
                              className="text-xs"
                            >
                              {manifest.status}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                            <div>Route: {manifest.origin} → {manifest.destination}</div>
                            <div>Parcels: {manifest.parcelCount.toLocaleString()}</div>
                            <div>Tier: <span className={cn(
                              manifest.merchantTier === 'platinum' && 'text-purple-400',
                              manifest.merchantTier === 'gold' && 'text-amber-400',
                              manifest.merchantTier === 'silver' && 'text-slate-400',
                              manifest.merchantTier === 'bronze' && 'text-orange-400',
                              manifest.merchantTier === 'restricted' && 'text-red-400',
                            )}>{manifest.merchantTier}</span></div>
                            <div>ETA: {manifest.eta}</div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Quick Inject Tab */}
        <TabsContent value="inject" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-card/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5" />
                  Quick Data Inject
                </CardTitle>
                <CardDescription>
                  Manually inject specific truck data for testing scenarios
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="injectTruck">Truck ID</Label>
                    <Input
                      id="injectTruck"
                      placeholder="Auto-generate if empty"
                      value={injectTruckId}
                      onChange={(e) => setInjectTruckId(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="injectParcels">Parcel Count</Label>
                    <Input
                      id="injectParcels"
                      type="number"
                      value={injectParcels}
                      onChange={(e) => setInjectParcels(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="injectOrigin">Origin Hub</Label>
                    <Select value={injectOrigin} onValueChange={setInjectOrigin}>
                      <SelectTrigger id="injectOrigin">
                        <SelectValue placeholder="Select origin" />
                      </SelectTrigger>
                      <SelectContent>
                        {hubs.map(hub => (
                          <SelectItem key={hub.id} value={hub.code}>
                            {hub.code} - {hub.city}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="injectDest">Destination Hub</Label>
                    <Select value={injectDestination} onValueChange={setInjectDestination}>
                      <SelectTrigger id="injectDest">
                        <SelectValue placeholder="Select destination" />
                      </SelectTrigger>
                      <SelectContent>
                        {hubs.map(hub => (
                          <SelectItem key={hub.id} value={hub.code}>
                            {hub.code} - {hub.city}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="injectTier">Merchant Tier</Label>
                  <Select value={injectTier} onValueChange={setInjectTier}>
                    <SelectTrigger id="injectTier">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="platinum">Platinum (Highest Priority)</SelectItem>
                      <SelectItem value="gold">Gold (High Priority)</SelectItem>
                      <SelectItem value="silver">Silver (Standard)</SelectItem>
                      <SelectItem value="bronze">Bronze (Lower Priority)</SelectItem>
                      <SelectItem value="restricted">Restricted (Limited Access)</SelectItem>
                      <SelectItem value="watch">Watch (Under Review)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button onClick={handleQuickInject} className="w-full gap-2">
                  <Zap className="h-4 w-4" />
                  Inject Data
                </Button>
              </CardContent>
            </Card>

            {/* Quick Scenario Presets */}
            <Card className="bg-card/50">
              <CardHeader>
                <CardTitle>Scenario Presets</CardTitle>
                <CardDescription>
                  One-click inject common test scenarios
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  variant="outline" 
                  className="w-full justify-start gap-3 h-auto py-3"
                  onClick={() => {
                    for (let i = 0; i < 5; i++) {
                      const manifest: UploadedManifest = {
                        id: crypto.randomUUID(),
                        truckId: generateTruckId(),
                        origin: ['MUM', 'CHN', 'HYD'][Math.floor(Math.random() * 3)],
                        destination: 'BLR',
                        parcelCount: Math.floor(Math.random() * 1500) + 1000,
                        merchantTier: ['silver', 'bronze', 'restricted'][Math.floor(Math.random() * 3)],
                        eta: '1h 30m',
                        status: 'validated',
                      }
                      setManifests(prev => [manifest, ...prev])
                    }
                    addEventLog('Scenario injected: Hub Overflow - 5 trucks converging on BLR')
                  }}
                >
                  <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                    <AlertCircle className="h-5 w-5 text-red-400" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium">Hub Overflow</p>
                    <p className="text-xs text-muted-foreground">5 trucks converging on BLR hub</p>
                  </div>
                </Button>

                <Button 
                  variant="outline" 
                  className="w-full justify-start gap-3 h-auto py-3"
                  onClick={() => {
                    for (let i = 0; i < 3; i++) {
                      const manifest: UploadedManifest = {
                        id: crypto.randomUUID(),
                        truckId: generateTruckId(),
                        origin: 'DEL',
                        destination: hubs[Math.floor(Math.random() * hubs.length)].code,
                        parcelCount: Math.floor(Math.random() * 2000) + 1500,
                        merchantTier: 'platinum',
                        eta: '2h 00m',
                        status: 'validated',
                      }
                      setManifests(prev => [manifest, ...prev])
                    }
                    addEventLog('Scenario injected: VIP Rush - 3 Platinum tier shipments')
                  }}
                >
                  <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                    <Zap className="h-5 w-5 text-purple-400" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium">VIP Rush</p>
                    <p className="text-xs text-muted-foreground">3 Platinum tier urgent shipments</p>
                  </div>
                </Button>

                <Button 
                  variant="outline" 
                  className="w-full justify-start gap-3 h-auto py-3"
                  onClick={() => {
                    const codes = hubs.map(h => h.code)
                    for (let i = 0; i < 8; i++) {
                      const manifest: UploadedManifest = {
                        id: crypto.randomUUID(),
                        truckId: generateTruckId(),
                        origin: codes[Math.floor(Math.random() * codes.length)],
                        destination: codes[Math.floor(Math.random() * codes.length)],
                        parcelCount: Math.floor(Math.random() * 800) + 200,
                        merchantTier: ['silver', 'bronze'][Math.floor(Math.random() * 2)],
                        eta: `${Math.floor(Math.random() * 4) + 1}h ${Math.floor(Math.random() * 60)}m`,
                        status: 'validated',
                      }
                      setManifests(prev => [manifest, ...prev])
                    }
                    addEventLog('Scenario injected: Peak Day - 8 trucks across network')
                  }}
                >
                  <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                    <Package className="h-5 w-5 text-amber-400" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium">Peak Day Simulation</p>
                    <p className="text-xs text-muted-foreground">8 trucks distributed across network</p>
                  </div>
                </Button>

                <Button 
                  variant="outline" 
                  className="w-full justify-start gap-3 h-auto py-3"
                  onClick={() => {
                    for (let i = 0; i < 4; i++) {
                      const manifest: UploadedManifest = {
                        id: crypto.randomUUID(),
                        truckId: generateTruckId(),
                        origin: 'MUM',
                        destination: 'DEL',
                        parcelCount: Math.floor(Math.random() * 500) + 300,
                        merchantTier: ['watch', 'restricted'][Math.floor(Math.random() * 2)],
                        eta: '4h 30m',
                        status: 'validated',
                      }
                      setManifests(prev => [manifest, ...prev])
                    }
                    addEventLog('Scenario injected: Risk Alert - 4 restricted/watch tier shipments')
                  }}
                >
                  <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                    <AlertCircle className="h-5 w-5 text-orange-400" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium">Risk Alert</p>
                    <p className="text-xs text-muted-foreground">4 restricted/watch tier shipments</p>
                  </div>
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
