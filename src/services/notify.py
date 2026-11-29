"""
通知服务：站内信。
"""
from __future__ import annotations

from sqlalchemy import func
from sqlalchemy.orm import Session

from ..models import Message


def notify(
    db: Session,
    user_id: int,
    title: str,
    content: str,
    type: str = "system",
    ref_id: int | None = None,
) -> Message:
    """统一通知入口：写站内信（前端通过 /auth/messages 轮询读取）。"""
    msg = Message(
        user_id=user_id,
        type=type,
        title=title,
        content=content,
        ref_id=ref_id,
    )
    db.add(msg)
    db.flush()
    return msg


def unread_count(db: Session, user_id: int) -> int:
    return (
        db.query(func.count(Message.id))
        .filter(Message.user_id == user_id, Message.is_read.is_(False))
        .scalar()
        or 0
    )
