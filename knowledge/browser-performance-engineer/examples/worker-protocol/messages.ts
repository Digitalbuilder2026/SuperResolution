// Typed message protocol shared by the main thread and the enhance worker.
// The app's version lives in src/enhance/messages.ts. Both sides import the same types,
// so a typo in a message `type` fails `tsc`, not at runtime.

export type BackendName = 'webgl' | 'wasm' | 'cpu';

/** Main thread -> worker */
export type ToWorker =
  | { type: 'load'; patchSize: number }
  | {
      type: 'enhance';
      id: number;
      width: number;
      height: number;
      /** RGBA, Uint8, length = width*height*4. Transferred, not copied. */
      pixels: ArrayBuffer;
    }
  | { type: 'abort'; id: number };

/** Worker -> main thread */
export type FromWorker =
  | { type: 'ready'; backend: string; loadMs: number; baselineTensors: number }
  | { type: 'progress'; id: number; pct: number } // pct in 0..1
  | {
      type: 'done';
      id: number;
      width: number;
      height: number;
      pixels: ArrayBuffer; // RGBA Uint8, transferred
      enhanceMs: number;
      numTensors: number; // should equal baselineTensors
    }
  | { type: 'aborted'; id: number; numTensors: number }
  | { type: 'error'; id?: number; message: string };

/** Exhaustiveness helper: a new message variant that is not handled becomes a compile error. */
export function assertNever(x: never): never {
  throw new Error(`Unhandled message: ${JSON.stringify(x)}`);
}
