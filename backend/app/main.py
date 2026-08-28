"""
main.py — FastAPI application entry point for UrbanCool AI.
Exposes REST endpoints for zone data, LST simulation, and RAG voice assistant.
"""
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional

from app.models import init_db, get_db, Zone
from app.assistant import ask_assistant

app = FastAPI(title="UrbanCool AI API", version="1.0.0")

# ── CORS: allow Vite dev server ──────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


# ── Schemas ──────────────────────────────────────────────────────────────────
class SimulateRequest(BaseModel):
    zone_id: int
    delta_vegetation: float   # % change (0-100)
    delta_albedo: float       # % change (0-100)
    delta_water: float        # % change (0-100)


class AskRequest(BaseModel):
    query: str
    zone_name: Optional[str] = None


# ── Endpoints ─────────────────────────────────────────────────────────────────
@app.get("/api/zones")
def get_zones(db: Session = Depends(get_db)):
    """Return all city zones with their current thermal attributes."""
    zones = db.query(Zone).all()
    return [
        {
            "id": z.id, "name": z.name,
            "base_lst": z.base_lst, "current_lst": z.current_lst,
            "vegetation_cover": z.vegetation_cover,
            "albedo_coefficient": z.albedo_coefficient,
            "water_body_area": z.water_body_area,
            "building_density": z.building_density,
            "lat": z.lat, "lng": z.lng,
        }
        for z in zones
    ]


@app.post("/api/simulate")
def simulate(req: SimulateRequest, db: Session = Depends(get_db)):
    """
    Physics-informed LST simulation.
    ΔT = -(a·ΔVeg) - (b·ΔAlbedo) - (c·ΔWater)
    Coefficients calibrated for Hyderabad semi-arid climate.
    """
    zone = db.query(Zone).filter(Zone.id == req.zone_id).first()
    if not zone:
        raise HTTPException(status_code=404, detail="Zone not found")

    a, b, c = 0.08, 0.05, 0.03   # calibrated coefficients
    delta_t = -(a * req.delta_vegetation + b * req.delta_albedo + c * req.delta_water)
    new_lst = max(28.0, zone.base_lst + delta_t)

    # Persist updated state
    zone.current_lst = new_lst
    zone.vegetation_cover = min(100.0, req.delta_vegetation)
    zone.albedo_coefficient = min(1.0, req.delta_albedo / 100.0)
    zone.water_body_area = min(100.0, req.delta_water)
    db.commit()

    return {
        "zone_id": zone.id,
        "zone_name": zone.name,
        "base_lst": zone.base_lst,
        "simulated_lst": round(new_lst, 2),
        "delta_t": round(delta_t, 2),
        "breakdown": {
            "vegetation_cooling": round(-a * req.delta_vegetation, 2),
            "albedo_cooling": round(-b * req.delta_albedo, 2),
            "water_cooling": round(-c * req.delta_water, 2),
        },
    }


@app.post("/api/ask")
def ask(req: AskRequest):
    """RAG-powered urban planning assistant."""
    answer = ask_assistant(req.query, req.zone_name)
    return {"query": req.query, "answer": answer}


@app.get("/health")
def health():
    return {"status": "ok", "service": "UrbanCool AI"}
