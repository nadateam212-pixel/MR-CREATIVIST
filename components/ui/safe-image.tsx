"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import { DEFAULT_COURSE_IMAGE } from "@/lib/course-media";

type SafeImageProps = ImageProps & {
  fallbackSrc?: string;
};

export function SafeImage({
  src,
  alt,
  fallbackSrc = DEFAULT_COURSE_IMAGE,
  onError,
  unoptimized = true,
  ...props
}: SafeImageProps) {
  const requestedSrc = src || fallbackSrc;
  const [failedSrc, setFailedSrc] = useState<ImageProps["src"] | null>(null);
  const currentSrc = failedSrc === requestedSrc ? fallbackSrc : requestedSrc;

  return (
    <Image
      {...props}
      src={currentSrc}
      alt={alt}
      unoptimized={unoptimized}
      onError={(event) => {
        if (currentSrc !== fallbackSrc) {
          setFailedSrc(requestedSrc);
        }
        onError?.(event);
      }}
    />
  );
}
