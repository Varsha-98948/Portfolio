import { useCallback, useState, type CSSProperties } from "react";

interface SkeletonImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  loading?: "lazy" | "eager";
  width?: number;
  height?: number;
  draggable?: boolean;
  srcSet?: string;
  sizes?: string;
  style?: CSSProperties;
}

/** Holds the space with a quiet shimmer, then hands over to the image. */
export function SkeletonImage({
  src,
  alt,
  className = "",
  imgClassName = "",
  loading = "lazy",
  width,
  height,
  draggable,
  srcSet,
  sizes,
  style,
}: SkeletonImageProps) {
  const [ready, setReady] = useState<string | null>(null);
  // Cached images can finish before React attaches onLoad.
  const ref = useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete) setReady(src);
    },
    [src]
  );
  return (
    <span className={`skel ${ready === src ? "is-ready" : ""} ${className}`} style={style}>
      <img
        ref={ref}
        sizes={sizes}
        srcSet={srcSet}
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
        draggable={draggable}
        className={imgClassName}
        onLoad={() => setReady(src)}
        onError={() => setReady(src)}
      />
    </span>
  );
}
