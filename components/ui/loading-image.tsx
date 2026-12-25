"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { isRemoteImage } from "@/lib/image-src";
import { Skeleton } from "./skeleton";

/** Fill images keep their parent's reserved dimensions while the photo downloads. */
export default function LoadingImage(props: ImageProps) {
  const sourceKey = typeof props.src === "string" ? props.src : "src" in props.src ? props.src.src : props.src.default.src;
  return <ImageWithPlaceholder key={sourceKey} {...props} />;
}

function ImageWithPlaceholder({ alt, onLoad, onError, style, ...props }: ImageProps) {
  const [settled, setSettled] = useState(false);
  return (
    <>
      {props.fill && !settled && <Skeleton className="size-full rounded-[inherit]" style={{ position: "absolute", inset: 0 }} />}
      <Image
        unoptimized={isRemoteImage(props.src)}
        {...props}
        alt={alt}
        style={style}
        onLoad={(event) => { setSettled(true); onLoad?.(event); }}
        onError={(event) => { setSettled(true); onError?.(event); }}
      />
    </>
  );
}
