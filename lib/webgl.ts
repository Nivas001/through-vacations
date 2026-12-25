let supported: boolean | undefined;

/** Whether this device can draw WebGL 2. Checked once; drawing without it throws and takes the page down. */
export function webGL2Available(): boolean {
  if (supported !== undefined) return supported;
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    supported = Boolean(context);
  } catch {
    supported = false;
  }
  return supported;
}
