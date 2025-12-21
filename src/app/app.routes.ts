import { Routes } from '@angular/router';
import { GuestGuard } from '@/app/guards/guest.guard';
import { AuthGuard } from '@/app/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  {
    path: 'login',
    loadComponent: () =>
      import('@/app/pages/login/login').then(m => m.Login),
    canActivate: [GuestGuard]
  },

  {
    path: 'dashboard',
    loadComponent: () =>
      import('./pages/dashboard/dashboard').then(m => m.Dashboard),
    canActivate: [AuthGuard]
  }
];
