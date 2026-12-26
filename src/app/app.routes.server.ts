import { Routes } from '@angular/router';
import { RenderMode, ServerRoute } from '@angular/ssr';
import { MARKETING_ROUTES } from './pages/marketing/marketing.routes';

/**
 * Which routes get rendered to HTML at build time.
 *
 * Every public page. A client-rendered Angular app paints nothing until its
 * JavaScript has downloaded, parsed and bootstrapped — on a throttled phone that
 * is seconds of blank screen, and a search engine has to run the script before
 * it sees a word. Prerendering ships the finished markup instead (nginx serves
 * <path>/index.html), and the JS hydrates it afterwards.
 *
 * The marketing pages (about, services, solutions, projects, MOI, journal,
 * support) are read from MARKETING_ROUTES, so a page added there is prerendered
 * without touching this file.
 *
 * Everything else stays client-rendered:
 * - the portals sit behind auth guards and are per-user, and their URLs contain
 *   ids that do not exist until a record does;
 * - /cameras loads live counts from the API when it opens, so built ahead of
 *   time it would carry a loading or error state instead of the catalogue.
 */
const PUBLIC_PAGES = ['', 'contact', 'sifeddine', 'mohammad-abdel-hakeem', ...pagesOf(MARKETING_ROUTES)];

export const serverRoutes: ServerRoute[] = [
  ...PUBLIC_PAGES.map((path): ServerRoute => ({ path, renderMode: RenderMode.Prerender })),
  { path: '**', renderMode: RenderMode.Client },
];

/** The full path of every page in a route table, skipping redirects. */
function pagesOf(routes: Routes, prefix = ''): string[] {
  return routes.flatMap((route) => {
    if (route.redirectTo !== undefined || route.path === undefined) return [];
    const path = [prefix, route.path].filter(Boolean).join('/');
    return route.children ? pagesOf(route.children, path) : [path];
  });
}
