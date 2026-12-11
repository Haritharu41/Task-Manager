import { Injectable } from '@angular/core';

export type Role = 'admin' | 'manager' | 'user';

interface AppUser {
  email: string;
  password: string;
  role: Role;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  // fixed users (frontend only)
  private readonly USERS: AppUser[] = [
    { email: 'test@gmail.com', password: 'test@123', role: 'user' },
    { email: 'admin@gmail.com', password: 'admin@123', role: 'admin' },
    { email: 'manager@gmail.com', password: 'manager@123', role: 'manager' },
  ];
  private readonly KEY = 'isLoggedIn';
  private readonly USER_KEY = 'currentUser';

  login(email: string, password: string): boolean {
    const found = this.USERS.find(
      (u) => u.email === email.trim().toLowerCase() && u.password === password
    );

    if (found) {
      localStorage.setItem(this.KEY, 'true');

      localStorage.setItem(
        this.USER_KEY,
        JSON.stringify({ email: found.email, role: found.role })
      );
    }
    return !!found;
  }

  logout(): void {
    localStorage.removeItem(this.KEY);
    localStorage.removeItem(this.USER_KEY);
  }

  isLoggedIn(): boolean {
    return localStorage.getItem(this.KEY) === 'true';
  }

  // like Auth::user()
  getUser(): { email: string; role: Role } | null {
    return JSON.parse(localStorage.getItem(this.USER_KEY) ?? 'null');
  }

  hasRole(roles: Role[]): boolean {
  const user = this.getUser();
  return !!user && roles.includes(user.role);
}
}
