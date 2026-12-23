"""Prepare only the local files used by the Ebisubashi render."""

import argparse
import shutil
from pathlib import Path
from zipfile import ZipFile

BASE = Path(__file__).resolve().parents[2] / "progress" / "street"


def copy_item(archive, member, target):
    if target.is_file() and target.stat().st_size == member.file_size:
        return
    target.parent.mkdir(exist_ok=True, parents=True)
    tmp = target.with_suffix(target.suffix + ".partial")
    with archive.open(member) as source, tmp.open("wb") as dst:
        shutil.copyfileobj(source, dst, 1024 * 1024)
    tmp.replace(target)


def cast(folder):
    for source, suffix in [
        ("20376_m_Bruce_Free.zip", "_Alembic.zip"),
        ("30017_w_Vivian_Free.zip", "_Fbx.zip"),
    ]:
        with ZipFile(folder / source) as archive:
            for item in archive.namelist():
                if not item.endswith((suffix, "tex.zip")):
                    continue
                with archive.open(item) as part, ZipFile(part) as assets:
                    for entry in assets.infolist():
                        name = Path(entry.filename).name
                        if name.endswith(
                            (
                                "_Complete.abc",
                                "_Vivian.fbx",
                                "_D_8k.jpg",
                                "_N_8k.png",
                                "_D_4K.jpg",
                                "_D_8K.jpg",
                                "_N_4K.png",
                                "_N_2K.png",
                            )
                        ):
                            copy_item(assets, entry, folder / name)
    with ZipFile(folder / "rp_aliyah_4d_004_dancing_Alembic.zip") as archive:
        for item in archive.infolist():
            path = Path(item.filename)
            if path.name == "rp_aliyah_4d_004_dancing.abc":
                copy_item(archive, item, folder / path.name)
            elif path.parent == Path("tex_2k") and path.suffix == ".jpg":
                copy_item(archive, item, folder / "tex_2k" / path.name)


def viewfinder(folder):
    """Hold frames between refreshes. The display leaves frame by the last exposure."""
    for i in range(1, 181):
        source = folder / f"{min(79, i - (i - 1) % 3):04d}.jpg"
        output = folder / f"{i:04d}.jpg"
        if source != output:
            shutil.copyfile(source, output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("task", choices=["cast", "viewfinder"])
    if parser.parse_args().task == "cast":
        cast(BASE / "cast")
    else:
        viewfinder(BASE / "lens")
