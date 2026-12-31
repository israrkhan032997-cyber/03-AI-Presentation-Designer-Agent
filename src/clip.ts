// Optional lazy local inference. Neither the brief nor the images go to a model API.
import { env, pipeline } from "@huggingface/transformers";
env.allowLocalModels = false;
env.useBrowserCache = true;
env.backends.onnx.wasm.numThreads = 1;
let load: Promise<any>;
export async function clipPick(images: string[], subject: string) {
  if (!load)
    load = (pipeline as any)(
      "zero-shot-image-classification",
      "Xenova/clip-vit-base-patch32",
      { device: "wasm", dtype: "q8" },
    );
  const classify = await load;
  const labels = [
    subject.slice(0, 115),
    "an unrelated photograph",
    "text, a logo, a poster or a screenshot",
  ];
  let best = 0.62,
    index = -1;
  for (let j = 0; j < images.length; j++) {
    const predictions = await classify(images[j], labels);
    const score = predictions.find((x) => x.label === labels[0])?.score || 0;
    if (score > best) {
      index = j;
      best = score;
    }
  }
  return index;
}
