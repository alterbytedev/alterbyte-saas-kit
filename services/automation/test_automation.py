"""Run it from the root of the repository: npm run test:automation"""

import json
import os
import time

import httpx
import pytest

SECRET = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSwMfKQ9r8GKYo="
os.environ["AUTOMATION_SECRET"] = SECRET
os.environ["APP_URL"] = "http://app.test"

from fastapi.testclient import TestClient  # noqa: E402

import app_client  # noqa: E402
import jobs  # noqa: E402
import main  # noqa: E402
import signing  # noqa: E402

client = TestClient(main.app)
CALLBACK = {"url": "http://app.test/api/tasks/1/callback", "token": "secret-of-task"}


@pytest.fixture(autouse=True)
def sent(monkeypatch):
    """What this service tells the app. Set `answers` to let the app say something else than 200."""
    messages = []
    answers = []

    def post(url, content, headers, timeout):
        messages.append((url, json.loads(content), headers))
        answer = answers.pop(0) if answers else 200
        if isinstance(answer, Exception):
            raise answer
        return httpx.Response(answer, request=httpx.Request("POST", url))

    monkeypatch.setattr(app_client.httpx, "post", post)
    monkeypatch.setattr(time, "sleep", lambda _: None)
    post.messages, post.answers = messages, answers
    main._accepted.clear()
    # In the same thread, so a test sees what was sent.
    monkeypatch.setattr(main, "start_long", main.run_task)
    return post


def ask(path, body, message_id=None, **headers):
    text = json.dumps(body).encode()
    return client.post(path, content=text, headers={"Content-Type": "application/json", **signing.sign(SECRET, text, message_id), **headers})


def test_signs_the_same_as_the_app(monkeypatch):
    # The same example is in tests/unit/systems.test.ts, so both sides stay the same.
    monkeypatch.setattr(time, "time", lambda: 1614265330)
    headers = signing.sign("whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw", b'{"test": 2432232314}', "msg_p5jXN8AQM9LWM0D4loKWxJek")
    assert headers["webhook-signature"] == "v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE="


def test_refuses_what_the_app_did_not_sign(monkeypatch):
    body = {"amounts": [1]}
    assert client.post("/summary", json=body).status_code == 401
    assert ask("/summary", body, **{"webhook-signature": "v1,wrong"}).status_code == 401
    assert ask("/summary", body, **{"webhook-id": "another"}).status_code == 401
    assert ask("/summary", body, **{"webhook-timestamp": "soon"}).status_code == 401
    old = signing.sign(SECRET, b"x")
    monkeypatch.setattr(time, "time", lambda: int(old["webhook-timestamp"]) + 301)
    assert signing.read_signed_id(SECRET, old, b"x") is None


def test_accepts_both_secrets_while_one_is_replaced():
    new = "whsec_" + "A" * 44
    old_message = signing.sign(SECRET, b"x", "1")
    assert signing.read_signed_id(f"{new} {SECRET}", old_message, b"x") == "1"
    assert signing.read_signed_id(new, old_message, b"x") is None


def test_summary():
    assert ask("/summary", {"amounts": [1, 2, 6]}).json() == {"count": 3, "average": 3, "median": 2, "spread": 2.16}
    assert ask("/summary", {"amounts": []}).status_code == 422


def test_a_job_tells_how_it_goes(sent):
    assert ask("/jobs", {"seconds": 2, "callback": CALLBACK}, "task-1").status_code == 202
    assert [body for _, body, _ in sent.messages] == [
        {"status": "running", "done": 50},
        {"status": "running", "done": 100},
        {"status": "succeeded"},
    ]
    assert sent.messages[0][2]["Authorization"] == "Bearer secret-of-task"
    # The same request again does not start it again.
    ask("/jobs", {"seconds": 2, "callback": CALLBACK}, "task-1")
    assert len(sent.messages) == 3


@pytest.mark.parametrize(("seconds", "news"), [(5, 5), (10, 10), (20, 20), (3 * 60 * 60, 180)])
def test_never_silent_for_more_than_a_minute(monkeypatch, seconds, news):
    waits, percents = [], []
    monkeypatch.setattr(time, "sleep", waits.append)
    jobs.run_for(seconds, percents.append)
    assert sum(waits) == seconds
    assert max(waits) <= 60
    assert len(percents) == news
    assert percents[-1] == 100


def test_goes_on_while_the_app_is_away(sent):
    # All attempts of the first progress fail, and the first ones of the end too.
    away = [httpx.ConnectError("deploying")] * app_client.ATTEMPTS
    sent.answers[:] = [*away, 200, *away]
    ask("/jobs", {"seconds": 2, "callback": CALLBACK})
    assert sent.messages[-1][1] == {"status": "succeeded"}


def test_stops_when_the_task_was_cancelled(sent):
    sent.answers[:] = [200, 409]
    ask("/jobs", {"seconds": 9, "callback": CALLBACK})
    assert len(sent.messages) == 2


def test_says_that_it_failed_without_details(sent, monkeypatch):
    def broken(*_):
        raise ValueError("password=hunter2")

    monkeypatch.setattr(jobs, "run_for", broken)
    ask("/jobs", {"seconds": 2, "callback": CALLBACK})
    assert sent.messages[0][1] == {"status": "failed", "error": "The calculation did not work. Try again later."}


def test_sends_an_event_again_with_the_same_id(sent):
    sent.answers[:] = [httpx.ConnectError("restarting"), 503, 200]
    ask("/stock-checks", {"tenantId": "t", "userId": "u"}, "7")
    assert len(sent.messages) == 3
    url, body, _ = sent.messages[0]
    assert url == "http://app.test/api/webhooks/automation"
    assert body["type"] == "stock.low"
    assert {headers["webhook-id"] for _, _, headers in sent.messages} == {"stock-7"}
