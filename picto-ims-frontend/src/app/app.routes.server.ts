import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Server },
  { path: 'login', renderMode: RenderMode.Server },
  // Protected pages verify browser sessions before loading account data.
  { path: '**', renderMode: RenderMode.Client },
];
