// Tiny DOM helpers. Rule: user-controlled text goes in through textContent only (security C1).

export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id} in index.html`);
  return node as T;
}

export function qs<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
  const node = root.querySelector<T>(selector);
  if (!node) throw new Error(`Missing element ${selector}`);
  return node;
}

export function cloneTemplate(id: string): DocumentFragment {
  const tpl = byId<HTMLTemplateElement>(id);
  return tpl.content.cloneNode(true) as DocumentFragment;
}

export function setText(node: Element, text: string): void {
  node.textContent = text;
}

export function drawToCanvas(canvas: HTMLCanvasElement, img: { width: number; height: number; data: Uint8ClampedArray }): void {
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  ctx.putImageData(new ImageData(img.data as Uint8ClampedArray<ArrayBuffer>, img.width, img.height), 0, 0); // no copy: ImageData only reads it; our pixel data is never SharedArrayBuffer-backed
}
