'use client';

/* eslint-disable @next/next/no-img-element */

interface LogoImageProps {
  src: string;
  alt: string;
  size: number;
}

function hide(img: HTMLImageElement) {
  img.style.display = 'none';
}

/**
 * Logo par-dessus les initiales. Masqué si le fichier n'existe pas, y compris
 * quand l'image a échoué avant l'hydratation (onError n'est alors jamais appelé) :
 * le ref callback vérifie l'état de l'image au montage.
 */
export default function LogoImage({ src, alt, size }: LogoImageProps) {
  return (
    <img
      ref={(img) => {
        if (img && img.complete && img.naturalWidth === 0) hide(img);
      }}
      src={src}
      alt={alt}
      width={size}
      height={size}
      className="absolute inset-0 h-full w-full bg-white object-contain p-1"
      loading="lazy"
      onError={(e) => hide(e.currentTarget)}
    />
  );
}
