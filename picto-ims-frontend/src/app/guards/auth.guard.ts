import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable, catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<boolean | UrlTree> | boolean | UrlTree {
    if (!isPlatformBrowser(this.platformId)) return false;

    const login = this.router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    if (!this.auth.getToken()) return login;

    const allowedRoles = route.data['roles'] as readonly string[] | undefined;
    return this.auth.getCurrentUserDetails().pipe(
      map(account => !allowedRoles || allowedRoles.includes(account.role)
        ? true : this.router.createUrlTree(['/dashboard'])),
      catchError(error => of(error instanceof HttpErrorResponse && error.status === 401 ? login : false))
    );
  }
}
