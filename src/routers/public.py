"""公共接口：健康检查、图片上传。"""
from __future__ import annotations

from fastapi import APIRouter, File, UploadFile

from ..core.response import BizError, ok
from ..services.storage import UploadError, save_image
from ..services.campus_news import get_news

router = APIRouter(tags=["公共"])


@router.get("/health", summary="健康检查")
def health():
    return ok({"status": "ok", "service": "campus-book-cycle"})


@router.get("/campus/news", summary="校园资讯（每三天自动同步学校官网）")
def campus_news():
    return ok(get_news())


@router.post("/upload", summary="图片上传（jpg/png/webp，单图 ≤5MB）")
def upload(file: UploadFile = File(...)):
    try:
        url = save_image(file)
    except UploadError as e:
        raise BizError(str(e))
    return ok({"url": url}, "上传成功")
