import sys
import os
from PyQt6.QtWidgets import QApplication, QSystemTrayIcon, QMenu, QMessageBox
from PyQt6.QtGui import QIcon, QAction
from src.config import load_config
from src.setup_ui import SetupUI
from src.screen_capture import ScreenMonitor
from src.notification_ui import ThreatNotification

class IraqiAwareApp:
    def __init__(self, app):
        self.app = app
        self.config = load_config()
        self.monitor = None
        self.notifications = []

        # Check if first run
        if self.config.get("first_run", True):
            self.setup_ui = SetupUI()
            self.setup_ui.show()
            # Wait for setup to finish
            self.setup_ui.save_btn.clicked.connect(self.start_monitoring_after_setup)
        else:
            self.start_monitoring()

        self.init_tray()

    def init_tray(self):
        # We need an icon for the tray to work properly
        # For now, we will use a fallback empty icon if no icon file exists
        self.tray = QSystemTrayIcon()
        icon = QIcon.fromTheme("security-high", QIcon("icon.png"))
        self.tray.setIcon(icon)
        self.tray.setToolTip("Iraqi Aware by Neuroshield Team")

        # Create menu
        self.menu = QMenu()

        self.action_pause = QAction("Pause Monitoring")
        self.action_pause.triggered.connect(self.toggle_pause)
        self.menu.addAction(self.action_pause)

        self.action_settings = QAction("Settings")
        self.action_settings.triggered.connect(self.open_settings)
        self.menu.addAction(self.action_settings)

        self.menu.addSeparator()

        self.action_exit = QAction("Exit")
        self.action_exit.triggered.connect(self.exit_app)
        self.menu.addAction(self.action_exit)

        self.tray.setContextMenu(self.menu)
        self.tray.show()

        # Give feedback to user
        self.tray.showMessage(
            "Iraqi Aware Started",
            "Screen monitoring is running in the background.",
            QSystemTrayIcon.MessageIcon.Information,
            2000
        )

    def start_monitoring_after_setup(self):
        # Allow the config to update
        self.config = load_config()
        self.start_monitoring()

    def start_monitoring(self):
        if not self.monitor:
            self.monitor = ScreenMonitor()
            self.monitor.threat_detected.connect(self.show_notification)
        self.monitor.start()

    def toggle_pause(self):
        if self.monitor and self.monitor.running:
            self.monitor.stop()
            self.action_pause.setText("Resume Monitoring")
            self.tray.setIcon(QIcon.fromTheme("security-medium", QIcon("icon_paused.png")))
        else:
            if self.monitor:
                self.monitor.start()
            self.action_pause.setText("Pause Monitoring")
            self.tray.setIcon(QIcon.fromTheme("security-high", QIcon("icon.png")))

    def open_settings(self):
        self.setup_ui = SetupUI()
        self.setup_ui.show()
        self.setup_ui.save_btn.clicked.connect(self.restart_monitoring)

    def restart_monitoring(self):
        if self.monitor:
            self.monitor.stop()
        self.config = load_config()
        self.monitor = ScreenMonitor()
        self.monitor.threat_detected.connect(self.show_notification)
        self.monitor.start()

    def show_notification(self, threat_data):
        # We store notification in a list so it doesn't get garbage collected
        notif = ThreatNotification(threat_data)
        notif.show()
        self.notifications.append(notif)

        # Cleanup old references
        self.notifications = [n for n in self.notifications if n.isVisible()]

    def exit_app(self):
        if self.monitor:
            self.monitor.stop()
        self.app.quit()

if __name__ == "__main__":
    app = QApplication(sys.argv)
    app.setQuitOnLastWindowClosed(False)
    main_app = IraqiAwareApp(app)
    sys.exit(app.exec())
