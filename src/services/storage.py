"""
图片上传：本地磁盘存储。
需求：单图不超过 5MB，格式 jpg/png/webp，需经病毒扫描与敏感内容检测（此处留可插拔钩子）。
"""
from __future__ import annotations

import uuid
from pathlib import Path

from fastapi import UploadFile

from ..core.config import UPLOAD_DIR

ALLOWED_EXT = {"jpg", "jpeg", "png", "webp"}
MAX_SIZE = 5 * 1024 * 1024  # 5MB


class UploadError(Exception):
    pass


def _scan(file_bytes: bytes, filename: str) -> None:
    """安全扫描钩子：预留接入病毒扫描与敏感内容检测服务"""
    if len(file_bytes) > MAX_SIZE:
        raise UploadError(f"图片 {filename} 超过 5MB 限制")
    # TODO: 接入学校统一病毒扫描 / 敏感内容检测 API


def save_image(file: UploadFile) -> str:
    ext = (file.filename or "").rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_EXT:
        raise UploadError("仅支持 jpg / png / webp 格式")
    data = file.file.read()
    _scan(data, file.filename or "")
    name = f"{uuid.uuid4().hex}.{ext}"

    dest: Path = UPLOAD_DIR / name
    dest.write_bytes(data)
    return f"/static/uploads/{name}"
