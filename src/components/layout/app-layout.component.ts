
import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { DataService } from '../../services/data.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="flex h-screen bg-slate-50">
      <!-- Sidebar -->
      <aside class="w-64 bg-slate-900 text-slate-300 flex-shrink-0 hidden md:flex flex-col">
        <div class="p-6 border-b border-slate-800">
           <h2 class="text-xl font-bold text-white flex items-center gap-2">
            <span class="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center text-white text-sm">DV</span>
            DataVault
           </h2>
        </div>
        
        <nav class="flex-1 p-4 space-y-1">
          <a routerLink="/dashboard/ingest" routerLinkActive="bg-slate-800 text-white" class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
            Import Data
          </a>
          <a routerLink="/dashboard/search" routerLinkActive="bg-slate-800 text-white" class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition">
             <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            Search DB
          </a>
          <a routerLink="/dashboard/chat" routerLinkActive="bg-slate-800 text-white" class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
            Chat with Data
          </a>
        </nav>

        <div class="p-4 border-t border-slate-800">
           <div class="flex items-center gap-3 mb-4">
             <div class="w-8 h-8 rounded-full bg-brand-500 flex items-center justify-center text-white font-bold text-xs">
                {{ getUserInitials() }}
             </div>
             <div class="text-sm">
                <p class="text-white">{{ auth.currentUser()?.email }}</p>
                <p class="text-xs text-slate-500">Pro Plan (VPS)</p>
             </div>
           </div>
           <button (click)="auth.logout()" class="w-full text-xs text-center py-2 text-slate-400 hover:text-white border border-slate-700 rounded hover:border-slate-600 transition">
             Sign Out
           </button>
        </div>
      </aside>

      <!-- Main Content -->
      <main class="flex-1 flex flex-col overflow-hidden relative">
        <!-- Mobile Header -->
        <header class="md:hidden bg-slate-900 text-white p-4 flex justify-between items-center">
            <span class="font-bold">DataVault</span>
            <button (click)="auth.logout()" class="text-xs border border-slate-600 px-2 py-1 rounded">Logout</button>
        </header>

        <!-- Dynamic Content -->
        <div class="flex-1 overflow-auto p-4 md:p-8">
           <router-outlet></router-outlet>
        </div>
      </main>
    </div>
  `
})
export class AppLayoutComponent implements OnInit {
  auth = inject(AuthService);
  dataService = inject(DataService);

  ngOnInit() {
    const user = this.auth.currentUser();
    if (user && user.email) {
        this.dataService.loadDataForUser(user.email);
    }
  }

  getUserInitials() {
    const email = this.auth.currentUser()?.email || '';
    return email.substring(0, 2).toUpperCase();
  }
}
