
import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // Signals
  currentUser = signal<{ email: string } | null>(null);

  constructor(private router: Router) {
    // Check local storage on init (mock persistence)
    const stored = localStorage.getItem('dv_user');
    if (stored) {
      this.currentUser.set(JSON.parse(stored));
    }
  }

  login(email: string) {
    const user = { email };
    this.currentUser.set(user);
    localStorage.setItem('dv_user', JSON.stringify(user));
    this.router.navigate(['/dashboard/ingest']);
  }

  logout() {
    this.currentUser.set(null);
    localStorage.removeItem('dv_user');
    this.router.navigate(['/login']);
  }

  isAuthenticated() {
    return this.currentUser() !== null;
  }
}
