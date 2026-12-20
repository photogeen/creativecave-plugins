#!/usr/bin/env python3
"""Build a fresh SD tree from a Maschine+ 3.7.3 export and one or more instrument folders."""
import argparse, hashlib, json, shutil, subprocess, sys, tempfile
from pathlib import Path

panel = Path(__file__).resolve().parent / "panel"

def insert(source, marker, replacement):
    if source.count(marker) != 1:
        raise ValueError(f"Expected a clean Maschine 3.7.3 export. Missing or repeated {marker!r}")
    return source.replace(marker, replacement)

def resources(builtin, out):
    subprocess.run([sys.executable, panel / "base.py", builtin, out], check=True)
    control = out / "Scripts/Maschine/MaschineMK3/Pages/ControlPageMK3.lua"
    with control.open("a", encoding="utf-8") as f:
        f.write("\n" + (panel / "wide.lua").read_text())
    for file in ("Helpers/ResourceHelper.lua", "Components/SlotStackStudio.lua"):
        rel = Path("Scripts/Shared") / file
        code = (builtin / rel).read_text(encoding="utf-8")
        if file.startswith("Helpers"):
            marker = "function ResourceHelper.getBrowserIcon(Name)"
            code = insert(code, marker, (panel / "preview.lua").read_text() + marker)
            for key in ("MST_plugin", "MST_artwork", "MST_logo"):
                marker = f'return NI.UTILS.getManagedResource("image", Name, "{key}", true)'
                code = insert(code, marker, f'return ResourceHelper.model72Preview(Name, "{key}")\n            or ' + marker[7:])
        else:
            marker = "Path = ResourceHelper.getPluginIcon(PictureChain)"
            code = insert(code, marker, 'Path = ResourceHelper.model72Preview(Name, "MST_plugin") or ResourceHelper.getPluginIcon(PictureChain)')
        (out / rel).parent.mkdir(parents=True, exist_ok=True)
        (out / rel).write_text(code, encoding="utf-8")

def lua(value):
    if isinstance(value, list):
        return "{" + ",".join(map(lua, value)) + "}"
    return json.dumps("".join(c if c.isprintable() else " " for c in value), ensure_ascii=False)

def assemble(args, sd):
    ni = sd / "Native Instruments"
    out = ni / "Maschine Resources/Custom/3.7.3"
    resources(args.builtin, out)
    pictures = out / "pictures/Maschine/HW/MH1071"
    shutil.copytree(panel / "pictures", pictures / "Panel")
    catalog = [["Unavailable"] for _ in range(23)]
    for repo in args.instruments:
        for line in (repo / "SHA256SUMS").read_text().splitlines():
            sha, file = line.split("  ", 1)
            if hashlib.sha256((repo / file).read_bytes()).hexdigest() != sha:
                raise ValueError(f"Checksum mismatch: {file}")
        vst = repo / "SD/Native Instruments/VST"
        shutil.copytree(vst, ni / "VST", dirs_exist_ok=True)
        shutil.copytree(repo / "panel", pictures, dirs_exist_ok=True)
        if (vst / "MINI-JV.vst3").exists():
            if not args.roms:
                raise ValueError("MINI-JV requires --roms PATH to your own JV-880 files")
            dest = ni / "MINI-JV/jv880-roms/roms"
            subprocess.run([sys.executable, repo / "roms.py", args.roms, dest], check=True)
            catalog = [line.split("\t") for line in (dest / "catalog.tsv").read_text().splitlines()]
    code = insert((panel / "PanelPage.lua.in").read_text(), "__LOCAL_CATALOG__", lua(catalog))
    page = out / "Scripts/Maschine/MaschineMH1071/Pages/PanelPage.lua"
    page.parent.mkdir(parents=True, exist_ok=True)
    page.write_text(code, encoding="utf-8")
    css = (panel / "PanelPage.txt").read_text().splitlines(True)
    for key, file in (("model72","Panel/model72p1-left.png"), ("minijv","MiniJV/minijvp1-left.png"), ("dexed","Dexed/dexedp1-left.png"), ("oxzygen","OxZygen/oxzygenp1-left.png"), ("dfifty","DFifty/dfiftyp1-left.png"), ("soniqts12","SoniqTS12/soniqts12p1-left.png"), ("mone","MOne/monep1-left.png"), ("nodalred2x","NodalRed2x/nodalred2xp1-left.png"), ("chipcore","ChipCore/chipcorep1-left.png"), ("profit5","Profit5/profit5p1-left.png"), ("ju08","Ju08/ju08p1-left.png"), ("ms20xxl","MS20XXL/ms20xxlp1-left.png"), ("sq80","SQ80/sq80p1-left.png"), ("profit08","Profit08/profit08p1-left.png"), ("jupe6","Jupe6/jupe6p1-left.png"), ("soho101","Soho101/soho101p1-left.png"), ("obxd","OBXd/obxdp1-left.png"), ("jn106","JN106/jn106p1-left.png")):
        if not (pictures / file).exists():
            skip = (f"panel-{key}:", f"[panel={key}", "/" + file.split("/")[0] + "/" if key != "model72" else "/Panel/model72")
            css = [line for line in css if not any(token in line for token in skip)]
    (out / "stylesheets/Maschine/HW/MaschineMH1071/PanelPage.txt").write_text("".join(css))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("builtin", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("instruments", type=Path, nargs="+")
    parser.add_argument("--roms", type=Path)
    args = parser.parse_args()
    if args.output.exists():
        parser.error("Choose a new output directory outside your repositories")
    with tempfile.TemporaryDirectory(dir=args.output.parent) as tmp:
        assemble(args, Path(tmp) / "SD")
        (Path(tmp) / "SD").rename(args.output)
    print("Copy the contents of", args.output, "to your SD card. Keep the output private.")
