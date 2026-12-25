"""Everything this service tells the app."""

import json
import os
import time
from typing import Any

import httpx
from pydantic import BaseModel

from signing import sign

ATTEMPTS = 5
TEMPORARY = {429, 500, 502, 503, 504}


class Callback(BaseModel):
    """Where to tell how a background task goes, with the token of that one task."""

    url: str
    token: str


class TaskOver(Exception):
    """Someone cancelled the task in the app, or started it again. Stop working on it."""


def _post(url: str, body: bytes, headers: dict[str, str]) -> httpx.Response:
    """Sends it again when the app is busy or restarting, waiting longer every time."""
    for attempt in range(1, ATTEMPTS + 1):
        try:
            response = httpx.post(url, content=body, headers={"Content-Type": "application/json", **headers}, timeout=10)
            if response.status_code not in TEMPORARY or attempt == ATTEMPTS:
                return response
        except httpx.TransportError:
            if attempt == ATTEMPTS:
                raise
        time.sleep(2 ** (attempt - 1))
    raise AssertionError("not reached")


def report(callback: Callback, status: str, **news: Any) -> None:
    """How far a background task is. Call it every few minutes, or the app thinks it failed."""
    body = json.dumps({"status": status, **news}).encode()
    response = _post(callback.url, body, {"Authorization": f"Bearer {callback.token}"})
    if response.status_code == 409:
        raise TaskOver
    response.raise_for_status()


def send_event(event_type: str, data: dict[str, Any], event_id: str | None = None) -> None:
    """News that the app did not ask for. Give the same id for the same news, and it counts once."""
    body = json.dumps({"type": event_type, "data": data}).encode()
    headers = sign(os.environ["AUTOMATION_SECRET"], body, event_id)
    _post(f"{os.environ['APP_URL'].rstrip('/')}/api/webhooks/automation", body, headers).raise_for_status()
