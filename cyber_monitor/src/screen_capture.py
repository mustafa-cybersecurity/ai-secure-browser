import time
import threading
from mss import mss
from PIL import Image
from PyQt6.QtCore import QObject, pyqtSignal
from src.ai_analyzer import AIAnalyzer
from src.config import load_config

class ScreenMonitor(QObject):
    # Signals to communicate with the GUI thread
    threat_detected = pyqtSignal(dict)

    def __init__(self):
        super().__init__()
        self.config = load_config()
        self.interval = self.config.get("capture_interval_seconds", 10)
        self.running = False
        self.thread = None
        self.analyzer = AIAnalyzer()
        self.sct = mss()

    def start(self):
        if not self.running:
            self.running = True
            self.thread = threading.Thread(target=self._monitor_loop, daemon=True)
            self.thread.start()

    def stop(self):
        self.running = False
        if self.thread:
            self.thread.join(timeout=2.0)

    def _monitor_loop(self):
        while self.running:
            try:
                # Capture primary monitor
                monitor = self.sct.monitors[1]  # 0 is all monitors combined, 1 is primary
                sct_img = self.sct.grab(monitor)

                # Convert to PIL Image
                img = Image.frombytes("RGB", sct_img.size, sct_img.bgra, "raw", "BGRX")

                # Analyze image
                result = self.analyzer.analyze_image(img)

                if result and result.get("severity") in ["low", "medium", "high"]:
                    self.threat_detected.emit(result)

            except Exception as e:
                print(f"Error in monitor loop: {e}")

            # Sleep for interval
            for _ in range(self.interval):
                if not self.running:
                    break
                time.sleep(1)
