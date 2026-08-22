"""
app/routers/sandbox.py

Interactive Workshop Sandbox Endpoints:
- Visual circuit, wiring, plumbing, and logic diagram persistence (CRUD)
- Preset vocational design templates for Solar, Marine, Plumbing, and Relays
- Automatic XP integration on diagram creation
"""

import json
import logging
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models, database, auth_utils
from app.schemas_sandbox import (
    WorkshopDiagramCreate,
    WorkshopDiagramUpdate,
    WorkshopDiagramOut,
    DiagramTemplateOut,
)
from app.services.gamification_service import award_xp

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/sandbox", tags=["Workshop Sandbox"])

# Preset Vocational Starter Templates
PRESET_TEMPLATES: List[Dict[str, Any]] = [
    {
        "id": "solar_offgrid_5kva",
        "title": "Off-Grid Solar PV & Lithium Storage System (5kVA)",
        "description": "Standard residential and workshop solar installation in the Niger Delta: 4x 450W Mono PV panels in 2S2P, 60A MPPT controller, 48V 100Ah LiFePO4 battery bank, 5kVA pure sine inverter, and DC/AC breakers.",
        "track_category": "Electrical & Solar",
        "difficulty": "Intermediate",
        "diagram_data": {
            "nodes": [
                {
                    "id": "pv_array",
                    "type": "pv_panel",
                    "label": "4x 450W Mono PV String",
                    "category": "solar",
                    "x": 100,
                    "y": 120,
                    "properties": {"voc": "98V", "isc": "19.8A", "power": "1800W"},
                    "ports": [
                        {"id": "pv_pos", "name": "PV+", "type": "electrical", "polarity": "positive"},
                        {"id": "pv_neg", "name": "PV-", "type": "electrical", "polarity": "negative"},
                    ],
                },
                {
                    "id": "dc_isolator",
                    "type": "breaker",
                    "label": "DC Isolator 600V 32A",
                    "category": "electrical",
                    "x": 280,
                    "y": 120,
                    "properties": {"rating": "32A", "voltage": "600V DC"},
                    "ports": [
                        {"id": "in_pos", "name": "In+", "type": "electrical", "polarity": "positive"},
                        {"id": "in_neg", "name": "In-", "type": "electrical", "polarity": "negative"},
                        {"id": "out_pos", "name": "Out+", "type": "electrical", "polarity": "positive"},
                        {"id": "out_neg", "name": "Out-", "type": "electrical", "polarity": "negative"},
                    ],
                },
                {
                    "id": "mppt",
                    "type": "mppt_controller",
                    "label": "60A MPPT Charge Controller",
                    "category": "solar",
                    "x": 480,
                    "y": 120,
                    "properties": {"max_pv": "150V", "charge_current": "60A"},
                    "ports": [
                        {"id": "pv_in_pos", "name": "PV In+", "type": "electrical", "polarity": "positive"},
                        {"id": "pv_in_neg", "name": "PV In-", "type": "electrical", "polarity": "negative"},
                        {"id": "bat_out_pos", "name": "Bat Out+", "type": "electrical", "polarity": "positive"},
                        {"id": "bat_out_neg", "name": "Bat Out-", "type": "electrical", "polarity": "negative"},
                    ],
                },
                {
                    "id": "battery_bank",
                    "type": "lifepo4_battery",
                    "label": "48V 100Ah LiFePO4 (5.12kWh)",
                    "category": "solar",
                    "x": 480,
                    "y": 320,
                    "properties": {"nominal_voltage": "51.2V", "capacity": "100Ah", "bms": "100A"},
                    "ports": [
                        {"id": "bat_pos", "name": "B+", "type": "electrical", "polarity": "positive"},
                        {"id": "bat_neg", "name": "B-", "type": "electrical", "polarity": "negative"},
                    ],
                },
                {
                    "id": "inverter",
                    "type": "inverter",
                    "label": "5kVA Pure Sine Hybrid Inverter",
                    "category": "solar",
                    "x": 720,
                    "y": 220,
                    "properties": {"output": "230V AC", "surge": "10kVA", "freq": "50Hz"},
                    "ports": [
                        {"id": "dc_in_pos", "name": "DC In+", "type": "electrical", "polarity": "positive"},
                        {"id": "dc_in_neg", "name": "DC In-", "type": "electrical", "polarity": "negative"},
                        {"id": "ac_out_live", "name": "AC L", "type": "electrical", "polarity": "out"},
                        {"id": "ac_out_neutral", "name": "AC N", "type": "electrical", "polarity": "out"},
                    ],
                },
            ],
            "wires": [
                {"id": "w1", "source_node_id": "pv_array", "source_port_id": "pv_pos", "target_node_id": "dc_isolator", "target_port_id": "in_pos", "wire_type": "dc_pos", "color": "#ef4444"},
                {"id": "w2", "source_node_id": "pv_array", "source_port_id": "pv_neg", "target_node_id": "dc_isolator", "target_port_id": "in_neg", "wire_type": "dc_neg", "color": "#0f172a"},
                {"id": "w3", "source_node_id": "dc_isolator", "source_port_id": "out_pos", "target_node_id": "mppt", "target_port_id": "pv_in_pos", "wire_type": "dc_pos", "color": "#ef4444"},
                {"id": "w4", "source_node_id": "dc_isolator", "source_port_id": "out_neg", "target_node_id": "mppt", "target_port_id": "pv_in_neg", "wire_type": "dc_neg", "color": "#0f172a"},
                {"id": "w5", "source_node_id": "mppt", "source_port_id": "bat_out_pos", "target_node_id": "battery_bank", "target_port_id": "bat_pos", "wire_type": "dc_pos", "color": "#ef4444"},
                {"id": "w6", "source_node_id": "mppt", "source_port_id": "bat_out_neg", "target_node_id": "battery_bank", "target_port_id": "bat_neg", "wire_type": "dc_neg", "color": "#0f172a"},
                {"id": "w7", "source_node_id": "battery_bank", "source_port_id": "bat_pos", "target_node_id": "inverter", "target_port_id": "dc_in_pos", "wire_type": "dc_pos", "color": "#ef4444"},
                {"id": "w8", "source_node_id": "battery_bank", "source_port_id": "bat_neg", "target_node_id": "inverter", "target_port_id": "dc_in_neg", "wire_type": "dc_neg", "color": "#0f172a"},
            ],
            "metadata": {"template": True, "tested": True},
        },
    },
    {
        "id": "marine_dual_battery",
        "title": "Marine Dual-Battery Isolator & Bilge Pump System",
        "description": "Commercial speedboat and passenger boat electrical layout: Dual 12V 100Ah marine cranking/house batteries, 4-position selector switch (OFF/1/2/BOTH), automatic float switch, and heavy-duty 2000 GPH bilge pump.",
        "track_category": "Marine & Mechanics",
        "difficulty": "Intermediate",
        "diagram_data": {
            "nodes": [
                {
                    "id": "bat_start",
                    "type": "marine_battery",
                    "label": "Battery 1 (Starting)",
                    "category": "marine",
                    "x": 100,
                    "y": 140,
                    "properties": {"cca": "850A", "voltage": "12V"},
                    "ports": [
                        {"id": "b1_pos", "name": "B1+", "type": "electrical", "polarity": "positive"},
                        {"id": "b1_neg", "name": "B1-", "type": "electrical", "polarity": "negative"},
                    ],
                },
                {
                    "id": "bat_house",
                    "type": "marine_battery",
                    "label": "Battery 2 (House / Aux)",
                    "category": "marine",
                    "x": 100,
                    "y": 300,
                    "properties": {"capacity": "110Ah", "voltage": "12V"},
                    "ports": [
                        {"id": "b2_pos", "name": "B2+", "type": "electrical", "polarity": "positive"},
                        {"id": "b2_neg", "name": "B2-", "type": "electrical", "polarity": "negative"},
                    ],
                },
                {
                    "id": "switch_selector",
                    "type": "selector_switch",
                    "label": "4-Way Battery Switch",
                    "category": "marine",
                    "x": 340,
                    "y": 200,
                    "properties": {"positions": "OFF-1-2-BOTH", "rating": "350A Cont."},
                    "ports": [
                        {"id": "sw_in_1", "name": "Bank 1 In", "type": "electrical", "polarity": "positive"},
                        {"id": "sw_in_2", "name": "Bank 2 In", "type": "electrical", "polarity": "positive"},
                        {"id": "sw_com", "name": "Common Out", "type": "electrical", "polarity": "positive"},
                    ],
                },
                {
                    "id": "bilge_pump",
                    "type": "bilge_pump",
                    "label": "2000 GPH Submersible Bilge Pump",
                    "category": "marine",
                    "x": 620,
                    "y": 220,
                    "properties": {"flow_rate": "2000 GPH", "draw": "8.5A"},
                    "ports": [
                        {"id": "bp_pos", "name": "Pump+", "type": "electrical", "polarity": "positive"},
                        {"id": "bp_neg", "name": "Pump-", "type": "electrical", "polarity": "negative"},
                        {"id": "bp_out_pipe", "name": "Discharge 28mm", "type": "fluid", "polarity": "out"},
                    ],
                },
            ],
            "wires": [
                {"id": "mw1", "source_node_id": "bat_start", "source_port_id": "b1_pos", "target_node_id": "switch_selector", "target_port_id": "sw_in_1", "wire_type": "dc_pos", "color": "#ef4444"},
                {"id": "mw2", "source_node_id": "bat_house", "source_port_id": "b2_pos", "target_node_id": "switch_selector", "target_port_id": "sw_in_2", "wire_type": "dc_pos", "color": "#ef4444"},
                {"id": "mw3", "source_node_id": "switch_selector", "source_port_id": "sw_com", "target_node_id": "bilge_pump", "target_port_id": "bp_pos", "wire_type": "dc_pos", "color": "#ef4444"},
            ],
            "metadata": {"template": True, "tested": True},
        },
    },
    {
        "id": "ppr_loop",
        "title": "PPR Polyfusion Domestic Water Distribution Loop",
        "description": "Standard PPR hot and cold pressurized plumbing layout with check valve, pressure regulator, manifold, and fixture drops.",
        "track_category": "Plumbing & Construction",
        "difficulty": "Beginner",
        "diagram_data": {
            "nodes": [
                {
                    "id": "water_tank",
                    "type": "water_tank",
                    "label": "Overhead Storage Tank (2000L)",
                    "category": "plumbing",
                    "x": 100,
                    "y": 160,
                    "properties": {"capacity": "2000L", "height": "6m"},
                    "ports": [{"id": "tank_out", "name": "Outlet 32mm", "type": "fluid", "polarity": "out"}],
                },
                {
                    "id": "gate_valve",
                    "type": "valve",
                    "label": "32mm PPR Brass Gate Valve",
                    "category": "plumbing",
                    "x": 300,
                    "y": 160,
                    "properties": {"type": "isolation", "size": "32mm"},
                    "ports": [
                        {"id": "v_in", "name": "In 32mm", "type": "fluid", "polarity": "in"},
                        {"id": "v_out", "name": "Out 32mm", "type": "fluid", "polarity": "out"},
                    ],
                },
                {
                    "id": "booster_pump",
                    "type": "pump",
                    "label": "0.75HP Automatic Booster Pump",
                    "category": "plumbing",
                    "x": 500,
                    "y": 160,
                    "properties": {"power": "0.75HP", "max_head": "35m", "flow": "50L/min"},
                    "ports": [
                        {"id": "p_in", "name": "Suction 32mm", "type": "fluid", "polarity": "in"},
                        {"id": "p_out", "name": "Discharge 25mm", "type": "fluid", "polarity": "out"},
                    ],
                },
            ],
            "wires": [
                {"id": "pw1", "source_node_id": "water_tank", "source_port_id": "tank_out", "target_node_id": "gate_valve", "target_port_id": "v_in", "wire_type": "ppr_water", "color": "#0284c7"},
                {"id": "pw2", "source_node_id": "gate_valve", "source_port_id": "v_out", "target_node_id": "booster_pump", "target_port_id": "p_in", "wire_type": "ppr_water", "color": "#0284c7"},
            ],
            "metadata": {"template": True, "tested": True},
        },
    },
]


@router.get(
    "/templates",
    response_model=List[DiagramTemplateOut],
    summary="Get preset vocational design templates",
)
def get_diagram_templates():
    """Returns curated starter schematic templates for students to load into the canvas."""
    return [
        DiagramTemplateOut(
            id=t["id"],
            title=t["title"],
            description=t["description"],
            track_category=t["track_category"],
            difficulty=t.get("difficulty", "Beginner"),
            diagram_data=t["diagram_data"],
        )
        for t in PRESET_TEMPLATES
    ]


@router.post(
    "/diagrams",
    response_model=WorkshopDiagramOut,
    status_code=status.HTTP_201_CREATED,
    summary="Save a new schematic/circuit diagram",
)
def create_diagram(
    payload: WorkshopDiagramCreate,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Saves a student's drag-and-drop schematic and awards gamification XP."""
    diagram = models.WorkshopDiagram(
        user_id=current_user.id,
        title=payload.title,
        description=payload.description,
        track_category=payload.track_category,
        diagram_data=payload.diagram_data.model_dump(),
        thumbnail_url=payload.thumbnail_url,
        is_public=payload.is_public,
    )
    db.add(diagram)
    db.commit()
    db.refresh(diagram)

    # Award Gamification XP for creating a diagram
    award_xp(
        db=db,
        user=current_user,
        activity_type="diagram_saved",
        description=f"Designed '{diagram.title}' in the Workshop Sandbox",
    )

    creator_name = getattr(current_user, "full_name", None) or current_user.username

    return WorkshopDiagramOut(
        id=diagram.id,
        user_id=diagram.user_id,
        creator_name=creator_name,
        title=diagram.title,
        description=diagram.description,
        track_category=diagram.track_category,
        diagram_data=diagram.diagram_data,
        thumbnail_url=diagram.thumbnail_url,
        is_public=diagram.is_public,
        created_at=diagram.created_at,
        updated_at=diagram.updated_at,
    )


@router.get(
    "/diagrams",
    response_model=List[WorkshopDiagramOut],
    summary="List student's saved diagrams",
)
def list_diagrams(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Retrieves all diagrams created by the current student."""
    diagrams = (
        db.query(models.WorkshopDiagram)
        .filter(models.WorkshopDiagram.user_id == current_user.id)
        .order_by(models.WorkshopDiagram.updated_at.desc())
        .all()
    )

    creator_name = getattr(current_user, "full_name", None) or current_user.username

    return [
        WorkshopDiagramOut(
            id=d.id,
            user_id=d.user_id,
            creator_name=creator_name,
            title=d.title,
            description=d.description,
            track_category=d.track_category,
            diagram_data=d.diagram_data,
            thumbnail_url=d.thumbnail_url,
            is_public=d.is_public,
            created_at=d.created_at,
            updated_at=d.updated_at,
        )
        for d in diagrams
    ]


@router.get(
    "/diagrams/{diagram_id}",
    response_model=WorkshopDiagramOut,
    summary="Load a specific diagram by ID",
)
def get_diagram(
    diagram_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Loads a specific diagram owned by the student or marked as public."""
    diagram = db.query(models.WorkshopDiagram).filter(models.WorkshopDiagram.id == diagram_id).first()
    if not diagram:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Diagram with ID {diagram_id} not found.",
        )

    if diagram.user_id != current_user.id and not diagram.is_public:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this private diagram.",
        )

    creator = db.query(models.User).filter(models.User.id == diagram.user_id).first()
    creator_name = getattr(creator, "full_name", None) or (creator.username if creator else "Student")

    return WorkshopDiagramOut(
        id=diagram.id,
        user_id=diagram.user_id,
        creator_name=creator_name,
        title=diagram.title,
        description=diagram.description,
        track_category=diagram.track_category,
        diagram_data=diagram.diagram_data,
        thumbnail_url=diagram.thumbnail_url,
        is_public=diagram.is_public,
        created_at=diagram.created_at,
        updated_at=diagram.updated_at,
    )


@router.put(
    "/diagrams/{diagram_id}",
    response_model=WorkshopDiagramOut,
    summary="Update a saved diagram",
)
def update_diagram(
    diagram_id: int,
    payload: WorkshopDiagramUpdate,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Updates an existing diagram owned by the student."""
    diagram = db.query(models.WorkshopDiagram).filter(models.WorkshopDiagram.id == diagram_id).first()
    if not diagram:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Diagram with ID {diagram_id} not found.",
        )

    if diagram.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit your own diagrams.",
        )

    if payload.title is not None:
        diagram.title = payload.title
    if payload.description is not None:
        diagram.description = payload.description
    if payload.track_category is not None:
        diagram.track_category = payload.track_category
    if payload.diagram_data is not None:
        diagram.diagram_data = payload.diagram_data.model_dump()
    if payload.thumbnail_url is not None:
        diagram.thumbnail_url = payload.thumbnail_url
    if payload.is_public is not None:
        diagram.is_public = payload.is_public

    db.commit()
    db.refresh(diagram)

    creator_name = getattr(current_user, "full_name", None) or current_user.username

    return WorkshopDiagramOut(
        id=diagram.id,
        user_id=diagram.user_id,
        creator_name=creator_name,
        title=diagram.title,
        description=diagram.description,
        track_category=diagram.track_category,
        diagram_data=diagram.diagram_data,
        thumbnail_url=diagram.thumbnail_url,
        is_public=diagram.is_public,
        created_at=diagram.created_at,
        updated_at=diagram.updated_at,
    )


@router.delete(
    "/diagrams/{diagram_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a diagram",
)
def delete_diagram(
    diagram_id: int,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Deletes a diagram owned by the student."""
    diagram = db.query(models.WorkshopDiagram).filter(models.WorkshopDiagram.id == diagram_id).first()
    if not diagram:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Diagram with ID {diagram_id} not found.",
        )

    if diagram.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own diagrams.",
        )

    db.delete(diagram)
    db.commit()
    return None


# ── Save / Load Aliases for Workshop API ──────────────────────────────────────

@router.post(
    "/save",
    response_model=WorkshopDiagramOut,
    status_code=status.HTTP_201_CREATED,
    summary="Save workspace diagram (alias)",
)
def save_diagram_alias(
    payload: WorkshopDiagramCreate,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Saves user workspace JSON blob in the database."""
    return create_diagram(payload, current_user, db)


@router.get(
    "/load",
    response_model=List[WorkshopDiagramOut],
    summary="Load user workspace diagrams (alias)",
)
def load_diagrams_alias(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    """Loads all saved diagrams for the student."""
    return list_diagrams(current_user, db)


# Secondary workshop router for /api/v1/workshop endpoints
workshop_router = APIRouter(prefix="/api/v1/workshop", tags=["Workshop Sandbox"])

@workshop_router.post("/save", response_model=WorkshopDiagramOut, status_code=status.HTTP_201_CREATED)
def workshop_save_endpoint(
    payload: WorkshopDiagramCreate,
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    return create_diagram(payload, current_user, db)


@workshop_router.get("/load", response_model=List[WorkshopDiagramOut])
def workshop_load_endpoint(
    current_user: models.User = Depends(auth_utils.get_current_user),
    db: Session = Depends(database.get_db),
):
    return list_diagrams(current_user, db)


@workshop_router.get("/templates", response_model=List[DiagramTemplateOut])
def workshop_templates_endpoint():
    return list_templates()

