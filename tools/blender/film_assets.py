"""Fetch CC0 surface detail and the specific CMU motion clips used on the bridge."""

import argparse
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "progress"
MAPS = {
    "granite_tile_04": ["Rough", "Displacement"],
    "metal_plate_02": ["Rough"],
    "concrete_floor_worn_02": ["Rough", "Displacement"],
}


def download(url, dst, size=None):
    if dst.is_file() and (not size or size == dst.stat().st_size):
        return
    print(dst.name, flush=True)
    dst.parent.mkdir(exist_ok=True, parents=True)
    tmp = dst.with_suffix(".partial")
    subprocess.run(["curl", "-fsSL", "--retry", "3", url, "-o", str(tmp)], check=True)
    if size and tmp.stat().st_size != size:
        raise ValueError(dst.name)
    tmp.replace(dst)


def maps():
    d = ROOT / "cinema/maps"
    for name, keys in MAPS.items():
        meta = d / (name + ".json")
        download("https://api.polyhaven.com/files/" + name, meta)
        doc = json.loads(meta.read_text())
        for key in keys:
            src = doc[key]["2k"]["jpg"]
            download(src["url"], d / (name + "_" + key + ".jpg"), src["size"])


def motion():
    d = ROOT / "crossing/mocap"
    rev = "3bc9c75c481ac6e622f3c378369b293d8de9be45"
    tree = d / "index.json"
    download(f"https://api.github.com/repos/Shriinivas/cmubvh/git/trees/{rev}?recursive=1", tree)
    clips = {Path(row["path"]).name: row for row in json.loads(tree.read_text())["tree"]}
    for clip in [
        "07_01",
        "07_04",
        "07_10",
        "08_04",
        "08_11",
        "18_08",
        "19_08",
        "77_02",
        "111_28",
        "113_21",
    ]:
        row = clips[clip + ".zip"]
        url = f"https://raw.githubusercontent.com/Shriinivas/cmubvh/{rev}/" + row["path"]
        download(url, d / (clip + ".zip"), row["size"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--maps", action="store_true")
    parser.add_argument("--motion", action="store_true")
    args = parser.parse_args()
    if args.motion:
        motion()
    if args.maps:
        maps()
