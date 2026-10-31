import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);

  // Récupère le user depuis localStorage
  const currentUser = localStorage.getItem('user');
  const token = localStorage.getItem('token');

  if (!token) {
    router.navigate(['/']); // redirige vers login
    return false;
  }

  return true;
};
