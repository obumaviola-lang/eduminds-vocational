"""
app/schemas_sandbox.py

Pydantic schemas for the Interactive Workshop Sandbox:
- Visual circuit/schematic nodes, ports, and wires
- Diagram save, load, template, and export payloads
"""

from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class DiagramNodePort(BaseModel):
    id: str
    name: str
    type: str = "electrical"  # electrical, fluid, signal, mechanical
    polarity: Optional[str] = None  # positive, negative, ground, in, out
    x: float = 0.0
    y: float = 0.0


class DiagramNode(BaseModel):
    id: str
    type: str  # e.g. "pv_panel", "mppt_controller", "lifepo4_battery", "inverter", "bilge_pump", "ppr_pipe"
    label: str
    category: str = "solar"  # solar, marine, plumbing, logic, electrical
    x: float
    y: float
    rotation: float = 0.0
    properties: Dict[str, Any] = Field(default_factory=dict)  # voltage, wattage, amp_rating, pipe_diameter
    ports: List[DiagramNodePort] = Field(default_factory=list)


class DiagramWire(BaseModel):
    id: str
    source_node_id: str
    source_port_id: str
    target_node_id: str
    target_port_id: str
    wire_type: str = "dc_pos"  # dc_pos, dc_neg, ac_live, ac_neutral, ground, ppr_water, signal
    color: str = "#ef4444"
    gauge_or_size: Optional[str] = "4mm²"


class DiagramData(BaseModel):
    nodes: List[DiagramNode] = Field(default_factory=list)
    wires: List[DiagramWire] = Field(default_factory=list)
    metadata: Dict[str, Any] = Field(default_factory=dict)
    simulation_state: Optional[Dict[str, Any]] = None


class WorkshopDiagramCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = None
    track_category: str = Field("Electrical & Solar", max_length=100)
    diagram_data: DiagramData
    thumbnail_url: Optional[str] = None
    is_public: bool = False


class WorkshopDiagramUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=200)
    description: Optional[str] = None
    track_category: Optional[str] = None
    diagram_data: Optional[DiagramData] = None
    thumbnail_url: Optional[str] = None
    is_public: Optional[bool] = None


class WorkshopDiagramOut(BaseModel):
    id: int
    user_id: int
    creator_name: Optional[str] = None
    title: str
    description: Optional[str] = None
    track_category: str
    diagram_data: Dict[str, Any]
    thumbnail_url: Optional[str] = None
    is_public: bool
    created_at: datetime
    updated_at: datetime


class DiagramTemplateOut(BaseModel):
    id: str
    title: str
    description: str
    track_category: str
    difficulty: str = "Beginner"  # Beginner, Intermediate, Advanced
    diagram_data: Dict[str, Any]
