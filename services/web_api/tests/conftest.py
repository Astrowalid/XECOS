import os
import sys
from pathlib import Path
import pytest_asyncio

# Ensure services/web_api and repo root are importable
WEB_API_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = WEB_API_DIR.parent.parent
for p in (str(WEB_API_DIR), str(REPO_ROOT)):
    if p not in sys.path:
        sys.path.insert(0, p)

os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///./test_xecos.db")

from app.db.session import close_db, configure_database, init_db
import app.db.session as db_session
from app.db.seed import seed_initial_data


@pytest_asyncio.fixture(autouse=True)
async def setup_test_database(tmp_path):
    """Provide a clean isolated SQLite database per test."""
    db_file = tmp_path / "test_xecos.db"
    configure_database(f"sqlite+aiosqlite:///{db_file.as_posix()}")
    await init_db()
    async with db_session.AsyncSessionLocal() as session:
        await seed_initial_data(session)
    yield
    await close_db()
