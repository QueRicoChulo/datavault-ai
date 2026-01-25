
import { Component, inject, signal, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../services/data.service';
import { GeminiService } from '../../services/gemini.service';

interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
  isSystem?: boolean;
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="flex flex-col h-full max-w-5xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <!-- Chat Header -->
      <div class="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center">
         <div>
            <h2 class="font-bold text-slate-800">Chat with Data</h2>
            <p class="text-xs text-slate-500">Powered by Gemini 2.5 Flash • Context Aware</p>
         </div>
         <button (click)="clearChat()" class="text-xs text-red-500 hover:text-red-700 font-medium">Clear History</button>
      </div>

      <!-- Messages Area -->
      <div class="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50" #scrollContainer>
         @if (messages().length === 0) {
            <div class="flex flex-col items-center justify-center h-full text-slate-400">
               <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mb-4 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
               <p>Ask questions about your ingested data.</p>
               <p class="text-sm mt-2">"What was I talking about regarding Python?"</p>
            </div>
         }

         @for (msg of messages(); track $index) {
            <div [class]="msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'">
               <div 
                  class="max-w-[80%] rounded-2xl p-4 shadow-sm"
                  [class.bg-brand-600]="msg.role === 'user'"
                  [class.text-white]="msg.role === 'user'"
                  [class.bg-white]="msg.role === 'ai'"
                  [class.text-slate-800]="msg.role === 'ai'"
                  [class.border]="msg.role === 'ai'"
                  [class.border-slate-200]="msg.role === 'ai'"
               >
                  <div class="whitespace-pre-wrap leading-relaxed">{{ msg.text }}</div>
               </div>
            </div>
         }

         @if (isLoading()) {
            <div class="flex justify-start">
               <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-2">
                  <div class="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                  <div class="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style="animation-delay: 0.2s"></div>
                  <div class="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style="animation-delay: 0.4s"></div>
               </div>
            </div>
         }
      </div>

      <!-- Input Area -->
      <div class="p-4 bg-white border-t border-slate-200">
         <div class="relative">
            <input 
               type="text" 
               [(ngModel)]="currentInput" 
               (keyup.enter)="sendMessage()"
               placeholder="Ask anything about your data..."
               class="w-full pl-4 pr-12 py-3 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition"
               [disabled]="isLoading()"
            />
            <button 
               (click)="sendMessage()" 
               [disabled]="!currentInput.trim() || isLoading()"
               class="absolute right-2 top-2 bottom-2 bg-brand-600 text-white p-2 rounded-lg hover:bg-brand-700 disabled:opacity-50 disabled:bg-slate-400 transition">
               <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 transform rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
            </button>
         </div>
      </div>
    </div>
  `
})
export class ChatComponent implements AfterViewChecked {
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;
  
  dataService = inject(DataService);
  geminiService = inject(GeminiService);

  messages = signal<ChatMessage[]>([]);
  currentInput = '';
  isLoading = signal(false);

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch (err) { }
  }

  async sendMessage() {
    if (!this.currentInput.trim() || this.isLoading()) return;

    const userMsg = this.currentInput;
    this.currentInput = '';
    
    // Add user message
    this.messages.update(msgs => [...msgs, { role: 'user', text: userMsg }]);
    this.isLoading.set(true);

    try {
      // 1. Get Context (RAG Lite)
      const context = this.dataService.getRelevantContext(userMsg);
      
      // 2. Define System Prompt
      const systemPrompt = `You are DataVault AI, a secure analyst for the user's personal data. 
      
      INSTRUCTIONS:
      1. PRIORITIZE the provided 'Context from my data' above all other knowledge.
      2. If the answer is found in the context, explicitly reference the conversation title.
      3. If the answer is NOT in the context, state: "I couldn't find this information in your uploaded data," then provide a general answer if helpful.
      4. Maintain a professional, private, and helpful persona.`;

      // 3. Call Gemini
      const aiResponse = await this.geminiService.generateResponse(userMsg, context, systemPrompt);
      
      // 4. Add AI Response
      this.messages.update(msgs => [...msgs, { role: 'ai', text: aiResponse }]);
    } catch (error) {
      this.messages.update(msgs => [...msgs, { role: 'ai', text: 'Sorry, I encountered an error processing your request. Please check if your API key is valid.' }]);
    } finally {
      this.isLoading.set(false);
    }
  }

  clearChat() {
    this.messages.set([]);
  }
}
