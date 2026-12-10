"""Records every line in website/mac/lines.js with Kokoro (voice Bella) into website/mac/voice/<id>.mp3.
Needs: pip install kokoro-onnx soundfile, ffmpeg, and kokoro-v1.0.onnx + voices-v1.0.bin (github.com/thewh1teagle/kokoro-onnx releases).
Usage: python3 scripts/make-website-voice.py <folder with the model files> [--only id,id]"""
import json, os, subprocess, sys, tempfile
import soundfile
from kokoro_onnx import Kokoro

here = os.path.dirname(os.path.abspath(__file__))
site = os.path.join(here, '..', 'website', 'mac')
model_folder = sys.argv[1]
only = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None
text = open(os.path.join(site, 'lines.js'), encoding='utf-8').read()
lines = json.loads(text[text.index('{'):text.rindex('}') + 1])
kokoro = Kokoro(os.path.join(model_folder, 'kokoro-v1.0.onnx'), os.path.join(model_folder, 'voices-v1.0.bin'))
out = os.path.join(site, 'voice')
os.makedirs(out, exist_ok=True)
for line_id, value in lines.items():
    if only and line_id not in only:
        continue
    spoken = value[1] if isinstance(value, list) else value
    samples, rate = kokoro.create(spoken, voice='af_bella', speed=1.05, lang='en-us')
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as wav:
        soundfile.write(wav.name, samples, rate)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav.name, '-ac', '1', '-ar', '24000', '-b:a', '48k', os.path.join(out, line_id + '.mp3')], check=True)
    os.unlink(wav.name)
    print('recorded', line_id)
