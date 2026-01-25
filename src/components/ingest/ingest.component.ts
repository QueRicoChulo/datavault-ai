
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../services/data.service';

@Component({
  selector: 'app-ingest',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-4xl mx-auto">
      <div class="flex justify-between items-start mb-6">
         <div>
            <h1 class="text-3xl font-bold text-slate-900">Ingest Data</h1>
            <p class="text-slate-500 mt-1">Manage your DataVault content.</p>
         </div>
         <div class="flex gap-2">
            @if (dataService.stats().count > 0) {
               <button (click)="backupData()" class="flex items-center gap-2 px-3 py-2 bg-slate-100 text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-200 transition text-sm font-medium">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    Backup Vault
               </button>
               <button (click)="clearData()" class="text-sm text-red-600 hover:text-red-700 border border-red-200 bg-red-50 px-3 py-2 rounded-lg hover:bg-red-100 transition font-medium">
                    Clear All
               </button>
            }
         </div>
      </div>

      @if (dataService.isLoading()) {
         <div class="p-12 text-center bg-white rounded-2xl shadow-sm border border-slate-200">
            <div class="animate-spin w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p class="text-slate-500">Loading your secure data...</p>
         </div>
      } @else {
        <div class="grid md:grid-cols-3 gap-6 mb-8">
            <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <div class="text-slate-400 text-sm font-medium uppercase tracking-wide">Records</div>
                <div class="text-3xl font-bold text-slate-800 mt-2">{{ dataService.stats().count }}</div>
            </div>
            <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <div class="text-slate-400 text-sm font-medium uppercase tracking-wide">Total Messages</div>
                <div class="text-3xl font-bold text-slate-800 mt-2">{{ dataService.stats().messages }}</div>
            </div>
            <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <div class="text-slate-400 text-sm font-medium uppercase tracking-wide">Data Size</div>
                <div class="text-3xl font-bold text-slate-800 mt-2">{{ dataService.stats().sizeMb }} MB</div>
            </div>
        </div>

        <!-- Upload Zone -->
        <div 
            class="border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-200 relative group cursor-pointer"
            [class.border-brand-500]="isDragging()"
            [class.bg-brand-50]="isDragging()"
            [class.border-slate-300]="!isDragging()"
            [class.hover:border-brand-400]="!isDragging()"
            (dragover)="onDragOver($event)"
            (dragleave)="onDragLeave($event)"
            (drop)="onDrop($event)"
            (click)="fileInput.click()"
        >
            <div *ngIf="isProcessing()" class="absolute inset-0 bg-white/90 flex items-center justify-center rounded-2xl z-10 backdrop-blur-sm">
               <div class="flex flex-col items-center">
                  <div class="w-10 h-10 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin mb-4"></div>
                  <p class="text-brand-700 font-medium">Processing & Encrypting locally...</p>
               </div>
            </div>

            <div class="mb-4">
               <div class="w-16 h-16 bg-brand-100 text-brand-600 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
               </div>
            </div>
            
            <h3 class="text-xl font-bold text-slate-800 mb-2">Import Data or Backup</h3>
            <p class="text-slate-500 mb-6 max-w-md mx-auto">
               Drag & Drop your OpenAI <code class="bg-slate-100 px-1 rounded text-slate-700">conversations.json</code> or a previously exported <code class="bg-slate-100 px-1 rounded text-slate-700">datavault_backup.json</code>
            </p>
            
            <input 
                type="file" 
                #fileInput 
                (change)="onFileSelected($event)" 
                class="hidden" 
                accept=".json,application/json"
            >
            <button 
                class="bg-brand-600 hover:bg-brand-700 text-white px-6 py-2.5 rounded-lg font-medium transition shadow-sm hover:shadow-md">
                Select File
            </button>
        </div>

        @if (errorMessage()) {
            <div class="mt-6 p-4 bg-red-50 text-red-700 rounded-lg border border-red-100 flex items-center gap-3 animate-fade-in">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" /></svg>
            {{ errorMessage() }}
            </div>
        }

        @if (successMessage()) {
            <div class="mt-6 p-4 bg-green-50 text-green-700 rounded-lg border border-green-100 flex items-center gap-3 animate-fade-in">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg>
            {{ successMessage() }}
            </div>
        }
      }
    </div>
  `
})
export class IngestComponent {
  dataService = inject(DataService);
  
  isDragging = signal(false);
  isProcessing = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  onDragOver(e: DragEvent) {
    e.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(e: DragEvent) {
    e.preventDefault();
    this.isDragging.set(false);
  }

  onDrop(e: DragEvent) {
    e.preventDefault();
    this.isDragging.set(false);
    
    if (e.dataTransfer?.files.length) {
      this.handleFile(e.dataTransfer.files[0]);
    }
  }

  onFileSelected(e: Event) {
    const input = e.target as HTMLInputElement;
    if (input.files?.length) {
      this.handleFile(input.files[0]);
    }
  }

  async handleFile(file: File) {
    this.isProcessing.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    try {
      await this.dataService.processFile(file);
      this.successMessage.set(`Successfully loaded ${file.name}. Vault updated.`);
    } catch (err: any) {
      this.errorMessage.set(err.message || "Unknown error occurred during ingestion.");
    } finally {
      this.isProcessing.set(false);
      // Reset input value to allow re-uploading same file if needed
    }
  }

  async clearData() {
    if (confirm('Are you sure you want to delete all ingested data? This cannot be undone.')) {
        await this.dataService.clearData();
        this.successMessage.set('Vault cleared successfully.');
        this.errorMessage.set(null);
    }
  }

  async backupData() {
    try {
        await this.dataService.exportFullDatabase();
        this.successMessage.set('Backup generated successfully.');
    } catch (err) {
        this.errorMessage.set('Failed to generate backup.');
    }
  }
}
