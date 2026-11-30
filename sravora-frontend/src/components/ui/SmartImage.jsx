import { useState } from "react";

export default function SmartImage({
  src,
  alt,
  className = "",
  imgClassName = "",
  aspect = "aspect-[16/10]",
  priority = false,
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-navy via-ink to-electric/30 ${aspect} ${className}`}
    >
      {!error && src ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          className={`h-full w-full object-cover transition-all duration-700 ${
            loaded ? "opacity-100 scale-100" : "opacity-0 scale-[1.02]"
          } ${imgClassName}`}
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-full w-full items-center justify-center bg-gradient-to-br from-electric/25 via-ink to-cyan/20"
        >
          <div className="h-16 w-16 rounded-2xl border border-white/15 bg-white/5 backdrop-blur" />
        </div>
      )}
    </div>
  );
}
