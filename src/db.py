"""
数据库引擎与会话（SQLite）。
"""
from __future__ import annotations

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from .core.config import DATABASE_URL
from .models import Base

# SQLite 需关闭同线程检查
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False}, future=True)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db():
    """FastAPI 依赖：请求作用域的数据库会话"""
    db: Session = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _ensure_column(table: str, column: str, ddl_type: str) -> None:
    """轻量迁移：create_all 不会修改已存在的表，这里为老库补新列。"""
    from sqlalchemy import inspect, text

    insp = inspect(engine)
    if table not in insp.get_table_names():
        return
    if any(c["name"] == column for c in insp.get_columns(table)):
        return
    with engine.begin() as conn:
        conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {ddl_type}"))


def init_db(drop: bool = False) -> None:
    """建表 + 写入默认系统参数（不写业务种子数据，种子数据见 scripts/init_data.py）"""
    if drop:
        Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    # 老库补列：用户自定义交接点 / 交接点归属学院
    _ensure_column("handoff_points", "created_by", "INTEGER")
    _ensure_column("handoff_points", "college", "VARCHAR(64) DEFAULT ''")
    # 老库补列：暂存「临近超期提醒」标记
    _ensure_column("storage_items", "reminded", "BOOLEAN DEFAULT 0")

    from .core.config import DEFAULT_PARAMS
    from .models import HandoffPoint, SysParam, User

    db = SessionLocal()
    try:
        # 旧版交接管理员退出运行；保留历史记录，避免破坏已有订单关联。
        retired_ids = [uid for (uid,) in db.query(User.id).filter(User.role == "point_admin").all()]
        if retired_ids:
            db.query(User).filter(User.id.in_(retired_ids)).update({User.status: "disabled", User.point_id: None}, synchronize_session=False)
            db.query(HandoffPoint).filter(HandoffPoint.manager_id.in_(retired_ids)).update({HandoffPoint.manager_id: None}, synchronize_session=False)
        for k, v in DEFAULT_PARAMS.items():
            if not db.query(SysParam).filter(SysParam.param_key == k).first():
                db.add(SysParam(param_key=k, param_value=v))
        db.commit()
    finally:
        db.close()
