"""统一响应封装：{code,msg,data}。错误码对用户不可见（需求：错误码对用户不可见）。"""
from __future__ import annotations

from typing import Any


def ok(data: Any = None, msg: str = "success") -> dict:
    return {"code": 0, "msg": msg, "data": data if data is not None else {}}


class BizError(Exception):
    def __init__(self, msg: str, http_status: int = 400):
        self.msg = msg
        self.http_status = http_status
        super().__init__(msg)
