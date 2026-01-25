
import { Routes, Router } from '@angular/router';
import { inject } from '@angular/core';
import { LoginComponent } from './components/login/login.component';
import { AppLayoutComponent } from './components/layout/app-layout.component';
import { IngestComponent } from './components/ingest/ingest.component';
import { SearchComponent } from './components/search/search.component';
import { ChatComponent } from './components/chat/chat.component';
import { AuthService } from './services/auth.service';

const authGuard = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  
  if (auth.isAuthenticated()) {
    return true;
  }
  
  return router.createUrlTree(['/login']);
};

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { 
    path: 'dashboard', 
    component: AppLayoutComponent,
    canActivate: [authGuard],
    children: [
        { path: '', redirectTo: 'ingest', pathMatch: 'full' },
        { path: 'ingest', component: IngestComponent },
        { path: 'search', component: SearchComponent },
        { path: 'chat', component: ChatComponent }
    ]
  }
];
