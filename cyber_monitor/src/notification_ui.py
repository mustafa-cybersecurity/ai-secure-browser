import sys
from PyQt6.QtWidgets import QWidget, QVBoxLayout, QLabel, QPushButton, QHBoxLayout, QGraphicsOpacityEffect
from PyQt6.QtCore import Qt, QTimer, QPropertyAnimation, QRect
from PyQt6.QtGui import QScreen, QIcon

class ThreatNotification(QWidget):
    def __init__(self, threat_data):
        super().__init__()
        # Ensure it acts as a tool (no taskbar icon) and stays on top, frameless
        self.setWindowFlags(
            Qt.WindowType.Tool |
            Qt.WindowType.FramelessWindowHint |
            Qt.WindowType.WindowStaysOnTopHint
        )
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground)

        self.threat_data = threat_data
        self.init_ui()
        self.position_on_screen()

        # Auto-close timer (e.g. 15 seconds)
        self.timer = QTimer(self)
        self.timer.setSingleShot(True)
        self.timer.timeout.connect(self.fade_out)
        self.timer.start(15000)

    def init_ui(self):
        severity = self.threat_data.get("severity", "low").lower()
        title = self.threat_data.get("title", "Security Notice")
        advice = self.threat_data.get("advice", "Please be cautious.")

        # Colors based on severity
        bg_color = "#313244" # Default dark
        border_color = "#89b4fa" # Default low (blue)
        if severity == "medium":
            border_color = "#f9e2af" # Yellow
        elif severity == "high":
            border_color = "#f38ba8" # Red
            bg_color = "#453244" # Slightly reddish dark

        self.setStyleSheet(f"""
            QWidget#MainWidget {{
                background-color: {bg_color};
                border-left: 5px solid {border_color};
                border-radius: 8px;
            }}
            QLabel {{
                color: #cdd6f4;
                font-family: Arial, sans-serif;
            }}
            QPushButton {{
                background-color: transparent;
                color: #a6adc8;
                font-weight: bold;
                border: none;
                font-size: 16px;
            }}
            QPushButton:hover {{
                color: #f38ba8;
            }}
        """)

        # Main wrapper
        self.main_widget = QWidget(self)
        self.main_widget.setObjectName("MainWidget")

        layout = QVBoxLayout(self)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.addWidget(self.main_widget)

        inner_layout = QVBoxLayout(self.main_widget)

        # Header (Title + Close Button)
        header_layout = QHBoxLayout()
        title_label = QLabel(title)
        title_label.setStyleSheet(f"font-size: 16px; font-weight: bold; color: {border_color};")
        title_label.setWordWrap(True)

        close_btn = QPushButton("✕")
        close_btn.setFixedSize(24, 24)
        close_btn.clicked.connect(self.fade_out)

        header_layout.addWidget(title_label)
        header_layout.addStretch()
        header_layout.addWidget(close_btn)

        # Body (Advice)
        advice_label = QLabel(advice)
        advice_label.setWordWrap(True)
        advice_label.setStyleSheet("font-size: 13px; margin-top: 5px;")

        inner_layout.addLayout(header_layout)
        inner_layout.addWidget(advice_label)

        self.resize(350, 120)

        # Setup fade-in effect
        self.opacity_effect = QGraphicsOpacityEffect(self)
        self.setGraphicsEffect(self.opacity_effect)
        self.animation = QPropertyAnimation(self.opacity_effect, b"opacity")
        self.animation.setDuration(300)
        self.animation.setStartValue(0.0)
        self.animation.setEndValue(1.0)
        self.animation.start()

    def position_on_screen(self):
        screen = self.screen().availableGeometry()
        # Bottom right corner, with some margin
        x = screen.width() - self.width() - 20
        y = screen.height() - self.height() - 20
        self.move(x, y)

    def fade_out(self):
        self.animation.setDirection(QPropertyAnimation.Direction.Backward)
        self.animation.finished.connect(self.close)
        self.animation.start()

    def mousePressEvent(self, event):
        # Allow dragging or dismiss on click
        self.fade_out()

if __name__ == "__main__":
    from PyQt6.QtWidgets import QApplication
    app = QApplication(sys.argv)
    mock_data = {
        "severity": "high",
        "title": "Phishing Attempt Detected!",
        "advice": "Do not enter your password. This URL does not match the official login page."
    }
    notif = ThreatNotification(mock_data)
    notif.show()
    sys.exit(app.exec())
