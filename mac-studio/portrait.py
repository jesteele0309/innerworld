"""Optional, offline research preview. No package or model downloads."""
import hashlib
from pathlib import Path
import subprocess
import sys

SIZE = 512 * 512 * 3
MODEL = Path(__file__).resolve().parents[2] / 'local/models/GFPGANv1.4.onnx'
DIGEST = '15c36ba1a8304e077a9d99954427eac3fb604bb790636dd5e34e72cdeb0830d8'


def preview(crop):
    if len(crop) != SIZE:
        raise ValueError()
    proc = subprocess.run([sys.executable, '-IB', str(Path(__file__).resolve())],
                          input=crop, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                          timeout=90, check=True)
    if len(proc.stdout) != SIZE:
        raise ValueError()
    return proc.stdout


def infer(crop):
    import numpy as np
    import onnxruntime as ort

    with MODEL.open('rb') as stream:
        if hashlib.file_digest(stream, 'sha256').hexdigest() != DIGEST:
            raise ValueError()
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    opts.inter_op_num_threads = 1
    opts.enable_cpu_mem_arena = False
    session = ort.InferenceSession(str(MODEL), opts, providers=['CPUExecutionProvider'])
    frame = np.frombuffer(crop, dtype=np.uint8).reshape(512, 512, 3)
    tensor = frame.transpose(2, 0, 1)[None].astype(np.float32) / 127.5 - 1
    out, = session.run(['output'], {'input': tensor})
    if out.shape != (1, 3, 512, 512) or not np.isfinite(out).all():
        raise ValueError()
    rgb = (out[0].transpose(1, 2, 0) + 1) * 127.5
    return np.rint(rgb.clip(0, 255)).astype(np.uint8).tobytes()


if __name__ == '__main__':
    sys.stdout.buffer.write(infer(sys.stdin.buffer.read(SIZE + 1)))
