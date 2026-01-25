
import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService, ConversationItem } from '../../services/data.service';
import { jsPDF } from 'jspdf';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-5xl mx-auto h-full flex flex-col">
       <div class="flex justify-between items-end mb-6">
          <div>
            <h1 class="text-3xl font-bold text-slate-900">Search DB</h1>
            <p class="text-slate-500">Find specific conversations and export them.</p>
          </div>
          <div class="flex gap-2">
            <button 
                (click)="exportResults()" 
                [disabled]="searchResults().length === 0"
                class="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                Export CSV
            </button>
            <button 
                (click)="exportPDF()" 
                [disabled]="searchResults().length === 0"
                class="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                Export PDF
            </button>
          </div>
       </div>

       <!-- Search Bar -->
       <div class="relative mb-4">
          <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
             <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
          <input 
            type="text" 
            [(ngModel)]="searchQuery" 
            (keyup.enter)="performSearch()"
            class="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none shadow-sm text-lg"
            placeholder="Search keywords, topics, or exact phrases..."
          />
          <button 
            (click)="performSearch()"
            class="absolute right-2 top-2 bottom-2 bg-brand-600 text-white px-4 rounded-lg hover:bg-brand-700 transition">
            Search
          </button>
       </div>

       <!-- Recent Searches -->
       @if (recentSearches().length > 0) {
         <div class="mb-6 flex flex-wrap gap-2 items-center">
            <span class="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">Recent:</span>
            @for (query of recentSearches(); track $index) {
                <button 
                    (click)="setSearch(query)"
                    class="px-3 py-1 bg-white border border-slate-200 hover:border-brand-300 hover:bg-brand-50 text-slate-600 text-sm rounded-full transition flex items-center gap-1 group"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 text-slate-400 group-hover:text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    {{ query }}
                </button>
            }
            <button (click)="clearRecent()" class="ml-2 text-xs text-slate-400 hover:text-red-500 transition" title="Clear History">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </button>
         </div>
       }

       <!-- Results List -->
       <div class="flex-1 overflow-y-auto pr-2 space-y-4">
          @if (hasSearched() && searchResults().length === 0) {
            <div class="text-center py-12">
               <div class="bg-slate-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                 <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
               </div>
               <h3 class="text-lg font-medium text-slate-900">No results found</h3>
               <p class="text-slate-500">Try adjusting your search terms.</p>
            </div>
          } @else if (!hasSearched()) {
            <div class="text-center py-12 opacity-50">
               <p>Enter a query to start searching your ingested data.</p>
            </div>
          }

          @for (item of searchResults(); track item.id) {
             <div class="bg-white p-5 rounded-xl border border-slate-200 hover:border-brand-300 hover:shadow-md transition group">
                <div class="flex justify-between items-start mb-2">
                   <h3 class="font-bold text-lg text-brand-700 group-hover:text-brand-600">{{ item.title }}</h3>
                   <span class="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded">{{ item.messages.length }} msgs</span>
                </div>
                
                <div class="space-y-2 mt-3">
                   <!-- Show snippet of first matching message or first message -->
                   <div class="text-sm text-slate-600 bg-slate-50 p-3 rounded border border-slate-100 italic">
                      "{{ getPreview(item) }}"
                   </div>
                </div>
             </div>
          }
       </div>
    </div>
  `
})
export class SearchComponent implements OnInit {
  dataService = inject(DataService);
  
  searchQuery = '';
  searchResults = signal<ConversationItem[]>([]);
  hasSearched = signal(false);
  recentSearches = signal<string[]>([]);

  ngOnInit() {
    const stored = localStorage.getItem('dv_recent_searches');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
            this.recentSearches.set(parsed);
        }
      } catch (e) {
        // Ignore error
      }
    }
  }

  performSearch() {
    if (!this.searchQuery.trim()) return;

    this.updateRecentSearches(this.searchQuery.trim());

    this.hasSearched.set(true);
    const results = this.dataService.search(this.searchQuery);
    this.searchResults.set(results);
  }

  setSearch(query: string) {
    this.searchQuery = query;
    this.performSearch();
  }

  updateRecentSearches(query: string) {
    this.recentSearches.update(prev => {
        // Remove duplicate case-insensitive
        const filtered = prev.filter(q => q.toLowerCase() !== query.toLowerCase());
        // Add to top, limit to 8
        const updated = [query, ...filtered].slice(0, 8);
        localStorage.setItem('dv_recent_searches', JSON.stringify(updated));
        return updated;
    });
  }

  clearRecent() {
    this.recentSearches.set([]);
    localStorage.removeItem('dv_recent_searches');
  }

  getPreview(item: ConversationItem): string {
    // If search query exists, try to find the part of the message that matches
    if (this.searchQuery) {
        const lowerQ = this.searchQuery.toLowerCase();
        const match = item.messages.find(m => m.content.toLowerCase().includes(lowerQ));
        if (match) {
            // simple truncate
            return match.content.length > 150 ? match.content.substring(0, 150) + '...' : match.content;
        }
    }
    // Fallback to first user message
    const firstMsg = item.messages.find(m => m.role === 'user');
    return firstMsg ? (firstMsg.content.length > 150 ? firstMsg.content.substring(0, 150) + '...' : firstMsg.content) : 'No content preview';
  }

  exportResults() {
    if (this.searchResults().length === 0) return;

    // Convert to CSV
    const rows = [['Conversation ID', 'Title', 'Role', 'Message', 'Timestamp']];
    
    this.searchResults().forEach(conv => {
       conv.messages.forEach(msg => {
          rows.push([
             conv.id,
             `"${conv.title.replace(/"/g, '""')}"`, // Escape quotes
             msg.role,
             `"${msg.content.replace(/"/g, '""').replace(/\n/g, ' ')}"`, // Escape quotes and newlines
             msg.timestamp ? new Date(msg.timestamp * 1000).toISOString() : ''
          ]);
       });
    });

    const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `datavault_export_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  exportPDF() {
    if (this.searchResults().length === 0) return;

    const doc = new jsPDF();
    let yPos = 20;
    const margin = 20;
    const pageWidth = doc.internal.pageSize.getWidth();
    const maxLineWidth = pageWidth - (margin * 2);

    doc.setFontSize(18);
    doc.text("DataVault Search Export", margin, yPos);
    yPos += 15;

    this.searchResults().forEach((conv, i) => {
        // New Page Check
        if (yPos > 270) {
            doc.addPage();
            yPos = 20;
        }

        // Title
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(14, 165, 233); // Brand color (ish)
        const title = `Conversation: ${conv.title}`;
        const splitTitle = doc.splitTextToSize(title, maxLineWidth);
        doc.text(splitTitle, margin, yPos);
        yPos += (splitTitle.length * 6) + 4;

        // Messages
        conv.messages.forEach(msg => {
            if (yPos > 270) {
                doc.addPage();
                yPos = 20;
            }

            doc.setFontSize(10);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(100); 
            doc.text(`${msg.role.toUpperCase()} (${new Date((msg.timestamp || 0) * 1000).toLocaleDateString()}):`, margin, yPos);
            yPos += 5;

            doc.setFont("helvetica", "normal");
            doc.setTextColor(0);
            
            // Handle long content
            const contentLines = doc.splitTextToSize(msg.content, maxLineWidth);
            
            // If content block is huge, we might need multiple pages just for one message
            // But for simple logic, let's just dump it and check page break
            if (yPos + (contentLines.length * 4) > 285) {
                // If it doesn't fit, add page
                doc.addPage();
                yPos = 20;
            }
            
            doc.text(contentLines, margin, yPos);
            yPos += (contentLines.length * 4) + 6;
        });

        // Separator
        doc.setDrawColor(200);
        doc.line(margin, yPos, pageWidth - margin, yPos);
        yPos += 10;
    });

    doc.save(`datavault_pdf_export_${new Date().toISOString().slice(0,10)}.pdf`);
  }
}
