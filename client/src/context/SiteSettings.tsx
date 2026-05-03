import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export interface SocialLink {
  icon: string;
  href: string;
  label: string;
}

export interface FooterLink {
  label: string;
  href: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

export interface Stat {
  label: string;
  value: string;
}

export interface SiteSettings {
  brand: { name: string; tagline: string; logoUrl?: string; faviconUrl?: string };
  navbar: { ctaLabel: string };
  hero: {
    headline: string;
    subtext: string;
    ctaLabel: string;
    imageUrl: string;
    originLabel: string;
    originName: string;
    originCoords: string;
  };
  texture: {
    badge: string;
    headline: string;
    body: string;
    imageUrl: string;
    stats: Stat[];
  };
  contact: {
    badge: string;
    headline: string;
    body: string;
    address: string;
    phone: string;
    email: string;
    mapsEmbedUrl?: string;
  };
  newsletter: { headline: string; body: string };
  footer: {
    tagline: string;
    copyright: string;
    offices: string[];
    socials: SocialLink[];
    columns: FooterColumn[];
  };
  whatsapp: { number: string; message: string };
  categories: string[];
  analytics: { googleAnalyticsId: string };
  theme: {
    colorBg: string;
    colorText: string;
    colorAccent: string;
    colorBorder: string;
    colorNavBg: string;
    fontSerif: string;
    fontSans: string;
    borderRadius: string;
    heroFontSize: string;
    sectionPadding: string;
    buttonStyle: 'sharp' | 'rounded' | 'pill';
  };
  aeo: {
    siteUrl: string;
    organizationType: string;
    organizationDescription: string;
    foundingYear: string;
    priceRange: string;
    addressStreet: string;
    addressCity: string;
    addressRegion: string;
    addressCountry: string;
    latitude: string;
    longitude: string;
  };
  seo: {
    siteName: string;
    defaultTitle: string;
    defaultDescription: string;
    defaultOgImage: string;
    pages: {
      home: { title: string; description: string };
      blog: { title: string; description: string };
    };
  };
}

export const SETTINGS_DEFAULTS: SiteSettings = {
  brand: { name: 'stone.', tagline: 'Archival Quality', logoUrl: '', faviconUrl: '' },
  navbar: { ctaLabel: 'Get a Quote' },
  hero: {
    headline: 'Curated\nMaterial.',
    subtext:
      'An archival exploration into the rarest natural stone formations.\nEach slab is a geological manifesto of time, pressure, and silent architecture.',
    ctaLabel: 'Explore the Archive →',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDzZuOtq3PFSEuc8zXuZ6D5xAP1MMCDPZaJcK99wNWJrk0B5U3-nWotQ22PzJugy8fAKyFQqrzAty4eXgOFSq8GFcIR7mgx6o7df6EjgP4CHKk6r4eT2qWvN1pLm4e1erLv4oryr1Bnvv_rEQ95KXkJJfYMIFz1RBY3LQ6w-LR0hwULMEfTeSgVFP7M6zZa0Jx_6yo97mUbphXGXmCFfobySmNQsFvtaZXGK6df48m0Ax-tzavnmDLbF78fLQoOuR1KqXdlhoUhOJ3P',
    originLabel: 'Primary Origins',
    originName: 'Carrara, Tuscany — Italy',
    originCoords: '44.0793° N, 10.1026° E',
  },
  texture: {
    badge: 'The Archival Standard',
    headline: 'Defining\nEras.',
    body: 'We specialize in providing slabs that serve as the foundation for architectural masterpieces.\nColor consistency, vein flow, and geological stability.',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDuujVAwJlXvrKEISpst0ajOLSdTi2JbrVoWRGRTcGXlC2QB508vPHIDyhhPSboXBvj_Zq4k5iWVKAFpmVna1Og4FlkbwK-q3_x0T9uHdw8c9rjxb5_wFASPZbocHpcMKBBQcuiBwPsUt0LVz7U053i2wqxBDNpngeYa81q5MY8Ixpx5TOgfmm2xsy1luGyCQviPq1r7-NIiibpdoJKNhOJgrMPDgdDl7pktS5-FyyocZNBNc9M2MtaYhCKrYl2eNu5H4jpN7vBKgCs',
    stats: [
      { label: 'Exclusive Quarries', value: '40+' },
      { label: 'Slabs in Stock', value: '12k' },
      { label: 'Global Showrooms', value: '15' },
    ],
  },
  contact: {
    badge: 'Get In Touch',
    headline: 'Request a Private\nConsultation',
    body: 'Visit our showrooms or request a specialized technical quote for your upcoming project.\nOur consultants are available globally.',
    address: '124 Archival Way, London EC1V',
    phone: '+44 (0) 20 7946 0123',
    email: 'concierge@archivalstone.com',
    mapsEmbedUrl: '',
  },
  newsletter: {
    headline: 'Subscribe to our Slab Archive',
    body: 'Monthly updates on material arrivals and architectural project features.',
  },
  footer: {
    tagline:
      'Defining the intersection of geology and architecture since 1984. Curated excellence in every slab.',
    copyright: '© 2024 Nuance Publishing Group x Archival Stone',
    offices: ['LDN', 'MIL', 'NYC'],
    socials: [
      { icon: 'globe', href: 'https://www.archivalstone.com', label: 'Website' },
      { icon: 'instagram', href: 'https://instagram.com/archivalstone', label: 'Instagram' },
      { icon: 'mail', href: 'mailto:concierge@archivalstone.com', label: 'Email' },
      { icon: 'linkedin', href: 'https://linkedin.com/company/archivalstone', label: 'LinkedIn' },
    ],
    columns: [
      {
        title: 'Inventory',
        links: [
          { label: 'Marble', href: '#collection' },
          { label: 'Granite', href: '#collection' },
          { label: 'Quartzite', href: '#collection' },
        ],
      },
      {
        title: 'Company',
        links: [
          { label: 'Sustainability', href: '/sustainability' },
          { label: 'Technical', href: '/technical' },
          { label: 'Careers', href: '/careers' },
        ],
      },
      {
        title: 'Support',
        links: [
          { label: 'Privacy', href: '/privacy' },
          { label: 'Contact', href: '#contact' },
          { label: 'Showrooms', href: '#contact' },
        ],
      },
    ],
  },
  whatsapp: {
    number: '1234567890',
    message:
      "Hi, I'm interested in your archival stone collections. Could you provide more information?",
  },
  categories: ['Marble', 'Granite', 'Quartzite', 'Limestone', 'Other'],
  analytics: { googleAnalyticsId: '' },
  theme: {
    colorBg: '#FAF9F6',
    colorText: '#121212',
    colorAccent: '#121212',
    colorBorder: 'rgba(18,18,18,0.05)',
    colorNavBg: '#FAF9F6',
    fontSerif: 'Noto Serif',
    fontSans: 'Manrope',
    borderRadius: '0',
    heroFontSize: '72',
    sectionPadding: '96',
    buttonStyle: 'sharp',
  },
  aeo: {
    siteUrl: '',
    organizationType: 'LocalBusiness',
    organizationDescription: '',
    foundingYear: '',
    priceRange: '$$$',
    addressStreet: '',
    addressCity: '',
    addressRegion: '',
    addressCountry: '',
    latitude: '',
    longitude: '',
  },
  seo: {
    siteName: 'stone.',
    defaultTitle: 'stone. | Archival Quality Natural Stone',
    defaultDescription:
      'An archival exploration into the rarest natural stone formations. Curated marble, granite, and quartzite for architectural masterpieces.',
    defaultOgImage: '',
    pages: {
      home: { title: '', description: '' },
      blog: { title: '', description: '' },
    },
  },
};

const SiteSettingsContext = createContext<SiteSettings>(SETTINGS_DEFAULTS);

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(SETTINGS_DEFAULTS);

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(data => setSettings(prev => ({ ...prev, ...data })))
      .catch(() => {/* use defaults */});
  }, []);

  return (
    <SiteSettingsContext.Provider value={settings}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
