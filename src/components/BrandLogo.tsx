import Image from "next/image";

/** Trimmed, transparent artwork, so the logo fills the width it is given. */
const ARTWORK = {
  wordmark: { src: "/brand/invonix-wordmark.png", width: 397, height: 87 },
  wordmarkOnDark: { src: "/brand/invonix-wordmark-light.png", width: 397, height: 87 },
  markOnDark: { src: "/brand/invonix-mark-light.png", width: 96, height: 84 },
};

type BrandLogoProps = {
  variant?: keyof typeof ARTWORK;
  /** Load straight away, for a logo visible as the page opens. */
  preload?: boolean;
  /** Sets the width; the height follows. */
  className?: string;
};

export default function BrandLogo({
  variant = "wordmark",
  preload = false,
  className = "w-[176px]",
}: BrandLogoProps) {
  return (
    <Image
      {...ARTWORK[variant]}
      alt="Invonix"
      preload={preload}
      className={`block h-auto max-w-none shrink-0 ${className}`}
    />
  );
}
