import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthService {
  // fixed credentials (frontend only, practice project)
  private readonly EMAIL = 'test@gmail.com';
  private readonly PASSWORD = 'test@123';
  private readonly KEY = 'isLoggedIn';

  // returns true if email and password match
  login(email: string, password: string): boolean {
    const ok =
      email.trim().toLowerCase() === this.EMAIL && password === this.PASSWORD;

    if (ok) {
      localStorage.setItem(this.KEY, 'true'); // survives a page refresh
    }
    return ok;
  }

  logout(): void {
    localStorage.removeItem(this.KEY);
  }

  isLoggedIn(): boolean {
    return localStorage.getItem(this.KEY) === 'true';
  }
}
