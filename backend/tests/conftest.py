"""Test database: a real PostGIS database, created if missing, migrated with Alembic and loaded
with the real seed file (data/seed/events.json), so the importer and API are tested against the
actual data contract."""

from collections.abc import Iterator

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session, sessionmaker

from app import importer
from app.config import ROOT, settings
from app.database import get_session
from app.main import app


def _test_url() -> str:
    url = settings.test_database_url
    if not url:
        pytest.exit("Set HG_TEST_DATABASE_URL (see .env.example) to run the backend tests", 2)
    if make_url(url).database == make_url(settings.database_url).database:
        pytest.exit("HG_TEST_DATABASE_URL must point at a different database", 2)
    return url


def _ensure_database(url: str) -> None:
    target = make_url(url)
    admin = create_engine(target.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with admin.connect() as conn:
        exists = conn.scalar(
            text("SELECT 1 FROM pg_database WHERE datname = :n"), {"n": target.database}
        )
        if not exists:
            conn.execute(text(f'CREATE DATABASE "{target.database}"'))
    admin.dispose()


def alembic_config(url: str) -> Config:
    cfg = Config(str(ROOT / "backend" / "alembic.ini"))
    cfg.set_main_option("script_location", str(ROOT / "backend" / "migrations"))
    cfg.set_main_option("sqlalchemy.url", url.replace("%", "%%"))
    return cfg


@pytest.fixture(scope="session")
def db_url() -> str:
    url = _test_url()
    _ensure_database(url)
    cfg = alembic_config(url)
    command.downgrade(cfg, "base")  # proves the migration reverses cleanly
    command.upgrade(cfg, "head")
    return url


@pytest.fixture(scope="session")
def session_factory(db_url: str) -> sessionmaker[Session]:
    engine = create_engine(db_url)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    with factory() as session:
        importer.run(session=session)
    return factory


@pytest.fixture
def db(session_factory: sessionmaker[Session]) -> Iterator[Session]:
    with session_factory() as session:
        yield session


@pytest.fixture
def client(session_factory: sessionmaker[Session]) -> Iterator[TestClient]:
    def override() -> Iterator[Session]:
        with session_factory() as session:
            yield session

    app.dependency_overrides[get_session] = override
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
