# CommonCMS

A reusable headless CMS built with **Express + React/TypeScript**. Drop it into any project for instant admin panels, site settings, blog/product management, media uploads, and live theme control.

---

## What's Included

### `server/` — Express API (port 4000)
| Route | Description |
|-------|-------------|
| `POST /api/auth/login` | JWT login (configure password in `index.js`) |
| `GET/PUT /api/settings` | Site-wide settings (public GET, auth PUT) |
| `GET/POST/PUT/DELETE /api/products` | Products CRUD |
| `GET/POST/PUT/DELETE /api/blogs` | Blog posts CRUD |
| `GET /api/enquiries` · `DELETE` | Contact form submissions |
| `GET /api/subscribers` · `DELETE` | Newsletter subscribers |
| `POST /api/upload` | Image upload (JPEG/PNG/WebP/GIF, 10 MB) |
| `POST /api/upload/video` | Video upload (MP4/MOV/WebM/AVI, 200 MB) |
| `GET /llms.txt` | LLM/AI discoverability file |
| `GET /sitemap.xml` | Dynamic sitemap |
| `GET /robots.txt` | robots.txt |

### `client/src/` — React/TypeScript modules
| File | Description |
|------|-------------|
| `context/SiteSettings.tsx` | React context — fetches settings once, provides to all components via `useSiteSettings()` |
| `components/ThemeProvider.tsx` | Injects CSS custom properties from CMS theme settings + loads Google Fonts dynamically |
| `components/SEOHead.tsx` | Per-page SEO meta tags, favicon, sitemap link via react-helmet-async |
| `components/GoogleAnalytics.tsx` | GA4 script injection + route-change pageview tracking |
| `components/StructuredData.tsx` | JSON-LD structured data: Organization, WebSite, Product, Article, ItemList |
| `pages/AdminPage.tsx` | Full admin panel — settings, products, blogs, enquiries, subscribers, media, theme |

---

## Quick Start (new project)

### 1. Copy the server
```bash
cp -r CommonCMS/server ./server
cd server && npm install
node index.js   # runs on :4000
```

Configure in `server/index.js`:
```js
const ADMIN_PASSWORD = 'your-secure-password';
const JWT_SECRET     = 'your-jwt-secret';
const PORT           = 4000;
```

### 2. Copy the client files
```bash
cp -r CommonCMS/client/src/context   ./src/context
cp -r CommonCMS/client/src/components ./src/components   # or merge
cp    CommonCMS/client/src/pages/AdminPage.tsx ./src/pages/
```

### 3. Wire into your React app
```tsx
// main.tsx / App.tsx
import { HelmetProvider } from 'react-helmet-async';
import { SiteSettingsProvider } from './context/SiteSettings';
import ThemeProvider from './components/ThemeProvider';
import GoogleAnalytics from './components/GoogleAnalytics';
import { GlobalStructuredData } from './components/StructuredData';

export default function App() {
  return (
    <HelmetProvider>
      <SiteSettingsProvider>
        <ThemeProvider />           {/* injects CSS vars + Google Fonts */}
        <BrowserRouter>
          <GoogleAnalytics />
          <GlobalStructuredData />  {/* put on your home page */}
          {/* your routes */}
        </BrowserRouter>
      </SiteSettingsProvider>
    </HelmetProvider>
  );
}
```

### 4. Add the admin route
```tsx
<Route path="/admin" element={<AdminPage />} />
```

### 5. Proxy API in Vite
```ts
// vite.config.ts
server: {
  proxy: {
    '/api':     'http://localhost:4000',
    '/uploads': 'http://localhost:4000',
  }
}
```

---

## Settings Schema (settings.json)

The CMS manages one settings document with these top-level keys:

```jsonc
{
  "brand":   { "name", "tagline", "logoUrl", "faviconUrl" },
  "hero":    { "headline", "subtext", "ctaLabel", "originLabel" },
  "contact": { "email", "phone", "address", "mapsEmbedUrl" },
  "social":  { "instagram", "facebook", "linkedin", "whatsapp" },
  "theme":   { "colorBg", "colorText", "colorAccent", "colorBorder", "colorNavBg",
               "fontSerif", "fontSans", "heroFontSize", "sectionPadding", "buttonStyle" },
  "seo":     { "siteName", "defaultTitle", "defaultDescription", "defaultOgImage",
               "pages": { "home": {...}, "blog": {...} } },
  "aeo":     { "siteUrl", "organizationType", "organizationDescription",
               "foundingYear", "priceRange", "addressStreet", "addressCity",
               "addressRegion", "addressCountry", "latitude", "longitude" },
  "analytics": { "googleAnalyticsId" },
  "categories": ["string"]
}
```

---

## Syncing Updates Between Projects

### Pull latest CMS into a project
```bash
# From inside your project folder:
./scripts/cms-pull.sh
```

### Push CMS changes back to CommonCMS
```bash
# Edit files in server/ or src/components|context|pages
./scripts/cms-push.sh "feat: add new field to settings"
```

See `scripts/` in individual projects for these helpers.

---

## Projects Using CommonCMS

| Project | Repo | Notes |
|---------|------|-------|
| Marble Archive Website | `angadbakshi/marbleWebsite` | Initial source |

---

## License
MIT — use freely across your own projects.
