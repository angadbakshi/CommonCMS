import { useEffect } from 'react';
import { useSiteSettings } from '../context/SiteSettings';

// Google Font families we support (display name → CSS import slug)
const GOOGLE_FONTS: Record<string, string> = {
  'Noto Serif': 'Noto+Serif:ital,wght@0,400;0,700;1,400;1,700',
  'Playfair Display': 'Playfair+Display:ital,wght@0,400;0,700;1,400;1,700',
  'Cormorant Garamond': 'Cormorant+Garamond:ital,wght@0,400;0,600;1,400;1,600',
  'DM Serif Display': 'DM+Serif+Display:ital@0;1',
  'Libre Baskerville': 'Libre+Baskerville:ital,wght@0,400;0,700;1,400',
  'Lora': 'Lora:ital,wght@0,400;0,700;1,400;1,700',
  'Manrope': 'Manrope:wght@400;600;800',
  'Inter': 'Inter:wght@400;600;800',
  'DM Sans': 'DM+Sans:wght@400;600;800',
  'Work Sans': 'Work+Sans:wght@400;600;800',
  'Outfit': 'Outfit:wght@400;600;800',
  'Space Grotesk': 'Space+Grotesk:wght@400;600;700',
};

export const SERIF_FONTS = [
  'Noto Serif',
  'Playfair Display',
  'Cormorant Garamond',
  'DM Serif Display',
  'Libre Baskerville',
  'Lora',
];

export const SANS_FONTS = [
  'Manrope',
  'Inter',
  'DM Sans',
  'Work Sans',
  'Outfit',
  'Space Grotesk',
];

export default function ThemeProvider() {
  const s = useSiteSettings();
  const t = s.theme;

  useEffect(() => {
    if (!t) return;

    // --- Inject Google Fonts ---
    const fontsNeeded = new Set([t.fontSerif, t.fontSans].filter(Boolean));
    fontsNeeded.forEach(fontName => {
      const id = `gf-${fontName.replace(/\s+/g, '-')}`;
      if (document.getElementById(id)) return;
      const slug = GOOGLE_FONTS[fontName];
      if (!slug) return;
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?family=${slug}&display=swap`;
      document.head.appendChild(link);
    });

    // --- Compute button radius ---
    const radius =
      t.buttonStyle === 'pill' ? '999px'
      : t.buttonStyle === 'rounded' ? '8px'
      : '0px';

    // --- Inject / update CSS variables ---
    const styleId = 'cms-theme-vars';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    styleEl.textContent = `
      :root {
        --color-editorial-bg: ${t.colorBg || '#FAF9F6'};
        --color-editorial-text: ${t.colorText || '#121212'};
        --color-editorial-border: ${t.colorBorder || 'rgba(18,18,18,0.05)'};
        --color-editorial-accent: ${t.colorAccent || '#121212'};
        --color-editorial-nav-bg: ${t.colorNavBg || t.colorBg || '#FAF9F6'};
        --font-serif: "${t.fontSerif || 'Noto Serif'}", serif;
        --font-sans: "${t.fontSans || 'Manrope'}", sans-serif;
        --cms-hero-font-size: ${t.heroFontSize || '72'}px;
        --cms-section-padding: ${t.sectionPadding || '96'}px;
        --cms-border-radius: ${radius};
        --cms-btn-radius: ${radius};
      }
      body { background-color: var(--color-editorial-bg); }
    `;
  }, [t]);

  return null;
}
