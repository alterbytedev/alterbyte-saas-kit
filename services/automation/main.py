"""Work in Python for the app. Only the app can call it: every request is signed.

Run it:   uvicorn main:app --port 8000
Settings: AUTOMATION_SECRET (the same as in the app) and APP_URL (the address of the app)
Guide:    docs/guide/other-systems.md
"""

import logging
import os
import threading
import time
from collections import OrderedDict
from collections.abc import Callable
from typing import Annotated, Any

import httpx
from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Request
from pydantic import BaseModel, Field

import jobs
from app_client import Callback, TaskOver, report, send_event
from signing import read_signed_id

log = logging.getLogger("automation")
SECRET = os.environ["AUTOMATION_SECRET"]
os.environ["APP_URL"]  # Missing: stop at the start, not at the first event.

# Without the pages that describe the API to everyone.
app = FastAPI(openapi_url=None)


async def signed(request: Request) -> str:
    """The id of the request. Everything without the signature of the app is refused."""
    message_id = read_signed_id(SECRET, request.headers, await request.body())
    if message_id is None:
        raise HTTPException(401, "The signature is missing or wrong")
    return message_id


SignedId = Annotated[str, Depends(signed)]

# The app repeats a request when the answer got lost. Kept in memory, which is enough for one
# process. With several, or when twice does harm: a table with a unique id.
_accepted: OrderedDict[str, None] = OrderedDict()


def is_new(message_id: str) -> bool:
    if message_id in _accepted:
        return False
    _accepted[message_id] = None
    if len(_accepted) > 10_000:
        _accepted.popitem(last=False)
    return True


# How often the end of a task is sent while the app does not answer, one minute apart.
END_ATTEMPTS = 30


def tell_end(callback: Callback, status: str, **news: Any) -> None:
    """The news that may not get lost: hours of work are behind it."""
    for attempt in range(1, END_ATTEMPTS + 1):
        try:
            return report(callback, status, **news)
        except httpx.HTTPError:
            if attempt == END_ATTEMPTS:
                raise
            time.sleep(60)


def run_task(callback: Callback, work: Callable[[Callable[[int], None]], Any]) -> None:
    """Does long work and tells the app how it goes."""

    def progress(percent: int) -> None:
        try:
            report(callback, "running", done=percent)
        except httpx.HTTPError:
            # The app is being updated, or the network is gone for a moment. The next news follows.
            log.warning("The app did not take the progress, the work goes on")

    try:
        try:
            work(progress)
        except TaskOver:
            raise
        except Exception:
            log.exception("The task failed")
            # People read this sentence. The details are in the log.
            tell_end(callback, "failed", error="The calculation did not work. Try again later.")
        else:
            tell_end(callback, "succeeded")
    except TaskOver:
        log.info("The task was stopped in the app")


def start_long(callback: Callback, work: Callable[[Callable[[int], None]], Any]) -> None:
    """A thread of its own: work of hours must not use up the threads that answer requests."""
    threading.Thread(target=run_task, args=(callback, work), daemon=True).start()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


# --- Examples: one of each kind. Replace them with your own. ---


class Amounts(BaseModel):
    amounts: list[float] = Field(min_length=1, max_length=10_000)


@app.post("/summary")
def summary(_: SignedId, asked: Amounts) -> dict[str, float]:
    """Quick: the app waits for the answer."""
    return jobs.summarize(asked.amounts)


class Job(BaseModel):
    seconds: int = Field(ge=1, le=4 * 60 * 60)
    callback: Callback


@app.post("/jobs", status_code=202)
def start_job(message_id: SignedId, asked: Job) -> dict[str, bool]:
    """Long: the app gets an answer at once, and news while it goes on. Short, medium and long are
    the same work with another number of seconds.
    """
    if is_new(message_id):
        start_long(asked.callback, lambda progress: jobs.run_for(asked.seconds, progress))
    return {"accepted": True}


class StockCheck(BaseModel):
    tenant_id: str = Field(alias="tenantId")
    user_id: str = Field(alias="userId")


@app.post("/stock-checks", status_code=202)
def check_stock(message_id: SignedId, asked: StockCheck, background: BackgroundTasks) -> dict[str, bool]:
    """News: this service tells the app something. A script that runs at night can do the same."""
    data = {"tenantId": asked.tenant_id, "userId": asked.user_id, "product": "Desk lamp", "left": 3}
    background.add_task(send_event, "stock.low", data, f"stock-{message_id}")
    return {"accepted": True}
