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
