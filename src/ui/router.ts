import { useEffect, useState } from 'react';

export type Route =
  | 'dashboard'
  | 'news'
  | 'football'
  | 'templates'
  | 'library'
  | 'control'
  | 'settings'
  | 'output';

const ROUTES: Route[] = [
  'dashboard',
  'news',
  'football',
  'templates',
  'library',
  'control',
  'settings',
  'output',
];

export function currentRoute(): Route {
  const hash = typeof location !== 'undefined' ? location.hash : '';
  const raw = hash.replace(/^#\/?/, '').split('?')[0];
  return (ROUTES as string[]).includes(raw) ? (raw as Route) : 'dashboard';
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => currentRoute());
  useEffect(() => {
    const onChange = () => setRoute(currentRoute());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export function navigate(route: Route) {
  if (currentRoute() === route) return;
  window.location.hash = `#/${route}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      el.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
