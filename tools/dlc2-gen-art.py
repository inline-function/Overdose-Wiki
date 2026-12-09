#!/usr/bin/env python3
"""Generate DLC2 art via qwen-image-3.0-pro (token-plan DashScope route).

Reads prompts from tools/prompts/dlc2/*.txt, writes raw PNGs to the output dir.
Credentials come from /root/workspace/.env.local (outside the repo).
"""
import json, os, sys, urllib.request, urllib.error
from pathlib import Path

SIZES = {
    "entry": "1024*576",
    "cover": "1024*768",
    "dealer": "768*1024",
    "pills": "1024*1024",
    "items": "1024*1024",
    "ward": "1024*576",
}

def load_env(path="/root/workspace/.env.local"):
    env = {}
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip()
    return env

def gen(prompt, size, env):
    body = {
        "model": env["DLC2_IMAGE_MODEL"],
        "input": {"messages": [{"role": "user", "content": [{"text": prompt}]}]},
        "parameters": {"size": size, "n": 1, "prompt_extend": False},
    }
    req = urllib.request.Request(
        env["DLC2_IMAGE_BASE"].rstrip("/") + "/api/v1/services/aigc/multimodal-generation/generation",
        data=json.dumps(body).encode(),
        headers={
            "Authorization": "Bearer " + env["DLC2_IMAGE_KEY"],
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=180) as r:
        data = json.load(r)
    return data["output"]["choices"][0]["message"]["content"][0]["image"]

def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/dlc2raw")
    out.mkdir(parents=True, exist_ok=True)
    env = load_env()
    prompts = Path("tools/prompts/dlc2")
    for f in sorted(prompts.glob("*.txt")):
        name = f.stem
        target = out / f"{name}.png"
        if target.exists():
            print("skip", name)
            continue
        url = gen(f.read_text(encoding="utf-8").strip(), SIZES.get(name, "1024*1024"), env)
        with urllib.request.urlopen(url, timeout=120) as r:
            target.write_bytes(r.read())
        print("ok", name, target.stat().st_size)

if __name__ == "__main__":
    main()
