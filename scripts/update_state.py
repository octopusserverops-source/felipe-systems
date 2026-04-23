#!/usr/bin/env python3
"""
Mission Control State Updater
Run by cron every 15 minutes — ZERO LLM cost.
Collects data, updates state.json, pushes to GitHub.
"""

import json
import os
import sys
import subprocess
from datetime import datetime, timezone, timedelta
from pathlib import Path

# ─── CONFIG ─────────────────────────────────────────────
REPO_DIR = Path("/root/felipe-systems")
STATE_FILE = REPO_DIR / "public" / "state.json"
GITHUB_REPO = "octopusserverops-source/felipe-systems"  # placeholder
TZ = timezone(timedelta(hours=-3))  # São Paulo

# ─── HELPERS ─────────────────────────────────────────────
def now():
    return datetime.now(TZ).isoformat(timespec="seconds")

def cmd(*args, cwd=None):
    result = subprocess.run(args, capture_output=True, text=True, cwd=cwd)
    if result.returncode != 0:
        print(f"[WARN] cmd failed: {' '.join(args)} → {result.stderr.strip()}")
    return result.stdout.strip()

def load_state():
    if STATE_FILE.exists():
        with open(STATE_FILE) as f:
            return json.load(f)
    return {}

def save_state(state):
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = STATE_FILE.with_suffix(".tmp")
    with open(tmp, "w") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)
    tmp.rename(STATE_FILE)
    print(f"[{now()}] state.json updated")

# ─── DATA COLLECTION (free, no LLM) ──────────────────────

def get_openrouter_cost(state):
    """Estimate OpenRouter cost from environment/config — cheap API call."""
    try:
        api_key = os.environ.get("OPENROUTER_API_KEY", "")
        if not api_key or api_key == "***":
            return state.get("money", {}).get("openrouterCostMonth", 0.0)
        # Use OpenRouter API to get usage
        import urllib.request
        req = urllib.request.Request(
            "https://openrouter.ai/api/v1/usage",
            headers={"Authorization": f"Bearer {api_key}"}
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read())
            total = data.get("total", {})
            month_cost = total.get("total_cost", 0)
            today_cost = total.get("daily_costs", [{}])
            if today_cost:
                today_cost = today_cost[-1].get("cost", 0)
            return float(month_cost), float(today_cost)
    except Exception as e:
        print(f"[WARN] Could not fetch OpenRouter cost: {e}")
        return 0.0, 0.0

def collect():
    state = load_state()

    # ── Basic refresh
    state["updatedAt"] = now()

    # ── OpenRouter cost
    try:
        month_cost, today_cost = get_openrouter_cost(state)
        if "money" not in state:
            state["money"] = {}
        state["money"]["openrouterCostMonth"] = round(month_cost, 2)
        state["money"]["openrouterCostToday"] = round(today_cost, 2)
    except Exception:
        pass

    # ── Mark agents as idle unless they were recently active
    # (Agents report in via a different mechanism — this just resets stale ones)
    for agent in state.get("agents", []):
        if agent.get("status") == "running":
            # Check if updated recently
            updated = agent.get("updatedAt", "")
            if updated:
                try:
                    from datetime import datetime
                    last = datetime.fromisoformat(updated.replace("Z", "+00:00"))
                    age = datetime.now(TZ) - last
                    if age.total_seconds() > 3600:  # stale after 1h
                        agent["status"] = "idle"
                        agent["currentTask"] = "Aguardando tarefa"
                except Exception:
                    pass

    save_state(state)
    return state

# ─── GIT PUSH ────────────────────────────────────────────
def git_push():
    """Push state.json to GitHub — triggers Vercel rebuild."""
    try:
        cmd("git", "config", "--global", "user.email", "hermes@felipe.systems", cwd=REPO_DIR)
        cmd("git", "config", "--global", "user.name", "Hermes Agent", cwd=REPO_DIR)
        cmd("git", "add", "public/state.json", cwd=REPO_DIR)
        result = cmd("git", "diff", "--cached", "--stat", cwd=REPO_DIR)
        if not result:
            print("[INFO] No changes to push")
            return
        cmd("git", "commit", "-m", f"chore: auto-update state {now()}", cwd=REPO_DIR)
        cmd("git", "push", "origin", "main", cwd=REPO_DIR)
        print(f"[{now()}] Pushed to GitHub — Vercel will rebuild")
    except Exception as e:
        print(f"[ERROR] Git push failed: {e}")

if __name__ == "__main__":
    print(f"[{now()}] === Mission Control State Update ===")
    collect()
    git_push()
    print(f"[{now()}] === Done ===")
