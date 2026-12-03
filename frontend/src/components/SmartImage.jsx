import { useState } from 'react';

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0B3D2E"/>
          <stop offset="65%" stop-color="#135943"/>
          <stop offset="100%" stop-color="#2E9E5B"/>
        </linearGradient>
      </defs>
      <rect width="800" height="560" fill="url(#g)"/>
      <circle cx="660" cy="110" r="140" fill="#FF7A1A" fill-opacity="0.18"/>
      <circle cx="140" cy="460" r="170" fill="#FFF8EC" fill-opacity="0.08"/>
      <text x="50%" y="48%" text-anchor="middle" fill="#FFF8EC" font-family="sans-serif" font-weight="700" font-size="30">NEUTRAZINE AGROTEC</text>
      <text x="50%" y="56%" text-anchor="middle" fill="#FF7A1A" font-family="sans-serif" font-weight="600" font-size="18">Preserving Nature. Delivering Quality.</text>
    </svg>`
  );

export default function SmartImage({
  src,
  alt,
  className = '',
  eager = false,
}) {
  const [imgSrc, setImgSrc] = useState(src || FALLBACK_SVG);

  return (
    <img
      src={imgSrc}
      alt={alt || 'Neutrazine Agrotec dehydrated ingredient'}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => {
        if (imgSrc !== FALLBACK_SVG) setImgSrc(FALLBACK_SVG);
      }}
      className={className}
    />
  );
}
