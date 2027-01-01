import http.server
import io
import json
import os
import socket
import socketserver
import subprocess
import threading
import time
import urllib.parse
import urllib.request
import wave
import webbrowser
import winsound
from piper.voice import PiperVoice, SynthesisConfig

PORT = 8080
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(ROOT_DIR, "tts-models")
TTS_CACHE = {}
LOADED_VOICES = {}
TV_SYNC_LOCK = threading.Lock()
TV_SYNC_STATE = {
    "ts": 0,
    "tvShowConfig": None,
    "tvShowEvent": None,
    "announcement": None,
}


def get_lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"

VOICE_FILES = {
    "alvaro": os.path.join(MODELS_DIR, "es_ES-sharvard-medium.onnx"),
    "sharvard": os.path.join(MODELS_DIR, "es_ES-sharvard-medium.onnx"),
}

def get_piper_voice(voice_key):
    path = VOICE_FILES.get(voice_key, VOICE_FILES["alvaro"])
    if path not in LOADED_VOICES:
        print(f"[Piper] Cargando modelo neuronal: {os.path.basename(path)}...", flush=True)
        LOADED_VOICES[path] = PiperVoice.load(path)
    return LOADED_VOICES[path]

def synth_piper_wav(text, voice_key, rate_val=0.96):
    voice = get_piper_voice(voice_key)
    try:
        r = max(0.80, min(1.15, float(rate_val)))
    except Exception:
        r = 0.96
    # Voz de cabina española (Sharvard): tono 100% estable sin saltos agudos ni picos de volumen
    syn_cfg = SynthesisConfig(
        speaker_id=0,
        length_scale=round(1.0 / r, 3),
        noise_scale=0.35,
        noise_w_scale=0.50,
        normalize_audio=True,
        volume=0.95,
        sentence_silence=0.45,
    )
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        voice.synthesize_wav(text, wf, syn_config=syn_cfg)
    return buf.getvalue()

class TvHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Expose-Headers", "X-Played-Native, X-Audio-Duration-Ms")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/tv-sync":
            with TV_SYNC_LOCK:
                body = json.dumps(TV_SYNC_STATE).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            payload = json.loads(raw.decode("utf-8"))
        except Exception:
            payload = {}

        if parsed.path == "/api/tv-sync":
            now_ms = int(time.time() * 1000)
            with TV_SYNC_LOCK:
                if "tvShowConfig" in payload:
                    TV_SYNC_STATE["tvShowConfig"] = payload["tvShowConfig"]
                if "tvShowEvent" in payload:
                    TV_SYNC_STATE["tvShowEvent"] = payload["tvShowEvent"]
                if "announcement" in payload:
                    TV_SYNC_STATE["announcement"] = payload["announcement"]
                TV_SYNC_STATE["ts"] = now_ms
                body = json.dumps({"ok": True, "ts": now_ms}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        if parsed.path == "/api/tts-stop":
            try:
                winsound.PlaySound(None, winsound.SND_PURGE)
            except Exception:
                pass
            self.send_response(200)
            self.end_headers()
            return

        if parsed.path == "/api/tts-free":
            text = str(payload.get("text") or "").strip()
            voice_key = str(payload.get("voice") or "alvaro").lower()
            rate = payload.get("rate", 0.98)
            if not text:
                self.send_response(400)
                self.end_headers()
                return

            cache_key = f"{voice_key}|{rate}|{text}"
            audio_bytes = TTS_CACHE.get(cache_key)
            if audio_bytes is None:
                try:
                    audio_bytes = synth_piper_wav(text, voice_key, rate)
                    if len(TTS_CACHE) > 80:
                        TTS_CACHE.pop(next(iter(TTS_CACHE)))
                    TTS_CACHE[cache_key] = audio_bytes
                    print(f"[Piper IA OK] {voice_key} (rate={rate}) -> {len(audio_bytes)} bytes WAV", flush=True)
                except Exception as e:
                    print(f"[Piper IA ERR] {e}", flush=True)
                    self.send_response(500)
                    self.end_headers()
                    self.wfile.write(str(e).encode("utf-8"))
                    return

            duration_ms = 4000
            try:
                with wave.open(io.BytesIO(audio_bytes), "rb") as wf:
                    frames = wf.getnframes()
                    fr = wf.getframerate() or 22050
                    duration_ms = max(1500, int((frames / float(fr)) * 1000))
            except Exception:
                pass

            played_native = False
            client_ip = (self.client_address[0] if self.client_address else "")
            is_loopback = client_ip in ("127.0.0.1", "::1", "localhost")
            if is_loopback and not payload.get("silent"):
                try:
                    winsound.PlaySound(None, winsound.SND_PURGE)
                    winsound.PlaySound(audio_bytes, winsound.SND_MEMORY | winsound.SND_ASYNC)
                    played_native = True
                except Exception as e:
                    print(f"[WinSound ERR] {e}", flush=True)

            self.send_response(200)
            self.send_header("Content-Type", "audio/wav")
            self.send_header("Content-Length", str(len(audio_bytes)))
            self.send_header("X-Played-Native", "1" if played_native else "0")
            self.send_header("X-Audio-Duration-Ms", str(duration_ms))
            self.end_headers()
            self.wfile.write(audio_bytes)
            return

        if parsed.path == "/api/tts":
            vid = payload.get("voiceId") or "w2aoLOMSUpDt3YQislu1"
            api_key = payload.get("apiKey") or ""
            el_body = json.dumps({
                "text": str(payload.get("text") or ""),
                "model_id": "eleven_flash_v2_5",
                "voice_settings": {"stability": 0.42, "similarity_boost": 0.82, "style": 0.55, "use_speaker_boost": True}
            }).encode("utf-8")
            req = urllib.request.Request(
                f"https://api.elevenlabs.io/v1/text-to-speech/{urllib.parse.quote(vid)}",
                data=el_body,
                headers={"xi-api-key": api_key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=20) as resp:
                    audio_bytes = resp.read()
                self.send_response(200)
                self.send_header("Content-Type", "audio/mpeg")
                self.send_header("Content-Length", str(len(audio_bytes)))
                self.end_headers()
                self.wfile.write(audio_bytes)
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(str(e).encode("utf-8"))
            return

        self.send_response(404)
        self.end_headers()

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
            pass

    def log_message(self, format, *args):
        pass

if __name__ == "__main__":
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    lan_ip = get_lan_ip()
    with socketserver.ThreadingTCPServer(("0.0.0.0", PORT), TvHandler) as httpd:
        print(f"Servidor TV + Voz IA Local HD (Piper) activo:", flush=True)
        print(f"  - Este PC (HDMI):   http://localhost:{PORT}/tv.html", flush=True)
        print(f"  - Red Wi-Fi / LAN:  http://{lan_ip}:{PORT}/tv.html", flush=True)
        print(f"  - Panel Admin LAN:  http://{lan_ip}:{PORT}/admin.html", flush=True)
        print("100% compatible con modo Local (sin Internet) y modo Internet (Firebase). No cierres esta ventana.", flush=True)
        threading.Thread(target=lambda: get_piper_voice("alvaro"), daemon=True).start()
        try:
            subprocess.Popen(["cmd", "/c", "start", "", "msedge", "--autoplay-policy=no-user-gesture-required", f"http://localhost:{PORT}/tv.html"])
        except Exception:
            webbrowser.open(f"http://localhost:{PORT}/tv.html")
        httpd.serve_forever()
