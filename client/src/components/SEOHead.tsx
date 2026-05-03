import { Helmet } from 'react-helmet-async';
import { useSiteSettings } from '../context/SiteSettings';

interface SEOHeadProps {
  title?: string;
  description?: string;
  keywords?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  canonicalPath?: string;
}

export default function SEOHead({
  title,
  description,
  keywords,
  ogImage,
  ogType = 'website',
  canonicalPath,
}: SEOHeadProps) {
  const s = useSiteSettings();
  const faviconUrl = s.brand?.faviconUrl;
  const canonical = canonicalPath
    ? `${window.location.origin}${canonicalPath}`
    : undefined;

  return (
    <Helmet>
      {title && <title>{title}</title>}
      {description && <meta name="description" content={description} />}
      {keywords && <meta name="keywords" content={keywords} />}
      {/* Open Graph */}
      {title && <meta property="og:title" content={title} />}
      {description && <meta property="og:description" content={description} />}
      {ogImage && <meta property="og:image" content={ogImage} />}
      <meta property="og:type" content={ogType} />
      {canonical && <meta property="og:url" content={canonical} />}
      {/* Twitter Card */}
      <meta name="twitter:card" content={ogImage ? 'summary_large_image' : 'summary'} />
      {title && <meta name="twitter:title" content={title} />}
      {description && <meta name="twitter:description" content={description} />}
      {ogImage && <meta name="twitter:image" content={ogImage} />}
      {/* Canonical */}
      {canonical && <link rel="canonical" href={canonical} />}
      {/* Favicon */}
      {faviconUrl && <link rel="icon" href={faviconUrl} />}
      {faviconUrl && <link rel="apple-touch-icon" href={faviconUrl} />}
      {/* Sitemap discovery */}
      <link rel="sitemap" type="application/xml" href="/sitemap.xml" />
    </Helmet>
  );
}
