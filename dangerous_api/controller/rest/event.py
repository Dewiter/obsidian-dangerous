from datetime import datetime

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field

from dangerous_api.controller.rest.dependency import ApiKeyUserIdDep, IngestEventsDep

router = APIRouter(prefix="/events", tags=["events"])


class EventIn(BaseModel):
    model_config = ConfigDict(extra="allow")

    timestamp: datetime
    event: str = Field(min_length=1, max_length=64)


class EventsIn(BaseModel):
    events: list[EventIn] = Field(max_length=500)


class EventsOut(BaseModel):
    received: int
    stored: int


@router.post("", response_model=EventsOut)
async def push_events(
    body: EventsIn, user_id: ApiKeyUserIdDep, ingest: IngestEventsDep
):
    payloads = [event.model_dump(mode="json") for event in body.events]
    stored = await ingest(user_id, payloads)
    return EventsOut(received=len(payloads), stored=stored)
