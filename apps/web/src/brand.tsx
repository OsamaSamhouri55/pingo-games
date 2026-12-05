import "./styles/brand.css";

// The Pingo brand, from the brand kit (public/brand). Each component renders the light and the dark file;
// CSS shows the one that matches the theme, so a theme or language switch needs no reload.
// Files are used as delivered: never redrawn, recoloured, stretched or rotated.

export type BrandLang = "ar" | "en";

// Logo: Pingo's head and the name. Arabic UI gets "بينجو", English UI gets "Pingo"; never both.
export function Logo({ lang, height = 44, className = "" }: { lang: BrandLang; height?: number; className?: string }) {
  const file = lang === "ar" ? "arabic/pingo-logo-ar" : "english/pingo-logo-en";
  const alt = lang === "ar" ? "بينجو" : "Pingo";
  return (
    <span className={`brand-logo ${className}`}>
      <img className="brand-img-light" src={`/brand/logo/${file}-light.svg`} alt={alt} height={height} />
      <img className="brand-img-dark" src={`/brand/logo/${file}-dark.svg`} alt={alt} height={height} />
    </span>
  );
}

// Mark: Pingo's head in a circle, no name. Decorative (alt="") when the text already says Pingo.
export function Mark({ size = 48, alt = "" }: { size?: number; alt?: string }) {
  return (
    <span className="brand-logo">
      <img className="brand-img-light" src="/brand/logo/mark/pingo-mark-light.svg" alt={alt} width={size} height={size} />
      <img className="brand-img-dark" src="/brand/logo/mark/pingo-mark-dark.svg" alt={alt} width={size} height={size} />
    </span>
  );
}

// The join QR code: the real code (from the qrcode package, error correction H) on a white card, with Pingo's mark in
// the centre. The mark covers well under the code's error tolerance, so the code still scans.
export function QrCode({ src, alt, size = 208 }: { src: string; alt: string; size?: number }) {
  return (
    <span className="qr-frame" style={{ width: size + 24 }}>
      <img className="qr" src={src} alt={alt} width={size} height={size} />
      <img className="qr-mark" src="/brand/logo/mark/pingo-mark-light.svg" alt="" aria-hidden="true" />
    </span>
  );
}

// Mascot: the seated Pingo. Decorative (alt="") when the screen text already explains the state.
export function Mascot({ height = 160, alt = "" }: { height?: number; alt?: string }) {
  return (
    <span className="brand-logo">
      <img className="brand-img-light" src="/brand/mascot/pingo-seated-light.svg" alt={alt} height={height} />
      <img className="brand-img-dark" src="/brand/mascot/pingo-seated-dark.svg" alt={alt} height={height} />
    </span>
  );
}
