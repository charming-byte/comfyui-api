import { z } from "zod";
import config from "../config";

const ComfyNodeSchema = z.object({
  inputs: z.any(),
  class_type: z.string(),
  _meta: z.any().optional(),
});

type ComfyNode = z.infer<typeof ComfyNodeSchema>;

interface Workflow {
  RequestSchema: z.ZodObject<any, any>;
  generateWorkflow: (input: any) => ComfyPrompt;
  description?: string;
  summary?: string;
}

let diffusion_model: any = config.models.diffusion_models.enum.optional().default("flux2_dev_fp8mixed.safetensors");
let text_encoder: any = config.models.text_encoders.enum.optional().default("mistral_3_small_flux2_bf16.safetensors");
let vae: any = config.models.vae.enum.optional().default("full_encoder_small_decoder.safetensors");
let turbo_lora: any = config.models.loras.enum.optional().default("Flux_2-Turbo-LoRA_comfyui.safetensors");

const RequestSchema = z.object({
  image: z
    .string()
    .describe("Input image as either a URL or a base64 encoded string"),
  prompt: z
    .string()
    .describe("Instruction prompt describing the desired image edit"),
  seed: z
    .number()
    .int()
    .optional()
    .default(() => Math.floor(Math.random() * 1000000000000000))
    .describe("Seed for random noise generation"),
  sampler_name: config.samplers
    .optional()
    .default("euler")
    .describe("Name of the sampler to use"),
  guidance: z
    .number()
    .min(0)
    .max(20)
    .optional()
    .default(4)
    .describe("Flux guidance strength for prompt conditioning"),
  enable_turbo_mode: z
    .boolean()
    .optional()
    .default(false)
    .describe("Enable the 8-step turbo LoRA path instead of the default 20-step path"),
  scale_megapixels: z
    .number()
    .min(0.1)
    .max(4)
    .optional()
    .default(1)
    .describe("Target total megapixels used when scaling the input image before editing"),
  diffusion_model,
  text_encoder,
  vae,
  turbo_lora,
});

type InputType = z.infer<typeof RequestSchema>;

function generateWorkflow(input: InputType): ComfyPrompt {
  return {
    "46": {
      inputs: {
        image: input.image,
        upload: "image",
      },
      class_type: "LoadImage",
      _meta: {
        title: "Load Image",
      },
    },
    "45": {
      inputs: {
        image: ["46", 0],
        upscale_method: "lanczos",
        megapixels: input.scale_megapixels,
      },
      class_type: "ImageScaleToTotalPixels",
      _meta: {
        title: "Image Scale To Total Pixels",
      },
    },
    "6": {
      inputs: {
        text: input.prompt,
        clip: ["38", 0],
      },
      class_type: "CLIPTextEncode",
      _meta: {
        title: "CLIP Text Encode (Positive Prompt)",
      },
    },
    "8": {
      inputs: {
        samples: ["13", 0],
        vae: ["10", 0],
      },
      class_type: "VAEDecode",
      _meta: {
        title: "VAE Decode",
      },
    },
    "9": {
      inputs: {
        filename_prefix: "Flux2",
        images: ["8", 0],
      },
      class_type: "SaveImage",
      _meta: {
        title: "Save Image",
      },
    },
    "10": {
      inputs: {
        vae_name: input.vae,
      },
      class_type: "VAELoader",
      _meta: {
        title: "VAE Loader",
      },
    },
    "12": {
      inputs: {
        unet_name: input.diffusion_model,
        weight_dtype: "default",
      },
      class_type: "UNETLoader",
      _meta: {
        title: "UNET Loader",
      },
    },
    "13": {
      inputs: {
        noise: ["25", 0],
        guider: ["22", 0],
        sampler: ["16", 0],
        sigmas: ["48", 0],
        latent_image: ["47", 0],
      },
      class_type: "SamplerCustomAdvanced",
      _meta: {
        title: "Sampler Custom Advanced",
      },
    },
    "16": {
      inputs: {
        sampler_name: input.sampler_name,
      },
      class_type: "KSamplerSelect",
      _meta: {
        title: "KSampler Select",
      },
    },
    "22": {
      inputs: {
        model: ["92", 0],
        conditioning: ["43", 0],
      },
      class_type: "BasicGuider",
      _meta: {
        title: "Basic Guider",
      },
    },
    "25": {
      inputs: {
        noise_seed: input.seed,
      },
      class_type: "RandomNoise",
      _meta: {
        title: "Random Noise",
      },
    },
    "26": {
      inputs: {
        conditioning: ["6", 0],
        guidance: input.guidance,
      },
      class_type: "FluxGuidance",
      _meta: {
        title: "Flux Guidance",
      },
    },
    "38": {
      inputs: {
        clip_name: input.text_encoder,
        type: "flux2",
        device: "default",
      },
      class_type: "CLIPLoader",
      _meta: {
        title: "CLIP Loader",
      },
    },
    "43": {
      inputs: {
        conditioning: ["26", 0],
        latent: ["44", 0],
      },
      class_type: "ReferenceLatent",
      _meta: {
        title: "Reference Latent",
      },
    },
    "44": {
      inputs: {
        pixels: ["45", 0],
        vae: ["10", 0],
      },
      class_type: "VAEEncode",
      _meta: {
        title: "VAE Encode",
      },
    },
    "47": {
      inputs: {
        width: ["72", 0],
        height: ["72", 1],
        batch_size: 1,
      },
      class_type: "EmptyFlux2LatentImage",
      _meta: {
        title: "Empty Flux2 Latent Image",
      },
    },
    "48": {
      inputs: {
        steps: ["93", 0],
        width: ["72", 0],
        height: ["72", 1],
      },
      class_type: "Flux2Scheduler",
      _meta: {
        title: "Flux2 Scheduler",
      },
    },
    "72": {
      inputs: {
        image: ["45", 0],
      },
      class_type: "GetImageSize",
      _meta: {
        title: "Get Image Size",
      },
    },
    "89": {
      inputs: {
        model: ["12", 0],
        lora_name: input.turbo_lora,
        strength_model: 1,
      },
      class_type: "LoraLoaderModelOnly",
      _meta: {
        title: "LoRA Loader Model Only",
      },
    },
    "90": {
      inputs: {
        value: 8,
      },
      class_type: "PrimitiveInt",
      _meta: {
        title: "Turbo Steps",
      },
    },
    "91": {
      inputs: {
        value: 20,
      },
      class_type: "PrimitiveInt",
      _meta: {
        title: "Default Steps",
      },
    },
    "92": {
      inputs: {
        on_false: ["12", 0],
        on_true: ["89", 0],
        switch: ["94", 0],
      },
      class_type: "ComfySwitchNode",
      _meta: {
        title: "Switch(model)",
      },
    },
    "93": {
      inputs: {
        on_false: ["91", 0],
        on_true: ["90", 0],
        switch: ["94", 0],
      },
      class_type: "ComfySwitchNode",
      _meta: {
        title: "Switch(steps)",
      },
    },
    "94": {
      inputs: {
        value: input.enable_turbo_mode,
      },
      class_type: "PrimitiveBoolean",
      _meta: {
        title: "Enable 8 steps lora",
      },
    },
  };
}

const workflow: Workflow = {
  RequestSchema,
  generateWorkflow,
  summary: "Flux.2 Image Edit",
  description: "Edit an input image using Flux.2 Dev with optional turbo LoRA mode",
};

export default workflow;