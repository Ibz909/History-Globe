from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(tags=["meta"])


class Health(BaseModel):
    status: str
    version: str


@router.get("/health")
def health() -> Health:
    return Health(status="ok", version="0.1.0")
