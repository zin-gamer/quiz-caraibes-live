# Petit serveur de voix : lit une ligne JSON {"id":..,"text":..} sur stdin, écrit une ligne JSON {"id":..,"wav":base64} sur stdout.
import sys, json, io, wave, base64, os, warnings
warnings.filterwarnings("ignore")
from piper.voice import PiperVoice
HERE = os.path.dirname(os.path.abspath(__file__))
voice = PiperVoice.load(os.path.join(HERE, "voices", "fr_FR-tom-medium.int8.onnx"),
                        config_path=os.path.join(HERE, "voices", "fr_FR-tom-medium.onnx.json"))
for line in sys.stdin:
    try:
        req = json.loads(line)
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wf:
            voice.synthesize_wav(req["text"], wf)
        out = {"id": req["id"], "wav": base64.b64encode(buf.getvalue()).decode()}
    except Exception as e:
        out = {"id": req.get("id"), "error": str(e)}
    sys.stdout.write(json.dumps(out) + "\n"); sys.stdout.flush()
