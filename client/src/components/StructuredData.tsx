import { Helmet } from 'react-helmet-async';
import { useSiteSettings } from '../context/SiteSettings';

// ---- Helpers ----
function script(data: object) {
  return JSON.stringify(data);
}

// ---- Organisation + WebSite (injected on every page) ----
export function GlobalStructuredData() {
  const s = useSiteSettings();
  const siteUrl = s.aeo?.siteUrl || window.location.origin;
  const name = s.brand.name;
  const desc = s.aeo?.organizationDescription || s.seo?.defaultDescription || '';
  const logo = s.brand.logoUrl || s.seo?.defaultOgImage || '';
  const a = s.aeo;

  const org: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': a?.organizationType || 'Organization',
    name,
    url: siteUrl,
    ...(desc && { description: desc }),
    ...(logo && { logo }),
    ...(s.contact?.email && { email: s.contact.email }),
    ...(s.contact?.phone && { telephone: s.contact.phone }),
    ...(a?.foundingYear && { foundingDate: a.foundingYear }),
    ...(a?.priceRange && { priceRange: a.priceRange }),
  };

  if (a?.addressStreet || a?.addressCity || a?.addressCountry) {
    org.address = {
      '@type': 'PostalAddress',
      ...(a.addressStreet && { streetAddress: a.addressStreet }),
      ...(a.addressCity && { addressLocality: a.addressCity }),
      ...(a.addressRegion && { addressRegion: a.addressRegion }),
      ...(a.addressCountry && { addressCountry: a.addressCountry }),
    };
  }

  if (a?.latitude && a?.longitude) {
    org.geo = {
      '@type': 'GeoCoordinates',
      latitude: a.latitude,
      longitude: a.longitude,
    };
  }

  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name,
    url: siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${siteUrl}/?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <Helmet>
      <script type="application/ld+json">{script(org)}</script>
      <script type="application/ld+json">{script(website)}</script>
    </Helmet>
  );
}

// ---- Product page JSON-LD ----
interface ProductSchemaProps {
  product: {
    id: string;
    name: string;
    description?: string;
    images?: string[];
    category?: string;
    origin?: string;
    finish?: string;
    thickness?: string;
    slabSize?: string;
    applications?: string;
  };
}

export function ProductStructuredData({ product }: ProductSchemaProps) {
  const s = useSiteSettings();
  const siteUrl = s.aeo?.siteUrl || window.location.origin;

  const schema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    url: `${siteUrl}/products/${product.id}`,
    ...(product.description && { description: product.description }),
    ...(product.images?.length && { image: product.images }),
    ...(product.category && { category: product.category }),
    brand: { '@type': 'Brand', name: s.brand.name },
    offers: {
      '@type': 'Offer',
      availability: 'https://schema.org/InStock',
      ...(s.aeo?.priceRange && { priceSpecification: { '@type': 'UnitPriceSpecification', price: s.aeo.priceRange } }),
      seller: { '@type': 'Organization', name: s.brand.name },
    },
  };

  if (product.finish || product.thickness || product.origin || product.slabSize || product.applications) {
    schema.additionalProperty = [
      product.origin && { '@type': 'PropertyValue', name: 'Origin', value: product.origin },
      product.finish && { '@type': 'PropertyValue', name: 'Finish', value: product.finish },
      product.thickness && { '@type': 'PropertyValue', name: 'Thickness', value: product.thickness },
      product.slabSize && { '@type': 'PropertyValue', name: 'Slab Size', value: product.slabSize },
      product.applications && { '@type': 'PropertyValue', name: 'Applications', value: product.applications },
    ].filter(Boolean);
  }

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Collection', item: `${siteUrl}/#collection` },
      { '@type': 'ListItem', position: 3, name: product.name, item: `${siteUrl}/products/${product.id}` },
    ],
  };

  return (
    <Helmet>
      <script type="application/ld+json">{script(schema)}</script>
      <script type="application/ld+json">{script(breadcrumb)}</script>
    </Helmet>
  );
}

// ---- Blog post JSON-LD ----
interface ArticleSchemaProps {
  blog: {
    id: string;
    title: string;
    date?: string;
    author?: string;
    excerpt?: string;
  };
}

export function ArticleStructuredData({ blog }: ArticleSchemaProps) {
  const s = useSiteSettings();
  const siteUrl = s.aeo?.siteUrl || window.location.origin;
  const url = `${siteUrl}/blog/${blog.id}`;

  const schema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: blog.title,
    url,
    ...(blog.excerpt && { description: blog.excerpt }),
    ...(blog.date && { datePublished: blog.date }),
    author: blog.author
      ? { '@type': 'Person', name: blog.author }
      : { '@type': 'Organization', name: s.brand.name },
    publisher: {
      '@type': 'Organization',
      name: s.brand.name,
      ...(s.brand.logoUrl && { logo: { '@type': 'ImageObject', url: s.brand.logoUrl } }),
    },
    ...(s.seo?.defaultOgImage && { image: s.seo.defaultOgImage }),
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Journal', item: `${siteUrl}/blog` },
      { '@type': 'ListItem', position: 3, name: blog.title, item: url },
    ],
  };

  return (
    <Helmet>
      <script type="application/ld+json">{script(schema)}</script>
      <script type="application/ld+json">{script(breadcrumb)}</script>
    </Helmet>
  );
}

// ---- Blog list ItemList JSON-LD ----
interface BlogListSchemaProps {
  blogs: { id: string; title: string; date?: string; excerpt?: string }[];
}

export function BlogListStructuredData({ blogs }: BlogListSchemaProps) {
  const s = useSiteSettings();
  const siteUrl = s.aeo?.siteUrl || window.location.origin;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${s.brand.name} Journal`,
    itemListElement: blogs.map((b, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${siteUrl}/blog/${b.id}`,
      name: b.title,
    })),
  };

  return (
    <Helmet>
      <script type="application/ld+json">{script(schema)}</script>
    </Helmet>
  );
}
