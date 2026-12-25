"""The work itself, without anything about the web, so it is easy to test. Replace these examples."""

import statistics
import time
from collections.abc import Callable


def summarize(amounts: list[float]) -> dict[str, float]:
    return {
        "count": len(amounts),
        "average": round(statistics.fmean(amounts), 2),
        "median": round(statistics.median(amounts), 2),
        "spread": round(statistics.pstdev(amounts), 2),
    }


def forecast(months: int, on_progress: Callable[[int], None], seconds_per_month: float = 1) -> None:
    """Stands in for long work. `on_progress` gets the percentage that is finished."""
    for month in range(1, months + 1):
        time.sleep(seconds_per_month)
        on_progress(month * 100 // months)
