# ComfyUI API Workflows

This repository contains a small Docker image layer for `ghcr.io/saladtechnologies/comfyui-api`.
It copies custom ComfyUI workflow definitions into `/workflows` for use by the API runtime.

## Contents

- `Dockerfile` builds from the upstream ComfyUI API image and adds the local workflows.
- `workflows/` contains workflow definitions for Flux, Flux 2, SD 1.5, and SDXL.
- `.github/workflows/docker-publish.yml` publishes the image to GitHub Container Registry.

## Publishing

Commits to `main` publish a `rolling` image tag.
The workflow can also be run manually with a custom Docker tag.
