import os
import json
from pathlib import Path

CONFIG_FILE = Path.home() / ".cyber_monitor_config.json"

DEFAULT_CONFIG = {
    "first_run": True,
    "ai_provider": "openai",  # "openai", "ollama", "nvidia"
    "openai_api_key": "",
    "nvidia_api_key": "",
    "ollama_url": "http://localhost:11434/api/generate",
    "ollama_model": "llava",
    "capture_interval_seconds": 10
}

def load_config():
    if not CONFIG_FILE.exists():
        return DEFAULT_CONFIG.copy()
    try:
        with open(CONFIG_FILE, "r") as f:
            config = json.load(f)
            # Merge with defaults to ensure all keys exist
            merged = DEFAULT_CONFIG.copy()
            merged.update(config)
            return merged
    except Exception:
        return DEFAULT_CONFIG.copy()

def save_config(config):
    try:
        with open(CONFIG_FILE, "w") as f:
            json.dump(config, f, indent=4)
    except Exception as e:
        print(f"Error saving config: {e}")
