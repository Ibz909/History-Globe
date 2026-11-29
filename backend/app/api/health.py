from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_session

router = APIRouter(tags=["meta"])


class Health(BaseModel):
    status: str
    version: str
    database: str


@router.get("/health")
def health(session: Annotated[Session, Depends(get_session)]) -> Health:
    try:
        session.execute(text("SELECT 1"))
        db = "ok"
    except Exception:  # report, don't leak
        db = "unavailable"
    return Health(status="ok" if db == "ok" else "degraded", version="0.1.0", database=db)
