"""Run one offline, single-image SD 1.5 job with a fixed local executable and model."""
import struct
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / 'local'
ENGINE = ROOT / 'sd' / 'sd-cli'
MODEL = ROOT / 'models' / 'studio.gguf'
SIZES = {'square': (512, 512), 'portrait': (384, 512), 'landscape': (512, 384)}


def validate(job):
    if not isinstance(job, dict) or set(job) != {'prompt', 'seed', 'shape'}:
        raise ValueError('Invalid request')
    text, seed, shape = job['prompt'], job['seed'], job['shape']
    if not isinstance(text, str) or not 3 <= len(text.strip()) <= 720 or '\0' in text or '<' in text:
        raise ValueError('Invalid prompt')
    if type(seed) is not int or not 0 <= seed <= 4294967295 or shape not in SIZES:
        raise ValueError('Invalid settings')
    return text.strip(), seed, SIZES[shape]


def generate(job, quick=False):
    text, seed, (width, height) = validate(job)
    with tempfile.TemporaryDirectory(prefix='iw-') as private:
        prompt = Path(private) / 'words.txt'
        target = Path(private) / 'study.png'
        if quick:
            text += ' <lora:lcm:1>'
        prompt.write_text(text, encoding='utf-8')
        cmd = [str(ENGINE), '-m', str(MODEL), '--backend', 'cpu', '--mmap', '-t', '2',
               '--vae-tiling', '--vae-tile-size', '192x192', '--disable-image-metadata',
               '-W', str(width), '-H', str(height), '-s', str(seed),
               '--prompt-file', str(prompt), '-o', str(target)]
        if quick:
            cmd += ['--steps', '4', '--sampling-method', 'lcm', '--scheduler', 'lcm',
                    '--cfg-scale', '1', '--lora-model-dir', str(ROOT / 'adapters'),
                    '--lora-apply-mode', 'forward']
        else:
            cmd += ['--steps', '14', '--sampling-method', 'euler_a', '--cfg-scale', '7']
        subprocess.run(cmd, cwd=private, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                       stderr=subprocess.DEVNULL, check=True, timeout=1800,
                       env={'HOME': private, 'TMPDIR': private, 'PATH': '/usr/bin:/bin'})
        data = target.read_bytes()
        if (not data.startswith(b'\x89PNG\r\n\x1a\n') or len(data) > 3000000 or
                data[16:24] != struct.pack('>II', width, height)):
            raise ValueError('Invalid image')
        return data
