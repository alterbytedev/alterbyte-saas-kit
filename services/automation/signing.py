"""Proves who sent a message and that nobody changed it, the way of standardwebhooks.com.

`src/lib/server/signature.ts` in the app does the same. Change both, or none.
"""

import base64
import hashlib
import hmac
import time
import uuid
from collections.abc import Mapping

PREFIX = "whsec_"
MAX_AGE_SECONDS = 5 * 60


def _sign(secret: str, message_id: str, sent_at: str, body: bytes) -> str:
    key = base64.b64decode(secret.removeprefix(PREFIX))
    content = f"{message_id}.{sent_at}.".encode() + body
    return "v1," + base64.b64encode(hmac.new(key, content, hashlib.sha256).digest()).decode()


def sign(secret: str, body: bytes, message_id: str | None = None) -> dict[str, str]:
    """Headers for a message. The same id again means: the same message again."""
    message_id = message_id or str(uuid.uuid4())
    sent_at = str(int(time.time()))
    # While a secret is replaced, the setting holds two: the first one signs.
    signature = _sign(secret.split()[0], message_id, sent_at, body)
    return {"webhook-id": message_id, "webhook-timestamp": sent_at, "webhook-signature": signature}


def read_signed_id(secret: str, headers: Mapping[str, str], body: bytes) -> str | None:
    """The id of the message, or None when it is not from someone with the secret."""
    message_id = headers.get("webhook-id", "")
    sent_at = headers.get("webhook-timestamp", "")
    if not message_id or not (sent_at.isascii() and sent_at.isdigit()):
        return None
    if abs(time.time() - int(sent_at)) > MAX_AGE_SECONDS:
        return None
    expected = [_sign(part, message_id, sent_at, body).encode() for part in secret.split()]
    given = headers.get("webhook-signature", "").encode().split(b" ")[:5]
    is_right = any(hmac.compare_digest(one, right) for one in given for right in expected)
    return message_id if is_right else None
