import os
from pathlib import Path

ROOT = Path(__file__).parent

def load_env():
    f = ROOT / ".env"
    if f.exists():
        for line in f.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.startswith("#"):
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())

load_env()
BOT_TOKEN = os.getenv("BOT_TOKEN", "")  # токен меняется только в .env
ALLOW_DRAFT = os.getenv("ALLOW_DRAFT", "0") == "1"
DB_PATH = ROOT / os.getenv("DB_PATH", "lingvo.db")

BLOCK_SIZE = 25          # ответов в блоке (10-15 минут)
NEW_PER_BLOCK = 5
BACKLOG_LIMIT = 40       # много долгов -> новые слова не даём
MAX_BLOCKS_PER_DAY = 6
