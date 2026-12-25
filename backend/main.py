from __future__ import annotations

import os
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.analyze import router as analyze_router

load_dotenv()

app = FastAPI(
    title="SwasthyaVaani API",
    description="Empathetic Lab Report & Prescription Explainer powered by Sarvam AI",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze_router)


@app.get("/health")
async def health_check() -> dict:
    return {
        "status": "ok",
        "service": "SwasthyaVaani",
        "mock_mode": os.getenv("USE_MOCK_SARVAM", "false").lower() == "true",
    }
