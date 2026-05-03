import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteSettings } from '../context/SiteSettings';

export default function GoogleAnalytics() {
  const s = useSiteSettings();
  const id = s.analytics?.googleAnalyticsId?.trim();
  const location = useLocation();
  const injected = useRef(false);

  // Inject gtag scripts once when an ID is available
  useEffect(() => {
    if (!id || injected.current) return;
    injected.current = true;

    const script1 = document.createElement('script');
    script1.id = 'ga-loader';
    script1.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    script1.async = true;
    document.head.appendChild(script1);

    const script2 = document.createElement('script');
    script2.id = 'ga-init';
    script2.innerHTML = [
      'window.dataLayer = window.dataLayer || [];',
      'function gtag(){dataLayer.push(arguments);}',
      "gtag('js', new Date());",
      `gtag('config', '${id}');`,
    ].join('\n');
    document.head.appendChild(script2);
  }, [id]);

  // Fire a pageview on every route change
  useEffect(() => {
    if (!id || typeof (window as any).gtag !== 'function') return;
    (window as any).gtag('config', id, { page_path: location.pathname + location.search });
  }, [id, location]);

  return null;
}
