import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from database import Base, engine, SessionLocal
from models import PromptTemplate
from routers import auth, config, evaluations, jds, prompts, screenings
from services.ai_service import PRESET_TEMPLATES

# create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="简历筛选大师", version="1.0.0")

# CORS — allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routers
app.include_router(auth.router)
app.include_router(jds.router)
app.include_router(screenings.router)
app.include_router(evaluations.router)
app.include_router(config.router)
app.include_router(prompts.router)


@app.on_event("startup")
def seed_preset_templates():
    """Seed system preset prompt templates if they don't exist."""
    db = SessionLocal()
    try:
        for preset in PRESET_TEMPLATES:
            existing = (
                db.query(PromptTemplate)
                .filter(
                    PromptTemplate.user_id.is_(None),
                    PromptTemplate.scenario == preset["scenario"],
                    PromptTemplate.name == preset["name"],
                    PromptTemplate.is_preset == True,
                )
                .first()
            )
            if not existing:
                db.add(
                    PromptTemplate(
                        user_id=None,
                        scenario=preset["scenario"],
                        name=preset["name"],
                        content=preset["content"],
                        is_active=False,
                        is_preset=True,
                    )
                )
        db.commit()
    finally:
        db.close()


@app.get("/api/health")
def health():
    return {"status": "ok"}


# Serve frontend static files in production (built with `npm run build`)
frontend_dist = os.path.join(
    os.path.dirname(__file__), "..", "frontend", "dist"
)
if os.path.exists(frontend_dist):
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")
