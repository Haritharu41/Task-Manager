import { Injectable } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateChild,
  Router,
  UrlTree,
} from '@angular/router';

import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivateChild {
  constructor(private auth: AuthService, private router: Router) {
  }

  canActivateChild(route: ActivatedRouteSnapshot): boolean | UrlTree {
    const user = this.auth.getUser();
    console.log('user', user);
    // safety net in case it's used without AuthGuard
    if (!user) return this.router.createUrlTree(['/login']);

    const roles = route.data['roles'] as string[] | undefined;
    console.log('roles', roles);
    const users = route.data['users'] as string[] | undefined;
    console.log('users', users);

    // no restriction set: allow
    console.log('no restriction set: allow');
    if (!roles && !users) return true;
    console.log('after no restriction set: allow');

    if (roles?.includes(user.role) || users?.includes(user.email)) return true;

    return this.router.createUrlTree(['/unauthorized']);
  }
}
