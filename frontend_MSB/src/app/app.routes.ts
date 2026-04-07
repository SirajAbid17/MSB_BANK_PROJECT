import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from './Components/auth/auth';
import { Home } from './Components/home/home';

import { Account } from './Components/account/account';
import { Transaction } from './Components/transaction/transaction';
import { SystemUser } from './Components/system-user/system-user';
import { Card } from './Components/card/card';
import { AdminComponent } from './Components/admin/admin';
import { Loan } from './Components/loan/loan';
import { AuthService } from './Services/auth-service';
import { Router } from '@angular/router';


export const authGuard = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

 
  const isLoggedIn = authService.isLoggedIn() || localStorage.getItem('isLoggedIn') === 'true';

  if (isLoggedIn) {
    return true;
  } else {
    router.navigate(['/auth']);
    return false;
  }
};

export const systemUserGuard = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const user = authService.getCurrentUserValue();

  if (user && user.SystemUser === true) {
    return true;
  } else {
    router.navigate(['/']);
    return false;
  }
};

export const loginGuard = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    router.navigate(['/']);
    return false;
  } else {
    return true;
  }
};

export const routes: Routes = [
  { path: 'auth', component: Auth, canActivate: [loginGuard] },
  { path: '', component: Home, canActivate: [authGuard] },

  { path: 'account', component: Account, canActivate: [authGuard] },
  { path: 'transaction', component: Transaction, canActivate: [authGuard] },
  { path: 'card', component: Card, canActivate: [authGuard] },
  { path: 'loan', component: Loan, canActivate: [authGuard] },
  { path: 'system', component: SystemUser, canActivate: [authGuard, systemUserGuard] },
  { path: 'admin', component: AdminComponent, canActivate: [authGuard, systemUserGuard] },
  { path: '**', redirectTo: 'auth' },
];
