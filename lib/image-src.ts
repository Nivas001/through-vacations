/** The optimiser only handles this site's own files; photos hosted elsewhere load as they are. */
export const isRemoteImage = (src: unknown): boolean => typeof src === "string" && !src.startsWith("/");
