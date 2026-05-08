import base64
import json
import requests
from io import BytesIO
from openai import OpenAI
from src.config import load_config

PROMPT = """
You are a cybersecurity expert monitoring a user's screen.
Analyze this screenshot and identify any potential security threats.
Look for things like:
- Phishing emails or websites
- Suspicious downloads
- Weak passwords being typed in plaintext
- Scam warnings or fake tech support popups

If there is NO threat, reply with exactly: {"severity": "none"}

If there IS a threat, reply with a JSON object exactly like this:
{
  "severity": "low", // "low", "medium", or "high"
  "title": "Short title of the threat",
  "advice": "1-2 sentences of professional advice on what to do"
}

Ensure your response is valid JSON only.
"""

class AIAnalyzer:
    def __init__(self):
        self.config = load_config()

    def analyze_image(self, image_pillow):
        buffered = BytesIO()
        image_pillow.save(buffered, format="JPEG")
        img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")

        provider = self.config.get("ai_provider", "openai")

        try:
            if provider == "openai":
                return self._analyze_openai(img_str)
            elif provider == "ollama":
                return self._analyze_ollama(img_str)
            elif provider == "nvidia":
                return self._analyze_nvidia(img_str)
            else:
                return {"severity": "none"}
        except Exception as e:
            print(f"Error during AI analysis: {e}")
            return {"severity": "none"}

    def _analyze_openai(self, img_b64):
        api_key = self.config.get("openai_api_key", "")
        if not api_key:
            return {"severity": "none"}

        client = OpenAI(api_key=api_key)

        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": PROMPT},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/jpeg;base64,{img_b64}"
                            }
                        }
                    ]
                }
            ],
            max_tokens=300
        )

        content = response.choices[0].message.content
        return self._parse_json_response(content)

    def _analyze_ollama(self, img_b64):
        url = self.config.get("ollama_url", "http://localhost:11434/api/generate")
        model = self.config.get("ollama_model", "llava")

        payload = {
            "model": model,
            "prompt": PROMPT,
            "images": [img_b64],
            "stream": False
        }

        resp = requests.post(url, json=payload, timeout=30)
        resp.raise_for_status()
        data = resp.json()

        return self._parse_json_response(data.get("response", ""))

    def _analyze_nvidia(self, img_b64):
        api_key = self.config.get("nvidia_api_key", "")
        if not api_key:
            return {"severity": "none"}

        # Using NVIDIA NGC API for multimodal models (e.g., nv-llama-3.2-vision)
        invoke_url = "https://ai.api.nvidia.com/v1/gr/meta/llama-3.2-90b-vision-instruct/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Accept": "application/json",
        }

        payload = {
            "model": "meta/llama-3.2-90b-vision-instruct",
            "messages": [
                {
                    "role": "user",
                    "content": f'{PROMPT} <img src="data:image/jpeg;base64,{img_b64}" />'
                }
            ],
            "max_tokens": 300,
            "temperature": 0.2,
            "top_p": 0.7
        }

        resp = requests.post(invoke_url, headers=headers, json=payload, timeout=30)
        resp.raise_for_status()
        data = resp.json()

        content = data['choices'][0]['message']['content']
        return self._parse_json_response(content)

    def _parse_json_response(self, text):
        # Find JSON block in the text
        try:
            text = text.strip()
            if text.startswith("```json"):
                text = text[7:]
            if text.startswith("```"):
                text = text[3:]
            if text.endswith("```"):
                text = text[:-3]

            start_idx = text.find("{")
            end_idx = text.rfind("}") + 1
            if start_idx != -1 and end_idx != 0:
                json_str = text[start_idx:end_idx]
                return json.loads(json_str)
        except json.JSONDecodeError:
            pass
        return {"severity": "none"}
