// The ONLY module that statically imports tfjs/upscaler. Reached via dynamic import(),
// so Vite emits it (and its deps) as a separate chunk loaded on first enhance.
import * as tf from '@tensorflow/tfjs';
import Upscaler from 'upscaler';

export async function initEngine(): Promise<{ backend: string; tfVersion: string; Upscaler: typeof Upscaler }> {
  await tf.setBackend('webgl').catch(() => tf.setBackend('cpu'));
  await tf.ready();
  return { backend: tf.getBackend(), tfVersion: tf.version.tfjs, Upscaler };
}
