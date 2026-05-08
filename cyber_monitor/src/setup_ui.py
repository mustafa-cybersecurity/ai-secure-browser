import sys
from PyQt6.QtWidgets import (
    QApplication, QWidget, QVBoxLayout, QHBoxLayout, QLabel,
    QLineEdit, QComboBox, QPushButton, QMessageBox, QFormLayout, QStackedWidget
)
from PyQt6.QtCore import Qt
from src.config import load_config, save_config

class SetupUI(QWidget):
    def __init__(self):
        super().__init__()
        self.config = load_config()
        self.init_ui()

    def init_ui(self):
        self.setWindowTitle("Iraqi Aware by Neuroshield Team - Setup")
        self.resize(500, 350)
        self.setStyleSheet("""
            QWidget {
                background-color: #1e1e2e;
                color: #cdd6f4;
                font-family: Arial, sans-serif;
            }
            QLabel {
                font-size: 14px;
            }
            QLineEdit, QComboBox {
                background-color: #313244;
                border: 1px solid #45475a;
                border-radius: 4px;
                padding: 6px;
                color: #cdd6f4;
            }
            QPushButton {
                background-color: #89b4fa;
                color: #1e1e2e;
                border: none;
                border-radius: 4px;
                padding: 8px 16px;
                font-weight: bold;
            }
            QPushButton:hover {
                background-color: #b4befe;
            }
        """)

        layout = QVBoxLayout()
        self.setLayout(layout)

        title = QLabel("Welcome to Iraqi Aware by Neuroshield Team!")
        title.setStyleSheet("font-size: 20px; font-weight: bold; margin-bottom: 10px;")
        title.setAlignment(Qt.AlignmentFlag.AlignCenter)
        layout.addWidget(title)

        desc = QLabel("Please configure your AI Vision Provider to analyze screenshots for threats.")
        desc.setWordWrap(True)
        desc.setAlignment(Qt.AlignmentFlag.AlignCenter)
        layout.addWidget(desc)

        # Provider selection
        provider_layout = QHBoxLayout()
        provider_label = QLabel("AI Provider:")
        self.provider_combo = QComboBox()
        self.provider_combo.addItems(["OpenAI", "Ollama (Local)", "NVIDIA"])
        self.provider_combo.currentTextChanged.connect(self.on_provider_changed)

        provider_layout.addWidget(provider_label)
        provider_layout.addWidget(self.provider_combo)
        layout.addLayout(provider_layout)

        # Stacked widget for provider-specific inputs
        self.stacked_inputs = QStackedWidget()
        layout.addWidget(self.stacked_inputs)

        # OpenAI
        self.openai_widget = QWidget()
        openai_layout = QFormLayout()
        self.openai_api_key = QLineEdit()
        self.openai_api_key.setEchoMode(QLineEdit.EchoMode.Password)
        openai_layout.addRow("API Key:", self.openai_api_key)
        self.openai_widget.setLayout(openai_layout)

        # Ollama
        self.ollama_widget = QWidget()
        ollama_layout = QFormLayout()
        self.ollama_url = QLineEdit()
        self.ollama_model = QLineEdit()
        ollama_layout.addRow("Ollama URL:", self.ollama_url)
        ollama_layout.addRow("Model Name:", self.ollama_model)
        self.ollama_widget.setLayout(ollama_layout)

        # NVIDIA
        self.nvidia_widget = QWidget()
        nvidia_layout = QFormLayout()
        self.nvidia_api_key = QLineEdit()
        self.nvidia_api_key.setEchoMode(QLineEdit.EchoMode.Password)
        nvidia_layout.addRow("API Key:", self.nvidia_api_key)
        self.nvidia_widget.setLayout(nvidia_layout)

        self.stacked_inputs.addWidget(self.openai_widget) # Index 0
        self.stacked_inputs.addWidget(self.ollama_widget) # Index 1
        self.stacked_inputs.addWidget(self.nvidia_widget) # Index 2

        # Populate with existing config if any
        self.openai_api_key.setText(self.config.get("openai_api_key", ""))
        self.ollama_url.setText(self.config.get("ollama_url", "http://localhost:11434/api/generate"))
        self.ollama_model.setText(self.config.get("ollama_model", "llava"))
        self.nvidia_api_key.setText(self.config.get("nvidia_api_key", ""))

        provider = self.config.get("ai_provider", "openai")
        if provider == "openai":
            self.provider_combo.setCurrentText("OpenAI")
        elif provider == "ollama":
            self.provider_combo.setCurrentText("Ollama (Local)")
        elif provider == "nvidia":
            self.provider_combo.setCurrentText("NVIDIA")

        self.on_provider_changed(self.provider_combo.currentText())

        # Buttons
        btn_layout = QHBoxLayout()
        self.save_btn = QPushButton("Save & Start")
        self.save_btn.clicked.connect(self.save_and_start)
        btn_layout.addStretch()
        btn_layout.addWidget(self.save_btn)
        layout.addLayout(btn_layout)

    def on_provider_changed(self, text):
        if text == "OpenAI":
            self.stacked_inputs.setCurrentIndex(0)
        elif text == "Ollama (Local)":
            self.stacked_inputs.setCurrentIndex(1)
        elif text == "NVIDIA":
            self.stacked_inputs.setCurrentIndex(2)

    def save_and_start(self):
        provider_text = self.provider_combo.currentText()
        provider_key = "openai"
        if provider_text == "Ollama (Local)":
            provider_key = "ollama"
        elif provider_text == "NVIDIA":
            provider_key = "nvidia"

        self.config["ai_provider"] = provider_key
        self.config["openai_api_key"] = self.openai_api_key.text()
        self.config["ollama_url"] = self.ollama_url.text()
        self.config["ollama_model"] = self.ollama_model.text()
        self.config["nvidia_api_key"] = self.nvidia_api_key.text()
        self.config["first_run"] = False

        save_config(self.config)
        self.close()

if __name__ == '__main__':
    app = QApplication(sys.argv)
    window = SetupUI()
    window.show()
    sys.exit(app.exec())
