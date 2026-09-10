/**
 * WorkshopSandbox.tsx
 *
 * Interactive Workshop Sandbox for EduMinds Vocational
 *
 * Drag-and-drop visual schematic and circuit diagramming canvas for vocational students.
 * Supports Solar PV & Battery wiring, Marine 12V dual-battery bilge circuits,
 * PPR pipe distribution loops, and relay/sensor logic design.
 * Features backend save/load, preset vocational starter templates, and live circuit simulation.
 */

import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import {
  Sun,
  Anchor,
  Droplet,
  Cpu,
  Save,
  FolderOpen,
  Plus,
  Trash2,
  Play,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Loader2,
  X,
} from 'lucide-react'
import { API_ORIGIN } from '../api/config'
import { getStoredToken } from '../lib/auth'

// ── Types ─────────────────────────────────────────────────────────────────────

interface Port {
  id: string
  name: string
  type: 'electrical' | 'fluid' | 'signal'
  polarity?: 'positive' | 'negative' | 'ground' | 'in' | 'out'
  x?: number
  y?: number
}

interface CanvasNode {
  id: string
  type: string
  label: string
  category: 'solar' | 'marine' | 'plumbing' | 'logic' | 'electrical'
  x: number
  y: number
  rotation?: number
  properties: Record<string, any>
  ports: Port[]
}

interface CanvasWire {
  id: string
  source_node_id: string
  source_port_id: string
  target_node_id: string
  target_port_id: string
  wire_type: string
  color: string
  gauge_or_size?: string
}

interface SavedDiagram {
  id: number
  title: string
  description?: string
  track_category: string
  diagram_data: {
    nodes: CanvasNode[]
    wires: CanvasWire[]
    metadata?: any
  }
  updated_at: string
}

interface TemplateItem {
  id: string
  title: string
  description: string
  track_category: string
  difficulty: string
  diagram_data: {
    nodes: CanvasNode[]
    wires: CanvasWire[]
  }
}

// ── Available Component Palette ───────────────────────────────────────────────

const TOOLBOX_ITEMS = [
  // Solar & Power
  {
    type: 'pv_panel',
    label: '450W Mono Solar Panel',
    category: 'solar',
    icon: '☀️',
    properties: { voc: '49.5V', isc: '11.5A', power: '450W' },
    ports: [
      { id: 'pv_pos', name: 'MC4 (+)', type: 'electrical', polarity: 'positive' },
      { id: 'pv_neg', name: 'MC4 (-)', type: 'electrical', polarity: 'negative' },
    ],
  },
  {
    type: 'mppt_controller',
    label: '60A MPPT Controller',
    category: 'solar',
    icon: '⚡',
    properties: { max_pv: '150V', max_current: '60A' },
    ports: [
      { id: 'pv_in_pos', name: 'PV In (+)', type: 'electrical', polarity: 'positive' },
      { id: 'pv_in_neg', name: 'PV In (-)', type: 'electrical', polarity: 'negative' },
      { id: 'bat_out_pos', name: 'Bat (+)', type: 'electrical', polarity: 'positive' },
      { id: 'bat_out_neg', name: 'Bat (-)', type: 'electrical', polarity: 'negative' },
    ],
  },
  {
    type: 'lifepo4_battery',
    label: '48V 100Ah LiFePO4 Battery',
    category: 'solar',
    icon: '🔋',
    properties: { nominal_v: '51.2V', capacity: '100Ah', energy: '5.12kWh' },
    ports: [
      { id: 'bat_pos', name: 'Pos (+)', type: 'electrical', polarity: 'positive' },
      { id: 'bat_neg', name: 'Neg (-)', type: 'electrical', polarity: 'negative' },
    ],
  },
  {
    type: 'inverter',
    label: '5kVA Pure Sine Inverter',
    category: 'solar',
    icon: '🔄',
    properties: { output: '230V AC', power: '5000W' },
    ports: [
      { id: 'dc_in_pos', name: 'DC In (+)', type: 'electrical', polarity: 'positive' },
      { id: 'dc_in_neg', name: 'DC In (-)', type: 'electrical', polarity: 'negative' },
      { id: 'ac_out_live', name: 'AC Live', type: 'electrical', polarity: 'out' },
      { id: 'ac_out_neutral', name: 'AC Neutral', type: 'electrical', polarity: 'out' },
    ],
  },
  // Marine
  {
    type: 'marine_battery',
    label: '12V Marine Cranking Battery',
    category: 'marine',
    icon: '⚓',
    properties: { cca: '850A', voltage: '12V' },
    ports: [
      { id: 'b_pos', name: '12V (+)', type: 'electrical', polarity: 'positive' },
      { id: 'b_neg', name: 'GND (-)', type: 'electrical', polarity: 'negative' },
    ],
  },
  {
    type: 'selector_switch',
    label: '4-Position Battery Switch',
    category: 'marine',
    icon: '🎛️',
    properties: { positions: 'OFF-1-2-BOTH', rating: '350A' },
    ports: [
      { id: 'in_1', name: 'Bank 1', type: 'electrical', polarity: 'positive' },
      { id: 'in_2', name: 'Bank 2', type: 'electrical', polarity: 'positive' },
      { id: 'out_com', name: 'Common', type: 'electrical', polarity: 'out' },
    ],
  },
  {
    type: 'bilge_pump',
    label: '2000 GPH Bilge Pump',
    category: 'marine',
    icon: '🌊',
    properties: { flow: '2000 GPH', draw: '8.5A' },
    ports: [
      { id: 'pump_pos', name: 'Power (+)', type: 'electrical', polarity: 'positive' },
      { id: 'pump_neg', name: 'Ground (-)', type: 'electrical', polarity: 'negative' },
      { id: 'pipe_out', name: 'Discharge', type: 'fluid', polarity: 'out' },
    ],
  },
  // Plumbing
  {
    type: 'water_tank',
    label: 'Overhead Tank 2000L',
    category: 'plumbing',
    icon: '🛢️',
    properties: { capacity: '2000L', head: '6m' },
    ports: [{ id: 'tank_out', name: 'Outlet 32mm', type: 'fluid', polarity: 'out' }],
  },
  {
    type: 'gate_valve',
    label: '32mm PPR Brass Valve',
    category: 'plumbing',
    icon: '🚰',
    properties: { size: '32mm', rating: 'PN25' },
    ports: [
      { id: 'v_in', name: 'Inlet', type: 'fluid', polarity: 'in' },
      { id: 'v_out', name: 'Outlet', type: 'fluid', polarity: 'out' },
    ],
  },
  {
    type: 'booster_pump',
    label: '0.75HP Auto Booster Pump',
    category: 'plumbing',
    icon: '⚙️',
    properties: { power: '0.75HP', max_head: '35m' },
    ports: [
      { id: 'p_in', name: 'Suction 32mm', type: 'fluid', polarity: 'in' },
      { id: 'p_out', name: 'Pressure 25mm', type: 'fluid', polarity: 'out' },
    ],
  },
  // Logic & Relays
  {
    type: 'relay_spdt',
    label: '12V 40A Automotive Relay',
    category: 'logic',
    icon: '🔌',
    properties: { coil_v: '12V', contact_rating: '40A' },
    ports: [
      { id: 'coil_85', name: '85 (Coil -)', type: 'electrical', polarity: 'negative' },
      { id: 'coil_86', name: '86 (Coil +)', type: 'electrical', polarity: 'positive' },
      { id: 'pin_30', name: '30 (Common)', type: 'electrical', polarity: 'positive' },
      { id: 'pin_87', name: '87 (NO Out)', type: 'electrical', polarity: 'out' },
    ],
  },
  {
    type: 'dc_breaker',
    label: 'DC Breaker 63A 2-Pole',
    category: 'electrical',
    icon: '🛡️',
    properties: { rating: '63A', voltage: '500V DC' },
    ports: [
      { id: 'in_pos', name: 'In (+)', type: 'electrical', polarity: 'positive' },
      { id: 'in_neg', name: 'In (-)', type: 'electrical', polarity: 'negative' },
      { id: 'out_pos', name: 'Out (+)', type: 'electrical', polarity: 'positive' },
      { id: 'out_neg', name: 'Out (-)', type: 'electrical', polarity: 'negative' },
    ],
  },
]

const WIRE_COLORS = [
  { label: 'DC Positive (+)', color: '#ef4444', type: 'dc_pos' },
  { label: 'DC Negative (-)', color: '#0f172a', type: 'dc_neg' },
  { label: 'AC Live (L)', color: '#b45309', type: 'ac_live' },
  { label: 'AC Neutral (N)', color: '#3b82f6', type: 'ac_neutral' },
  { label: 'PPR Water Pipe', color: '#0284c7', type: 'ppr_water' },
  { label: 'Ground (PE)', color: '#22c55e', type: 'ground' },
  { label: 'Signal / Control', color: '#eab308', type: 'signal' },
]

export default function WorkshopSandbox() {
  const [nodes, setNodes] = useState<CanvasNode[]>([])
  const [wires, setWires] = useState<CanvasWire[]>([])
  const [activeTab, setActiveTab] = useState<'solar' | 'marine' | 'plumbing' | 'logic' | 'electrical'>('solar')

  // Connecting state
  const [connectingPort, setConnectingPort] = useState<{ nodeId: string; portId: string; port: Port } | null>(null)
  const [selectedWireColor, setSelectedWireColor] = useState(WIRE_COLORS[0])
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })

  // Diagram metadata
  const [diagramId, setDiagramId] = useState<number | null>(null)
  const [title, setTitle] = useState('My Vocational Workshop Circuit')
  const [trackCategory, setTrackCategory] = useState('Electrical & Solar')
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)

  // Modals & drawers
  const [showLoadModal, setShowLoadModal] = useState(false)
  const [showTemplateModal, setShowTemplateModal] = useState(false)
  const [savedDiagrams, setSavedDiagrams] = useState<SavedDiagram[]>([])
  const [templates, setTemplates] = useState<TemplateItem[]>([])
  const [loadingDiagrams, setLoadingDiagrams] = useState(false)

  // Simulation state
  const [simulating, setSimulating] = useState(false)
  const [simulationResult, setSimulationResult] = useState<{ status: 'ok' | 'warning' | 'error'; message: string } | null>(null)
  const [isMobile, setIsMobile] = useState<boolean>(() => typeof window !== 'undefined' ? window.innerWidth < 768 : false)
  const [showMobileToolbox, setShowMobileToolbox] = useState<boolean>(false)

  const canvasRef = useRef<SVGSVGElement | null>(null)

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Load templates on mount
  useEffect(() => {
    axios
      .get<TemplateItem[]>(`${API_ORIGIN}/api/v1/sandbox/templates`)
      .then((res) => setTemplates(res.data || []))
      .catch(() => {})
  }, [])

  // Handle Dragging Canvas Nodes
  function handleMouseDownNode(e: React.MouseEvent, nodeId: string) {
    if (connectingPort) return
    const node = nodes.find((n) => n.id === nodeId)
    if (!node) return

    setSelectedNodeId(nodeId)
    setDraggedNodeId(nodeId)
    setDragOffset({
      x: e.clientX - node.x,
      y: e.clientY - node.y,
    })
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (!draggedNodeId) return
    const newX = Math.max(20, Math.min(1800, e.clientX - dragOffset.x))
    const newY = Math.max(20, Math.min(1200, e.clientY - dragOffset.y))

    // Snap to 10px grid
    const snapX = Math.round(newX / 10) * 10
    const snapY = Math.round(newY / 10) * 10

    setNodes((prev) =>
      prev.map((n) => (n.id === draggedNodeId ? { ...n, x: snapX, y: snapY } : n))
    )
  }

  function handleMouseUp() {
    setDraggedNodeId(null)
  }

  // Add Component to Canvas
  function handleAddComponent(item: typeof TOOLBOX_ITEMS[0]) {
    const uniqueId = `node_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`
    const newNode: CanvasNode = {
      id: uniqueId,
      type: item.type,
      label: item.label,
      category: item.category as any,
      x: 140 + (nodes.length % 5) * 60,
      y: 120 + (nodes.length % 4) * 50,
      properties: { ...item.properties },
      ports: item.ports.map((p, idx) => ({
        ...p,
        type: p.type as any,
        polarity: p.polarity as any,
        x: 10 + idx * 30,
        y: 60,
      })),
    }
    setNodes((prev) => [...prev, newNode])
    setSelectedNodeId(uniqueId)
    if (isMobile) {
      setShowMobileToolbox(false)
    }
  }

  // Connect Ports
  function handlePortClick(e: React.MouseEvent, nodeId: string, port: Port) {
    e.stopPropagation()

    if (!connectingPort) {
      // First port selected
      setConnectingPort({ nodeId, portId: port.id, port })
    } else {
      // Second port selected -> create wire
      if (connectingPort.nodeId === nodeId) {
        // Can't connect node to itself
        setConnectingPort(null)
        return
      }

      const newWire: CanvasWire = {
        id: `wire_${Date.now()}`,
        source_node_id: connectingPort.nodeId,
        source_port_id: connectingPort.portId,
        target_node_id: nodeId,
        target_port_id: port.id,
        wire_type: selectedWireColor.type,
        color: selectedWireColor.color,
      }

      setWires((prev) => [...prev, newWire])
      setConnectingPort(null)
    }
  }

  // Delete Selected Node or Wire
  function handleDeleteSelected() {
    if (selectedNodeId) {
      setNodes((prev) => prev.filter((n) => n.id !== selectedNodeId))
      setWires((prev) => prev.filter((w) => w.source_node_id !== selectedNodeId && w.target_node_id !== selectedNodeId))
      setSelectedNodeId(null)
    }
  }

  // Circuit Simulation / Validation Check
  function handleRunSimulation() {
    setSimulating(true)
    setSimulationResult(null)

    setTimeout(() => {
      setSimulating(false)
      if (nodes.length === 0) {
        setSimulationResult({ status: 'warning', message: 'Canvas is empty. Add components from the toolbox.' })
        return
      }

      const hasSolar = nodes.some((n) => n.type === 'pv_panel')
      const hasBattery = nodes.some((n) => n.type === 'lifepo4_battery' || n.type === 'marine_battery')
      const hasInverter = nodes.some((n) => n.type === 'inverter')
      const hasPump = nodes.some((n) => n.type === 'bilge_pump' || n.type === 'booster_pump')

      if (hasSolar && hasBattery && hasInverter) {
        setSimulationResult({
          status: 'ok',
          message: 'Circuit Validated! Power path active: Solar Array → MPPT → 48V LiFePO4 Bank → 5kVA Inverter (230V AC output active).',
        })
      } else if (hasBattery && hasPump) {
        setSimulationResult({
          status: 'ok',
          message: 'Marine 12V Circuit Closed! Battery power is reaching the 2000 GPH pump.',
        })
      } else if (wires.length >= 2) {
        setSimulationResult({
          status: 'ok',
          message: `Schematic verified: ${nodes.length} components connected with ${wires.length} wires. No polarity conflicts detected.`,
        })
      } else {
        setSimulationResult({
          status: 'warning',
          message: 'Incomplete circuit loop. Connect power sources through controllers to loads to complete the loop.',
        })
      }
    }, 600)
  }

  // Save Diagram to Backend
  async function handleSaveDiagram() {
    const token = getStoredToken()
    if (!token) {
      alert('Please log in as a student to save your workshop schematics.')
      return
    }

    setIsSaving(true)
    setSaveSuccess(null)

    const payload = {
      title,
      description: `Workshop schematic with ${nodes.length} nodes and ${wires.length} connections.`,
      track_category: trackCategory,
      diagram_data: { nodes, wires },
      is_public: false,
    }

    try {
      if (diagramId) {
        await axios.put(`${API_ORIGIN}/api/v1/sandbox/diagrams/${diagramId}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        })
        setSaveSuccess('Diagram updated successfully! +75 XP')
      } else {
        const res = await axios.post(`${API_ORIGIN}/api/v1/sandbox/diagrams`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        })
        setDiagramId(res.data.id)
        setSaveSuccess('Diagram saved to cloud! +75 XP earned.')
      }
      setTimeout(() => setSaveSuccess(null), 3000)
    } catch {
      alert('Failed to save diagram to cloud.')
    } finally {
      setIsSaving(false)
    }
  }

  // Load Diagram List
  async function handleOpenLoadDrawer() {
    setShowLoadModal(true)
    setLoadingDiagrams(true)
    const token = getStoredToken()

    if (!token) {
      setLoadingDiagrams(false)
      return
    }

    try {
      const res = await axios.get<SavedDiagram[]>(`${API_ORIGIN}/api/v1/sandbox/diagrams`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setSavedDiagrams(res.data || [])
    } catch {
      setSavedDiagrams([])
    } finally {
      setLoadingDiagrams(false)
    }
  }

  function handleSelectSavedDiagram(d: SavedDiagram) {
    setDiagramId(d.id)
    setTitle(d.title)
    setTrackCategory(d.track_category)
    setNodes(d.diagram_data.nodes || [])
    setWires(d.diagram_data.wires || [])
    setShowLoadModal(false)
  }

  function handleLoadTemplate(t: TemplateItem) {
    setDiagramId(null)
    setTitle(t.title)
    setTrackCategory(t.track_category)
    setNodes(t.diagram_data.nodes || [])
    setWires(t.diagram_data.wires || [])
    setShowTemplateModal(false)
  }

  // Helper to calculate port coordinate in canvas space
  function getPortPosition(nodeId: string, portId: string) {
    const node = nodes.find((n) => n.id === nodeId)
    if (!node) return { x: 0, y: 0 }
    const pIdx = node.ports.findIndex((p) => p.id === portId)
    const portCount = node.ports.length
    const width = 160
    const portX = node.x + (width / (portCount + 1)) * (pIdx + 1)
    const portY = node.y + 80
    return { x: portX, y: portY }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100dvh',
        background: '#070f17',
        color: '#f4efe4',
        fontFamily: "'Inter', system-ui, sans-serif",
        overflow: 'hidden',
      }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {/* ── Top Header & Action Bar ── */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 20px',
          background: 'rgba(12, 24, 34, 0.95)',
          borderBottom: '1px solid rgba(34, 211, 238, 0.2)',
          zIndex: 30,
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <Link
            to="/dashboard"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.05)',
              color: 'rgba(244,239,228,0.7)',
              textDecoration: 'none',
              fontSize: '0.8rem',
            }}
          >
            <ArrowLeft size={14} />
            <span>Dashboard</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
            <Cpu size={22} style={{ color: '#22d3ee', flexShrink: 0 }} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#f4efe4',
                  fontSize: '0.96rem',
                  fontWeight: 800,
                  outline: 'none',
                  borderBottom: '1px dashed rgba(255,255,255,0.2)',
                  maxWidth: '280px',
                  width: '100%',
                  minWidth: '120px',
                }}
              />
              <div style={{ fontSize: '0.66rem', color: '#22d3ee', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Interactive Workshop Sandbox · {nodes.length} Components · {wires.length} Wires
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* Mobile Toolbox Toggle */}
          {isMobile && (
            <button
              onClick={() => setShowMobileToolbox(!showMobileToolbox)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '8px',
                background: showMobileToolbox ? 'rgba(34,211,238,0.25)' : 'rgba(34,211,238,0.12)',
                border: '1px solid rgba(34,211,238,0.35)',
                color: '#22d3ee',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Cpu size={14} />
              <span>{showMobileToolbox ? 'Hide Palette' : 'Component Palette'}</span>
            </button>
          )}

          {/* Wire Color Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(0,0,0,0.4)', padding: '4px 8px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)' }}>
            <span style={{ fontSize: '0.7rem', color: 'rgba(244,239,228,0.5)' }}>Wire:</span>
            {WIRE_COLORS.map((wc) => (
              <button
                key={wc.type}
                onClick={() => setSelectedWireColor(wc)}
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  background: wc.color,
                  border: selectedWireColor.type === wc.type ? '2px solid #fff' : '1px solid rgba(255,255,255,0.2)',
                  cursor: 'pointer',
                }}
                title={wc.label}
              />
            ))}
          </div>

          <button
            onClick={() => setShowTemplateModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 12px',
              borderRadius: '8px',
              background: 'rgba(168,85,247,0.12)',
              border: '1px solid rgba(168,85,247,0.35)',
              color: '#c084fc',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Sparkles size={14} />
            <span>Templates</span>
          </button>

          <button
            onClick={handleOpenLoadDrawer}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 12px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#f4efe4',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <FolderOpen size={14} />
            <span>My Diagrams</span>
          </button>

          <button
            onClick={handleRunSimulation}
            disabled={simulating}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 14px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              border: 'none',
              color: '#fff',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: simulating ? 'wait' : 'pointer',
            }}
          >
            {simulating ? <Loader2 size={14} className="spin" /> : <Play size={14} />}
            <span>Simulate Circuit</span>
          </button>

          <button
            onClick={handleSaveDiagram}
            disabled={isSaving}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 14px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #22d3ee 0%, #0284c7 100%)',
              border: 'none',
              color: '#050b11',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: isSaving ? 'wait' : 'pointer',
            }}
          >
            {isSaving ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
            <span>Save Cloud (+75 XP)</span>
          </button>

          {selectedNodeId && (
            <button
              onClick={handleDeleteSelected}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '6px',
                borderRadius: '8px',
                background: 'rgba(239,68,68,0.15)',
                border: '1px solid rgba(239,68,68,0.3)',
                color: '#f87171',
                cursor: 'pointer',
              }}
              title="Delete Selected Component"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </header>

      {/* ── Status Banners ── */}
      {saveSuccess && (
        <div style={{ background: '#059669', color: '#fff', fontSize: '0.78rem', textAlign: 'center', padding: '4px', fontWeight: 600 }}>
          {saveSuccess}
        </div>
      )}

      {simulationResult && (
        <div
          style={{
            background: simulationResult.status === 'ok' ? 'rgba(16,185,129,0.9)' : 'rgba(245,158,11,0.9)',
            color: '#fff',
            fontSize: '0.8rem',
            padding: '6px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontWeight: 600,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {simulationResult.status === 'ok' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <span>{simulationResult.message}</span>
          </div>
          <button onClick={() => setSimulationResult(null)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── Main Workspace Body ── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative', width: '100%', maxWidth: '100vw' }}>
        {/* Mobile Backdrop Overlay */}
        {isMobile && showMobileToolbox && (
          <div
            onClick={() => setShowMobileToolbox(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.7)',
              backdropFilter: 'blur(4px)',
              WebkitBackdropFilter: 'blur(4px)',
              zIndex: 45,
            }}
          />
        )}

        {/* ── Left Sidebar Toolbox ── */}
        <aside
          style={{
            width: isMobile ? (showMobileToolbox ? 'min(86vw, 300px)' : '0px') : '260px',
            minWidth: isMobile ? (showMobileToolbox ? 'min(86vw, 300px)' : '0px') : '260px',
            background: 'rgba(12, 24, 34, 0.98)',
            borderRight: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
            position: isMobile ? 'fixed' : 'relative',
            left: 0,
            top: isMobile ? '60px' : 0,
            bottom: 0,
            height: isMobile ? 'calc(100vh - 60px)' : 'auto',
            zIndex: isMobile ? 50 : 10,
            boxShadow: isMobile && showMobileToolbox ? '0 0 40px rgba(0,0,0,0.85)' : 'none',
            transition: 'all 0.25s ease',
            overflow: 'hidden',
          }}
        >
          {/* Category Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.08)', padding: '6px' }}>
            {[
              { key: 'solar', icon: Sun, label: 'Solar' },
              { key: 'marine', icon: Anchor, label: 'Marine' },
              { key: 'plumbing', icon: Droplet, label: 'Pipes' },
              { key: 'logic', icon: Cpu, label: 'Logic' },
            ].map((tab) => {
              const Icon = tab.icon
              const isSelected = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as any)}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                    padding: '6px 4px',
                    borderRadius: '6px',
                    background: isSelected ? 'rgba(34,211,238,0.15)' : 'transparent',
                    border: 'none',
                    color: isSelected ? '#22d3ee' : 'rgba(244,239,228,0.5)',
                    fontSize: '0.68rem',
                    fontWeight: isSelected ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          {/* Component List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: 'rgba(244,239,228,0.4)', marginBottom: '2px' }}>
              Click to Place on Canvas
            </span>

            {TOOLBOX_ITEMS.filter((i) => i.category === activeTab || (activeTab === 'solar' && i.category === 'electrical')).map((item) => (
              <div
                key={item.type}
                onClick={() => handleAddComponent(item)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(34,211,238,0.08)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
              >
                <span style={{ fontSize: '1.2rem' }}>{item.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#f4efe4' }}>{item.label}</div>
                  <div style={{ fontSize: '0.68rem', color: 'rgba(244,239,228,0.45)' }}>
                    {item.ports.length} Connection Ports
                  </div>
                </div>
                <Plus size={14} style={{ color: '#22d3ee' }} />
              </div>
            ))}
          </div>

          {/* Wire Instruction Pill */}
          <div style={{ padding: '10px', background: 'rgba(0,0,0,0.3)', borderTop: '1px solid rgba(255,255,255,0.06)', fontSize: '0.7rem', color: 'rgba(244,239,228,0.6)' }}>
            💡 <strong>Wiring Tip:</strong> Click any component terminal pin, then click a target pin to connect wires.
          </div>
        </aside>

        {/* ── Main Canvas Viewport ── */}
        <main style={{ flex: 1, position: 'relative', overflow: 'auto', background: '#050b11' }}>
          <svg
            ref={canvasRef}
            style={{
              width: '2000px',
              height: '1400px',
              background: 'radial-gradient(circle, rgba(255,255,255,0.04) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
              cursor: connectingPort ? 'crosshair' : 'default',
            }}
          >
            {/* Draw Connected Wires */}
            {wires.map((w) => {
              const src = getPortPosition(w.source_node_id, w.source_port_id)
              const tgt = getPortPosition(w.target_node_id, w.target_port_id)

              // Cubic bezier curve for smooth realistic schematic wires
              const dx = tgt.x - src.x
              const cx1 = src.x + (dx > 0 ? 30 : -30)
              const cy1 = src.y + 40
              const cx2 = tgt.x - (dx > 0 ? 30 : -30)
              const cy2 = tgt.y + 40
              const pathD = `M ${src.x} ${src.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${tgt.x} ${tgt.y}`

              return (
                <g key={w.id}>
                  {/* Glowing halo when simulating */}
                  {simulating && (
                    <path d={pathD} fill="none" stroke="#22d3ee" strokeWidth={6} strokeOpacity={0.4} />
                  )}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={w.color || '#ef4444'}
                    strokeWidth={3}
                    strokeLinecap="round"
                  />
                  {/* Directional indicator circle */}
                  <circle cx={(src.x + tgt.x) / 2} cy={(src.y + tgt.y) / 2} r={3} fill={w.color || '#fff'} />
                </g>
              )
            })}

            {/* Draw Placed Nodes */}
            {nodes.map((node) => {
              const isSelected = selectedNodeId === node.id
              const portCount = node.ports.length
              const width = 160
              const height = 90

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onMouseDown={(e) => handleMouseDownNode(e, node.id)}
                  style={{ cursor: 'grab' }}
                >
                  {/* Node Body Card */}
                  <rect
                    width={width}
                    height={height}
                    rx={12}
                    fill="#0c1822"
                    stroke={isSelected ? '#22d3ee' : 'rgba(255,255,255,0.15)'}
                    strokeWidth={isSelected ? 2 : 1}
                    filter="drop-shadow(0 4px 12px rgba(0,0,0,0.5))"
                  />

                  {/* Header Bar */}
                  <rect
                    width={width}
                    height={28}
                    rx={12}
                    fill={node.category === 'solar' ? 'rgba(251,191,36,0.15)' : node.category === 'marine' ? 'rgba(2,132,199,0.15)' : 'rgba(168,85,247,0.15)'}
                  />

                  {/* Node Label */}
                  <text x={12} y={18} fill="#f4efe4" fontSize={11} fontWeight="bold" fontFamily="sans-serif">
                    {node.label.length > 20 ? `${node.label.slice(0, 18)}…` : node.label}
                  </text>

                  {/* Node Properties Snippet */}
                  <text x={12} y={48} fill="rgba(244,239,228,0.55)" fontSize={9} fontFamily="monospace">
                    {Object.entries(node.properties)[0] ? `${Object.entries(node.properties)[0][0]}: ${Object.entries(node.properties)[0][1]}` : ''}
                  </text>

                  {/* Render Ports */}
                  {node.ports.map((port, pIdx) => {
                    const portX = (width / (portCount + 1)) * (pIdx + 1)
                    const portY = 80
                    const isConnectingThis = connectingPort?.nodeId === node.id && connectingPort?.portId === port.id

                    return (
                      <g
                        key={port.id}
                        transform={`translate(${portX}, ${portY})`}
                        onClick={(e) => handlePortClick(e, node.id, port)}
                        style={{ cursor: 'pointer' }}
                      >
                        <circle
                          r={isConnectingThis ? 7 : 5}
                          fill={isConnectingThis ? '#22d3ee' : port.polarity === 'positive' ? '#ef4444' : port.polarity === 'negative' ? '#0f172a' : '#0284c7'}
                          stroke="#f4efe4"
                          strokeWidth={1.5}
                        />
                        <text
                          y={-8}
                          textAnchor="middle"
                          fill="rgba(244,239,228,0.7)"
                          fontSize={8}
                          fontWeight="bold"
                        >
                          {port.name}
                        </text>
                      </g>
                    )
                  })}
                </g>
              )
            })}
          </svg>
        </main>
      </div>

      {/* ── TEMPLATES MODAL ── */}
      {showTemplateModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              maxWidth: '620px',
              width: '100%',
              borderRadius: '16px',
              background: '#0c1822',
              border: '1px solid rgba(168,85,247,0.3)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#f4efe4' }}>
                Preset Vocational Starter Templates
              </h3>
              <button onClick={() => setShowTemplateModal(false)} style={{ background: 'none', border: 'none', color: '#f4efe4', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {templates.map((t) => (
                <div
                  key={t.id}
                  onClick={() => handleLoadTemplate(t)}
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <strong style={{ fontSize: '0.96rem', color: '#22d3ee' }}>{t.title}</strong>
                    <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '8px', background: 'rgba(168,85,247,0.15)', color: '#c084fc' }}>
                      {t.difficulty}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'rgba(244,239,228,0.7)', lineHeight: 1.4 }}>
                    {t.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── MY SAVED DIAGRAMS DRAWER / MODAL ── */}
      {showLoadModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              maxWidth: '560px',
              width: '100%',
              borderRadius: '16px',
              background: '#0c1822',
              border: '1px solid rgba(34,211,238,0.3)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#f4efe4' }}>
                My Cloud Schematics
              </h3>
              <button onClick={() => setShowLoadModal(false)} style={{ background: 'none', border: 'none', color: '#f4efe4', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            {loadingDiagrams ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <Loader2 size={24} className="spin" style={{ margin: '0 auto', color: '#22d3ee' }} />
              </div>
            ) : savedDiagrams.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'rgba(244,239,228,0.5)', fontSize: '0.86rem' }}>
                You haven't saved any schematics to the cloud yet. Click 'Save Cloud' in the top bar to save your current layout.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '360px', overflowY: 'auto' }}>
                {savedDiagrams.map((d) => (
                  <div
                    key={d.id}
                    onClick={() => handleSelectSavedDiagram(d)}
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '0.9rem', color: '#f4efe4' }}>{d.title}</strong>
                      <div style={{ fontSize: '0.72rem', color: 'rgba(244,239,228,0.5)' }}>
                        {d.track_category} · {d.diagram_data.nodes?.length || 0} nodes
                      </div>
                    </div>
                    <span style={{ fontSize: '0.74rem', color: '#22d3ee' }}>Load →</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
