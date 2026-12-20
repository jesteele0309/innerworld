# Generative model registry

Versioned, capability-aware record based on the public repository renderer. Device-specific results and artist-owned model artifacts belong in authorized private storage.

| Engine / mode | Observed or reported | Cost / limitations |
| --- | --- | --- |
| Local stable-diffusion.cpp + SD 1.5 quantized q4_0 GGUF | `render.py`: pinned local sd-cli, CPU, fixed 512×512 / 384×512 / 512×384; quick 4-step LCM LoRA, detailed 14-step Euler ancestral. Input prompt/seed/shape; validates bounded PNG output. README records binary/model release and checksums. | No provider calls when truly offline. Measure actual feasibility on an authorized test device; do not assume total system RAM or other hardware performance. |
| On-device draft variations | `draft-model.js` and canvas UI | Existing-image studies; not unrestricted text-to-image. Check treatment and preservation in actual source. |
| Hosted provider / personal adapter | Hosted APIs and validation route exist; actual access/price must be confirmed | Optional potentially billable. Disabled in no-spending mode. No live requests/training. |
| IP-Adapter / ControlNet | Research candidates; upstream support depends on pipeline and version | Not implemented or benchmarked by this kit. May need additional weights or memory. |
| Draw Things / ComfyUI / MLX and newer quantized diffusion families | Candidate engines/workflows | Do not install/download until license, disk/memory, time, compatibility and cost are approved. |

## Registration criteria
For any candidate record: engine and package version/commit, model ID/revision/checksum, license and allowed product uses, source link, tokenizer/adapter requirements, supported operations (text-to-image, reference/style, img2img, mask, negatives, seed), file sizes, target hardware, peak process/system pressure, wall time, dimensions, seed determinism and storage path. Record provider costs separately from local time. Document research and validation date.

Use a pinned known-good binary and hash; do not automatically fetch latest on startup. Prefer benchmark of a small controlled candidate over doubling the model stack. No training on any target device without feasibility, licensing, consent and resource checks. Real resource pressure: stop rather than retry; allow only one generation at a time.

### Official research starting points
- https://github.com/leejet/stable-diffusion.cpp
- https://github.com/leejet/stable-diffusion.cpp/releases
- https://huggingface.co/docs/hub/model-cards
- https://huggingface.co/docs/diffusers/using-diffusers/ip_adapter
- https://github.com/Comfy-Org/ComfyUI
- https://drawthings.ai/
- https://github.com/ml-explore/mlx-examples

## Optional face reconstruction · private evaluation only

[GFPGAN v1.4](https://github.com/TencentARC/GFPGAN) via the [HowToSD ONNX export](https://huggingface.co/HowToSD/GFPGAN-ONNX/tree/ae7b761a0dd6da7ccd7d1f02cc584a2f1df39620), 340357025 bytes, SHA-256 `15c36ba1a8304e077a9d99954427eac3fb604bb790636dd5e34e72cdeb0830d8`. Optional [ONNX Runtime](https://onnxruntime.ai/docs/get-started/with-python.html) CPU 1.23.2 and NumPy 2.3.5. One crop, two threads, NCHW float RGB normalized to [-1,1], 512 square. No tokenization, identity guarantee, training, prompt, seed or cloud fallback. Model absent or checksum mismatch fails closed. No weights or runtimes distributed. The card is marked other and includes third-party terms with noncommercial restrictions. Review all upstream terms before considering other uses.

Use manual framing and browser-side compositing to bound the edit and honor existing locks. Automatic detection alone cannot establish correct anatomy. Full diffusion redraw and hosted tools are outside this path. Only synthetic fixtures belong in automated tests. Evaluate faces, boundaries, identity drift and failure cases privately. Roll back by reverting this feature and restarting the previous local service. No data migration.
