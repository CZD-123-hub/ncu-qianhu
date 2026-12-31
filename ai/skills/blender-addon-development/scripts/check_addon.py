"""Build and statically inspect an extension archive without running it (NCU)."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import tomllib
import zipfile

import bpy

sys.path.insert(0, os.path.dirname(__file__))
import _bpyx as bx  # noqa: E402


def run(source_dir=None, exercise=False):
    if exercise:
        raise ValueError("NCU: add-on exercise disabled")
    if not bpy.app.background or not bpy.app.binary_path:
        raise RuntimeError("run check_addon with a dedicated background Blender executable")
    if not source_dir:
        raise ValueError("specify an extension directory with --source-dir")
    source = Path(bpy.path.abspath(source_dir)).resolve()
    if not source.is_dir():
        raise ValueError(f"missing extension directory: {source}")
    result = {"ok": True, "pass": False, "source": str(source), "stage": "manifest",
              "blender": bpy.app.version_string, "cycles": 0}
    try:
        manifest = tomllib.loads((source / "blender_manifest.toml").read_text("utf-8"))
        if manifest.get("type") != "add-on":
            raise ValueError("expected an add-on extension manifest")
        name = manifest["id"]
        result.update(id=name, version=manifest.get("version"), permissions=sorted(manifest.get("permissions", {})))
        with tempfile.TemporaryDirectory(prefix="blender extension ") as tmp:
            result["stage"] = "build"
            build = subprocess.run([bpy.app.binary_path, "--factory-startup", "--command", "extension", "build",
                                    "--source-dir", str(source), "--output-dir", tmp],
                                   text=True, encoding="utf-8", errors="replace", capture_output=True)
            archives = list(Path(tmp).glob("*.zip"))
            if build.returncode or len(archives) != 1:
                result["log_tail"] = (build.stdout + build.stderr).splitlines()[-12:]
                raise ValueError("Blender could not build one extension archive")
            result["stage"] = "archive"
            with zipfile.ZipFile(archives[0]) as bundle:
                members = bundle.namelist()
                if not {"__init__.py", "blender_manifest.toml"} <= set(members):
                    raise ValueError("archive root needs __init__.py and blender_manifest.toml")
                scripts = [item for item in members if item.endswith(".py")]
                for item in scripts:
                    compile(bundle.read(item), item, "exec")
                result.update(files=len(members), scripts=len(scripts), bytes=archives[0].stat().st_size)
    except Exception as exc:
        result["error"] = f"{type(exc).__name__}: {exc}"
        return result
    result.update({"pass": True, "stage": "complete"})
    return result


if __name__ == "__main__":
    p = bx.parser(__doc__)
    p.add_argument("--source-dir", required=True, help="directory containing blender_manifest.toml")
    p.add_argument("--exercise", action="store_true", help="disabled by NCU")
    bx.cli(run, p)
