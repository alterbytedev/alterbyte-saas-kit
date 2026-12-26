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


def run_for(seconds: int, on_progress: Callable[[int], None]) -> None:
    """Stands in for work that takes `seconds`, from five seconds to hours. `on_progress` gets the
    percentage that is finished, at least once a minute: without news the app gives up after an hour.
    """
    step = min(max(seconds / 20, 1), 60)
    done = 0.0
    while done < seconds:
        wait = min(step, seconds - done)
        time.sleep(wait)
        done += wait
        on_progress(int(done * 100 // seconds))
