# Priority 15.1 · From words

Open INNERWORLDS-Local.command on the Mac where the model is installed. Keep Terminal open until the image is ready. Press Control-C to stop the service after use.

The launcher opens a separate local Studio at http://127.0.0.1:17861/#original. Its Folio uses this browser and origin. Cloud accounts and paid endpoints are unavailable there. To use your usual workspace instead, open https://innerworlds-rust.vercel.app/#original on the same Mac, allow the local connection if prompted and enter the temporary Terminal code. Only the production origin can pair. The key expires on restart. Never share it. Preview deployments and other devices cannot access the renderer.

Enter a description and select a format. Leave Seed blank for a fresh composition or reuse a seed with the same words and settings. Only the visible description, shape and seed are sent to the loopback service. Adding your visual direction first inserts editable text. The temporary prompt file and PNG are removed after the request finishes. No generation metadata is embedded. Leaving the page discards the preview, though an in-progress job may finish on the Mac. Download before navigating. Opening a result in Living Canvas saves it and its prompt in the normal workspace, including encrypted sync if enabled. Protect areas there for subsequent edits. Generation starts from noise and cannot preserve pixels from a reference.

## Installation on another Apple silicon Mac

The running copy uses this layout. Keep runtime files outside the repository and use a trusted local checkout. The service uses Python 3.11+ standard library only. In a directory beside the repository create a folder named local and run these commands inside it. Review the [engine release](https://github.com/leejet/stable-diffusion.cpp/releases/tag/master-1266-da36a8e) and [model terms](https://huggingface.co/Comfy-Org/stable-diffusion-1.5) first. Allow several GiB for setup.

```sh
set -e
python3 -m venv --without-pip env
mkdir -p models
curl -fL https://github.com/leejet/stable-diffusion.cpp/releases/download/master-1266-da36a8e/sd-master-da36a8e-bin-Darwin-macOS-26.7.3-arm64.zip -o sd.zip
echo 'eeeede13600ab0d67f2a09e5fceee4331f23d476ac16fe47bf307ad1a5855968  sd.zip' | shasum -a 256 -c -
unzip sd.zip -d sd
curl -fL https://huggingface.co/Comfy-Org/stable-diffusion-1.5/resolve/main/v1-5-pruned-emaonly-fp16.safetensors -o models/base.safetensors
echo 'e9476a13728cd75d8279f6ec8bad753a66a1957ca375a1464dc63b37db6e3916  models/base.safetensors' | shasum -a 256 -c -
sd/sd-cli -M convert -m models/base.safetensors -o models/studio.gguf --type q4_0 --convert-name --backend cpu -t 1
```

## Faster drafts

For the optional four-step profile, install the [SD 1.5 LCM adapter](https://huggingface.co/latent-consistency/lcm-lora-sdv1-5) inside local.

```sh
mkdir -p adapters
curl -fL https://huggingface.co/latent-consistency/lcm-lora-sdv1-5/resolve/main/pytorch_lora_weights.safetensors -o adapters/lcm.safetensors
echo '8f90d840e075ff588a58e22c6586e2ae9a6f7922996ee6649a7f01072333afe4  adapters/lcm.safetensors' | shasum -a 256 -c -
```

Open INNERWORLDS-Quick.command for the four-step profile or INNERWORLDS-Local.command for a 14-step study. Close the previous server before switching. The same seed will produce different results across profiles. The service processes one request at a time with two CPU threads and a 30-minute timeout.

Run `../../local/env/bin/python -B -m unittest -v` from mac-studio for the service tests. The web browser suite intercepts all generation requests with synthetic local fixtures. No model, credentials, prompts or generated output are deployed.

## Optional face study · private evaluation

Restart the launcher after updating. In From words, generate a draft or inspect an existing PNG. Mark protected areas before opening Inspect & repair a face. Center one fictional face with both eyes visible in the square. Skip profiles and occluded eyes. Rebuild features reduces the input to a 16-pixel square before interpolation to suppress damaged details. The second option retains more input detail. Both can change identity, gaze, age, skin tone and expression. Review the blended result at the original dimensions. Saving a separate copy requires a visual check. No automatic replacement or Canvas handoff.

Only after explicit preview does the paired browser send the selected 512×512 RGB buffer to the local service. This can include protected areas inside the square. The browser restores protected pixels and leaves everything outside the square untouched. The child process has a 90-second timeout. Cancelling discards pending results and the process may finish on the Mac. Crops, weights and results are never sent to a remote model or persisted by the service.

This optional experiment needs the verified model and runtime described in the [model registry](../docs/development/MODEL-REGISTRY.md). Install packages in the launcher's sibling local/env environment only after reviewing terms. Place the verified file in local/models/GFPGANv1.4.onnx. No automatic installation. No commercial clearance is implied.
