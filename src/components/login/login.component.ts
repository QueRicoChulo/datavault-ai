
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div class="bg-white p-8 rounded-xl shadow-lg w-full max-w-md border border-slate-200">
        <div class="text-center mb-8">
          <div class="w-16 h-16 bg-brand-600 rounded-2xl mx-auto flex items-center justify-center mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
            </svg>
          </div>
          <h1 class="text-2xl font-bold text-slate-800">DataVault AI</h1>
          <p class="text-slate-500 mt-2">
            {{ isSignUp() ? 'Create your secure account' : 'Secure Authentication for Your Data' }}
          </p>
        </div>

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="space-y-6">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
            <input 
              type="email" 
              formControlName="email"
              class="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition"
              placeholder="you@example.com"
            />
             @if (loginForm.get('email')?.touched && loginForm.get('email')?.invalid) {
                <p class="text-red-500 text-xs mt-1">Please enter a valid email.</p>
             }
          </div>

          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input 
              type="password" 
              formControlName="password"
              class="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition"
              placeholder="••••••••"
            />
             @if (isSignUp() && loginForm.get('password')?.touched && loginForm.get('password')?.invalid) {
                <p class="text-slate-400 text-xs mt-1">Must be at least 6 characters.</p>
             }
          </div>

          @if (!isSignUp()) {
            <div class="flex items-center justify-between">
               <div class="flex items-center">
                 <input type="checkbox" id="remember" class="h-4 w-4 text-brand-600 rounded border-gray-300">
                 <label for="remember" class="ml-2 block text-sm text-slate-600">Remember me</label>
               </div>
               <a href="#" class="text-sm text-brand-600 hover:text-brand-800">Forgot password?</a>
            </div>
          }

          <button 
            type="submit" 
            [disabled]="loginForm.invalid"
            class="w-full bg-brand-600 hover:bg-brand-700 text-white font-medium py-2.5 rounded-lg transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed">
            {{ isSignUp() ? 'Create Account' : 'Sign In' }}
          </button>
        </form>

        <div class="mt-6 text-center text-sm text-slate-500">
          <button (click)="toggleMode()" class="text-brand-600 font-medium hover:underline focus:outline-none">
            {{ isSignUp() ? 'Already have an account? Sign In' : 'Don\\'t have an account? Sign up for free' }}
          </button>
          
          <div class="mt-8 border-t border-slate-200 pt-4">
            <p class="text-xs text-slate-400">
               VPS Compatible • Self-Hosted Ready • Local Processing
            </p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  fb = inject(FormBuilder);
  auth = inject(AuthService);
  isSignUp = signal(false);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  toggleMode() {
    this.isSignUp.update(v => !v);
    this.loginForm.reset();
  }

  onSubmit() {
    if (this.loginForm.valid) {
      const email = this.loginForm.get('email')?.value!;
      // In a real app, isSignUp() would trigger a registration API call.
      // Here we just authenticate directly.
      this.auth.login(email);
    }
  }
}
