"""本地开发启动入口：python run.py"""
import sys

if sys.version_info < (3, 10):
    raise SystemExit("BookLoop 需要 Python 3.10 或更高版本，推荐使用 Python 3.12。请切换解释器后安装 requirements.txt。")

import uvicorn

from src.core.config import DEBUG, PROJECT_ROOT

if __name__ == "__main__":
    uvicorn.run(
        "src.main:app",
        host="127.0.0.1",
        port=8000,
        reload=DEBUG,
        reload_dirs=[str(PROJECT_ROOT / "src")] if DEBUG else None,
    )
