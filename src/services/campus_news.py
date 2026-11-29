"""成信要闻：每 72 小时同步四篇图文新闻，失败时保留本地缓存。"""
from __future__ import annotations

import hashlib
import json
import logging
import re
import threading
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen

from ..core.config import DATA_DIR, PROJECT_ROOT

LIST_URL = "https://www.cuit.edu.cn/index/cxyw.htm"
UPDATE_INTERVAL = timedelta(days=3)
RETRY_SECONDS = 3600
NEWS_DIR = DATA_DIR / "campus_news"
IMAGE_DIR = NEWS_DIR / "images"
CACHE_FILE = NEWS_DIR / "news.json"
SEED_FILE = PROJECT_ROOT / "web/assets/news/seed.json"
IMAGE_DIR.mkdir(parents=True, exist_ok=True)
logger = logging.getLogger("campus.news")
_stop = threading.Event()
_thread: threading.Thread | None = None
_refresh_lock = threading.Lock()


@dataclass
class _Node:
    tag: str
    attrs: dict = field(default_factory=dict)
    children: list = field(default_factory=list)

    def find(self, tag=None, css_class=None):
        for child in self.children:
            if isinstance(child, _Node):
                if (tag is None or child.tag == tag) and (
                    css_class is None or css_class in child.attrs.get("class", "").split()
                ):
                    yield child
                yield from child.find(tag, css_class)

    def text(self):
        return "".join(c.text() if isinstance(c, _Node) else c for c in self.children)


class _HTML(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.root = _Node("root")
        self.stack = [self.root]
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        node = _Node(tag, dict(attrs))
        self.stack[-1].children.append(node)
        if tag not in {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                del self.stack[index:]
                break

    def handle_data(self, data):
        if self.stack[-1].tag not in {"script", "style"}:
            self.stack[-1].children.append(data)


def _text(node):
    return re.sub(r"\s+", " ", node.text()).strip()


def _official_url(url, base=LIST_URL):
    absolute = urljoin(base, url)
    parts = urlsplit(absolute)
    if parts.scheme != "https" or parts.netloc != "www.cuit.edu.cn":
        raise ValueError("新闻资源必须来自学校官网")
    return absolute


def _download(url, limit):
    request = Request(_official_url(url), headers={"User-Agent": "BookLoop-CampusNews/1.0"})
    with urlopen(request, timeout=15) as response:
        _official_url(response.url)
        content = response.read(limit + 1)
    if len(content) > limit:
        raise ValueError("新闻资源超过大小限制")
    return content


def parse_listing(html):
    """只读取带标题、日期的成信要闻链接，排除导航及分页。"""
    entries = []
    seen = set()
    for link in _HTML(html).root.find("a"):
        url = urljoin(LIST_URL, link.attrs.get("href", ""))
        if not re.fullmatch(r"https://www\.cuit\.edu\.cn/info/1002/\d+\.htm", url):
            continue
        date = re.search(r"\d{4}-\d{2}-\d{2}", _text(link))
        if date and url not in seen and next(link.find("h3"), None) is not None:
            entries.append(url)
            seen.add(url)
    if len(entries) < 4:
        raise ValueError("官网新闻列表不足四篇，保留原缓存")
    return entries[:12]


def parse_article(html, url):
    root = _HTML(html).root
    title = next(root.find("h2", "tit"), None)
    meta = next(root.find(css_class="conttime"), None)
    content = next(root.find(css_class="v_news_content"), None)
    if title is None or meta is None or content is None:
        raise ValueError("官网文章结构变化，保留原缓存")
    date = re.search(r"\d{4}-\d{2}-\d{2}", _text(meta))
    photo = next((img for img in content.find("img") if img.attrs.get("src")), None)
    paragraphs = [_text(p) for p in content.find("p") if len(_text(p)) >= 30]
    if not date or not _text(title) or not paragraphs:
        raise ValueError("官网文章内容不完整")
    datetime.strptime(date.group(), "%Y-%m-%d")
    if photo is None:
        return None  # 四张卡片均选择有原文配图的要闻。
    source = "成信要闻"
    for span in meta.find("span"):
        match = re.match(r"来源\s*[:：]\s*(.+)", _text(span))
        if match:
            source = match.group(1)[:40]
            break
    summary = re.sub(r"^(?:【本网讯】|本网讯)[：:，,]?\s*", "", paragraphs[0])
    if len(summary) > 130:
        sentences = re.findall(r"[^。！？]+[。！？]", summary[:131])
        summary = "".join(sentences) if sentences else summary[:130].rstrip("，、；： ") + "…"
    return {
        "id": url.rsplit("/", 1)[1].split(".")[0],
        "date": date.group(), "source": source, "title": _text(title),
        "summary": summary, "url": _official_url(url),
        "imageAlt": _text(title) + "（学校官网配图）",
        "tags": ["成信要闻", source] if source != "成信要闻" else [source],
        "image_url": _official_url(photo.attrs["src"], url),
    }


def _atomic_write(path: Path, content: bytes):
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_bytes(content)
    temporary.replace(path)


def _save_image(content):
    if content.startswith(b"\xff\xd8\xff"):
        suffix = ".jpg"
    elif content.startswith(b"\x89PNG\r\n\x1a\n"):
        suffix = ".png"
    elif content[:6] in (b"GIF87a", b"GIF89a"):
        suffix = ".gif"
    elif content[:4] == b"RIFF" and content[8:12] == b"WEBP":
        suffix = ".webp"
    else:
        raise ValueError("官网配图不是受支持的图片")
    name = hashlib.sha256(content).hexdigest()[:24] + suffix
    _atomic_write(IMAGE_DIR / name, content)
    return "/static/news/" + name


def get_news():
    """读取完整快照；损坏或首次启动时使用随项目提供的四篇新闻。"""
    try:
        snapshot = json.loads(CACHE_FILE.read_text(encoding="utf-8"))
        if len(snapshot["items"]) != 4:
            raise ValueError("新闻缓存不完整")
        for item in snapshot["items"]:
            if not all(item.get(key) for key in ("id", "date", "title", "image", "url")):
                raise ValueError("新闻缓存字段缺失")
            if not (IMAGE_DIR / Path(item["image"]).name).is_file():
                raise ValueError("新闻缓存配图缺失")
        if datetime.fromisoformat(snapshot["updated_at"]).tzinfo is None:
            raise ValueError("新闻缓存缺少时区")
        return snapshot
    except (OSError, ValueError, KeyError, TypeError):
        return json.loads(SEED_FILE.read_text(encoding="utf-8"))


def refresh_if_due():
    """仅成功同步推进 72 小时时钟；快照在四篇文章和配图齐全后原子替换。"""
    with _refresh_lock:
        snapshot = get_news()
        now = datetime.now(timezone.utc)
        if snapshot["updated_at"]:
            updated = datetime.fromisoformat(snapshot["updated_at"])
            if now < updated + UPDATE_INTERVAL:
                return False
        urls = parse_listing(_download(LIST_URL, 2_000_000).decode("utf-8"))
        items = []
        for url in urls:
            item = parse_article(_download(url, 2_000_000).decode("utf-8"), url)
            if item is None:
                continue
            item["image"] = _save_image(_download(item["image_url"], 5_000_000))
            items.append(item)
            if len(items) == 4:
                break
        if len(items) != 4:
            raise ValueError("未取得四篇完整图文新闻，保留原缓存")
        snapshot = {"updated_at": datetime.now(timezone.utc).isoformat(), "items": items}
        _atomic_write(CACHE_FILE, (json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))
        logger.info("校园资讯已同步，共 %d 篇；下次更新在 72 小时后", len(items))
        return True


def _loop():
    while not _stop.is_set():
        try:
            refresh_if_due()
        except Exception:
            logger.warning("校园资讯同步失败，继续使用已有内容，一小时后重试", exc_info=True)
        snapshot = get_news()
        delay = RETRY_SECONDS
        if snapshot["updated_at"]:
            due = datetime.fromisoformat(snapshot["updated_at"]) + UPDATE_INTERVAL
            remaining = (due - datetime.now(timezone.utc)).total_seconds()
            if remaining > 0:
                delay = max(1, min(RETRY_SECONDS, remaining))
        _stop.wait(delay)


def start():
    global _thread
    if _thread and _thread.is_alive():
        return
    _stop.clear()
    _thread = threading.Thread(target=_loop, daemon=True, name="campus-news-sync")
    _thread.start()


def stop():
    _stop.set()
