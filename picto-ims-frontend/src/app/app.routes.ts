import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
	pathMatch: 'full'
  },
  {
    path: 'userprofile',
    canActivate: [AuthGuard],
    data: { roles: ['Admin'] },
    loadComponent: () =>
      import('./components/users/users').then(m => m.Users)
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./components/login/login').then(m => m.Login)
  },
  {
    path: 'inventory',
    canActivate: [AuthGuard],
    loadComponent: () =>
      import('./components/inventory/inventory').then(m => m.Inventory)
  },
  {
    path: 'dashboard',
    canActivate: [AuthGuard],
    loadComponent: () =>
      import('./components/dashboard/dashboard').then(m => m.Dashboard)
  },
  {
    path: 'requisitions',
    canActivate: [AuthGuard],
    loadComponent: () =>
      import('./components/requisitions/requisitions').then(m => m.Requisitions)
  },
  {
    path: 'audit',
    canActivate: [AuthGuard],
    data: { roles: ['Admin'] },
    loadComponent: () => import('./components/audit/audit').then(m => m.Audit)
  },
  {
    path: 'archive',
    canActivate: [AuthGuard],
    data: { roles: ['Admin', 'Manager'] },
    loadComponent: () =>
      import('./components/archive/archive').then(m => m.Archive)
  }
  /*
  {
    path: 'requests',
    loadComponent: () =>
      import('./components/requests/requests').then(m => m.Requests)
  },
  {
    path: 'transfers',
    loadComponent: () =>
      import('./components/transfers/transfers').then(m => m.Transfers)
  },
  {
    path: 'repairs',
    loadComponent: () =>
      import('./components/repairs/repairs').then(m => m.Repairs)
  }*/
];
