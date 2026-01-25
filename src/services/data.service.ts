
import { Injectable, signal, computed } from '@angular/core';
import { get, set, del } from 'idb-keyval';

export interface ConversationItem {
  id: string;
  title: string;
  messages: MessageItem[];
  create_time?: number;
}

export interface MessageItem {
  role: string;
  content: string;
  timestamp?: number;
}

@Injectable({
  providedIn: 'root'
})
export class DataService {
  // State
  conversations = signal<ConversationItem[]>([]);
  totalSize = signal<number>(0);
  lastImportDate = signal<Date | null>(null);
  isLoading = signal<boolean>(false); // Default to false until we start loading
  
  private currentUserId: string | null = null;

  stats = computed(() => {
    return {
      count: this.conversations().length,
      messages: this.conversations().reduce((acc, curr) => acc + curr.messages.length, 0),
      sizeMb: (this.totalSize() / 1024 / 1024).toFixed(2)
    };
  });

  constructor() {
    // No auto-load in constructor anymore to prevent data leaks between users.
    // Loading is now explicit via loadDataForUser()
  }

  private getStorageKey(): string {
    if (!this.currentUserId) throw new Error('No user logged in');
    return `dv_conversations_${this.currentUserId}`;
  }

  async loadDataForUser(userId: string) {
    if (this.currentUserId === userId && this.conversations().length > 0) return; // Already loaded

    this.currentUserId = userId;
    this.conversations.set([]); // Clear previous state
    this.isLoading.set(true);

    try {
      const key = this.getStorageKey();
      const storedData = await get<ConversationItem[]>(key);
      
      if (storedData && Array.isArray(storedData)) {
        this.conversations.set(storedData);
        this.totalSize.set(JSON.stringify(storedData).length);
        this.lastImportDate.set(new Date());
      } else {
        // No data for this user yet
        this.conversations.set([]);
        this.totalSize.set(0);
      }
    } catch (err) {
      console.error('Failed to load data from storage:', err);
    } finally {
      this.isLoading.set(false);
    }
  }

  async processFile(file: File): Promise<void> {
    if (!this.currentUserId) throw new Error("User must be logged in to ingest data.");

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = async (e) => {
        try {
          const text = e.target?.result as string;
          
          let parsed: ConversationItem[] = [];

          try {
            const json = JSON.parse(text);
            
            // Check if this is a Backup file (array of ConversationItems) or OpenAI Export
            if (Array.isArray(json) && json.length > 0 && json[0].messages && Array.isArray(json[0].messages)) {
                // It's likely our own backup format
                parsed = json;
            } else {
                // Assume OpenAI Export
                parsed = this.parseOpenAIExport(json);
            }
          } catch (e) {
             throw new Error("Failed to parse JSON.");
          }
          
          if (parsed.length === 0) {
             console.warn("Parsed JSON but found 0 conversations. Structure might be unexpected.");
          }

          // Merge with existing or replace? For simplicity and safety, we merge/append logic could be complex.
          // Let's Replace for "Restore" but Append for "Ingest"? 
          // Current logic: Replace/Set. This is safer for consistency.
          
          this.conversations.set(parsed);
          this.totalSize.set(JSON.stringify(parsed).length);
          this.lastImportDate.set(new Date());

          // Persist to IndexedDB scoped to user
          await set(this.getStorageKey(), parsed);
          
          resolve();
        } catch (err) {
          console.error("Parse error", err);
          reject(new Error('Invalid JSON file format. Please upload a valid conversations.json from OpenAI or a DataVault Backup.'));
        }
      };
      
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  async exportFullDatabase() {
    if (!this.conversations().length) return;

    const data = JSON.stringify(this.conversations(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `datavault_backup_${this.currentUserId}_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  async clearData() {
    if (!this.currentUserId) return;
    
    this.conversations.set([]);
    this.totalSize.set(0);
    this.lastImportDate.set(null);
    await del(this.getStorageKey());
  }

  // Basic search across titles and message content
  search(query: string): ConversationItem[] {
    if (!query.trim()) return [];
    const lowerQ = query.toLowerCase();
    
    return this.conversations().filter(conv => {
      const titleMatch = conv.title?.toLowerCase().includes(lowerQ);
      if (titleMatch) return true;

      return conv.messages.some(msg => msg.content.toLowerCase().includes(lowerQ));
    });
  }

  // Retrieve relevant context for RAG
  getRelevantContext(query: string, limit = 5): string {
    const results = this.search(query);
    const topResults = results.slice(0, limit);
    
    if (topResults.length === 0) return "No relevant local data found.";

    let context = "Here are some relevant snippets from the user's data:\n\n";
    topResults.forEach((conv, i) => {
      context += `--- Conversation ${i+1}: ${conv.title} ---\n`;
      // Take last 3 messages of conversation to save tokens, or first match
      // Prioritize user/assistant roles for context
      const relevantMsgs = conv.messages.filter(m => m.role === 'user' || m.role === 'assistant').slice(-3);
      
      const snippet = relevantMsgs.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
      context += snippet + "\n\n";
    });
    return context;
  }

  private parseOpenAIExport(data: any): ConversationItem[] {
    if (!Array.isArray(data)) {
      throw new Error('Expected an array of conversations');
    }

    return data.map((item: any) => {
      const messages: MessageItem[] = [];
      
      if (item.mapping) {
        Object.values(item.mapping).forEach((node: any) => {
          const msg = node.message;
          
          if (!msg || !msg.content) return;

          const authorRole = msg.author?.role || 'system';
          if (authorRole === 'system' && !msg.content) return;

          let contentText = '';
          const content = msg.content;

          switch (content.content_type) {
            case 'text':
              if (Array.isArray(content.parts)) {
                contentText = content.parts.filter((p: any) => typeof p === 'string').join('');
              } else if (typeof content.parts === 'string') {
                 contentText = content.parts;
              }
              break;
            case 'code':
              contentText = `[CODE_BLOCK]\n${content.text || ''}`;
              break;
            case 'execution_output':
              contentText = `[EXECUTION_OUTPUT]\n${content.text || ''}`;
              break;
            case 'multimodal_text':
              if (Array.isArray(content.parts)) {
                 contentText = content.parts.map((p: any) => {
                   if (typeof p === 'string') return p;
                   if (p.type === 'image_url') return '[IMAGE_CONTENT]';
                   return '';
                 }).join('\n');
              }
              break;
            default:
              if (Array.isArray(content.parts)) {
                 contentText = content.parts.map((p: any) => {
                    if (typeof p === 'string') return p;
                    return JSON.stringify(p);
                 }).join('');
              }
          }

          if (contentText.trim()) {
            messages.push({
              role: authorRole,
              content: contentText,
              timestamp: msg.create_time
            });
          }
        });

        messages.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
      }

      return {
        id: item.id || crypto.randomUUID(),
        title: item.title || 'Untitled Conversation',
        messages: messages,
        create_time: item.create_time
      };
    });
  }
}
