"""校验仓库内的技能，可选安装到当前用户。只使用 Python 标准库。"""
from pathlib import Path
from hashlib import sha256
import argparse
import json
import os
import re
import shutil
import sys

BASE = Path(__file__).resolve().parent
SOURCE = BASE / "skills"
LOCAL = {"ncu-campus-reconstruction", "ncu-campus-life", "ncu-realism-audit"}


def inventory(folder):
    result = {}
    for path in sorted(folder.rglob("*")):
        if path.is_symlink() or getattr(path, "is_junction", lambda: False)():
            raise ValueError(f"拒绝链接 {path}")
        if path.is_file():
            data = path.read_bytes()
            if path.suffix != ".jpg":
                data = data.replace(b"\r\n", b"\n")
            result[path.relative_to(folder).as_posix()] = sha256(data).hexdigest()
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--install", action="store_true", help="仅安装缺失项，遇到差异停止")
    parser.add_argument("--blender-only", action="store_true", help="仅安装 Blender 套件，仍校验全库")
    args = parser.parse_args()
    sources = json.loads((BASE / "sources.json").read_text(encoding="utf8"))
    names = [name for s in sources for name in s["skills"]] + sorted(LOCAL)
    if len(sources) != 7 or len(set(names)) != 49 or len(names) != 49:
        raise ValueError("技能清单缺失或重名")
    if any(not re.fullmatch("[0-9a-f]{40}", s["ref"]) for s in sources):
        raise ValueError("来源必须固定到提交")
    expected = json.loads((BASE / "sha256.json").read_text(encoding="utf8"))
    if inventory(SOURCE) != expected:
        raise ValueError("技能内容与已审查版本不符，请先检查差异")
    for name in names:
        if not re.fullmatch("[a-z0-9-]+", name):
            raise ValueError(name)
        src = SOURCE / name
        text = (src / "SKILL.md").read_text(encoding="utf8")
        if not text.startswith("---\nname: " + name + "\ndescription:"):
            raise ValueError(f"入口无效 {name}")
        if name in LOCAL:
            for link in re.findall(r"(?:tools|src)/[a-zA-Z0-9_-]+\.(?:mjs|js)", text):
                if not (BASE.parent / link).is_file():
                    raise ValueError(f"项目引用缺失 {link}")
        elif not (src / "LICENSE").is_file():
            raise ValueError(f"缺少许可 {name}")
    print(f"通过：{len(sources)} 套外部来源，{len(LOCAL)} 项专属技能，{len(names)} 个入口，{len(expected)} 个文件")
    if not args.install:
        return
    dest = Path(os.environ.get("CODEX_HOME") or Path.home() / ".codex") / "skills"
    if args.blender_only:
        names = [n for n in names if n.startswith("blender-")]
    missing = []
    for name in names:
        dst = dest / name
        if not dst.exists() and not dst.is_symlink():
            missing.append(name)
        elif (dst.is_symlink() or getattr(dst, "is_junction", lambda: False)()
              or not dst.is_dir() or inventory(dst) != inventory(SOURCE / name)):
            raise ValueError(f"已有同名不同内容，未覆盖 {dst}")
    for name in missing:
        shutil.copytree(SOURCE / name, dest / name)
    for name in names:
        if inventory(dest / name) != inventory(SOURCE / name):
            raise ValueError(f"安装后校验失败 {name}")
    print(f"新增 {len(missing)} 项，已核对 {len(names)} 项，位置 {dest}")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError) as error:
        sys.exit(str(error))
