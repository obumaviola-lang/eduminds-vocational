from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from scripts.seed_12week_tracks import seed  # noqa: E402


if __name__ == "__main__":
    seed()
