import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { AiBadgeComponent } from '../../../shared/components/ai-badge.component';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

@Component({
  selector: 'app-contract-chat',
  standalone: true,
  imports: [FormsModule, AiBadgeComponent],
  template: `
    <div class="flex flex-col h-full border-l border-gray-200 bg-white" [class.hidden]="!open()">
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-gray-200 px-4 py-3">
        <div class="flex items-center gap-2">
          <h3 class="text-sm font-semibold text-gray-900">Chat with Contract</h3>
          <app-ai-badge />
        </div>
        <button
          (click)="open.set(false)"
          class="text-gray-400 hover:text-gray-600"
          aria-label="Close chat"
        >
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>

      <!-- Messages -->
      <div class="flex-1 overflow-y-auto p-4 space-y-4" #messagesContainer>
        @if (messages().length === 0) {
          <div class="text-center py-8">
            <p class="text-sm text-gray-400">Ask a question about this contract.</p>
            <p class="text-xs text-gray-300 mt-1">AI will answer based on the contract contents.</p>
          </div>
        }
        @for (msg of messages(); track $index) {
          <div [class]="msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'">
            <div
              [class]="
                'max-w-[85%] rounded-lg px-4 py-2.5 text-sm ' +
                (msg.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-800')
              "
            >
              @if (msg.role === 'assistant') {
                <div class="mb-1">
                  <app-ai-badge />
                </div>
              }
              <div class="whitespace-pre-wrap leading-relaxed">{{ msg.content }}</div>
            </div>
          </div>
        }
        @if (thinking()) {
          <div class="flex justify-start">
            <div class="bg-gray-100 rounded-lg px-4 py-2.5">
              <div class="flex items-center gap-1">
                <div class="h-2 w-2 rounded-full bg-gray-400 animate-bounce"></div>
                <div class="h-2 w-2 rounded-full bg-gray-400 animate-bounce" style="animation-delay: 0.1s"></div>
                <div class="h-2 w-2 rounded-full bg-gray-400 animate-bounce" style="animation-delay: 0.2s"></div>
              </div>
            </div>
          </div>
        }
      </div>

      <!-- Input -->
      <div class="border-t border-gray-200 p-3">
        <form (submit)="$event.preventDefault(); send()" class="flex items-center gap-2">
          <input
            type="text"
            [(ngModel)]="userInput"
            name="userInput"
            class="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            placeholder="Ask about this contract..."
            [disabled]="thinking()"
          />
          <button
            type="submit"
            [disabled]="!userInput.trim() || thinking()"
            class="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
            </svg>
          </button>
        </form>
      </div>
    </div>
  `,
})
export class ContractChatComponent {
  private readonly functions = inject(Functions);

  contractId = input.required<string>();
  open = signal(true);
  messages = signal<ChatMessage[]>([]);
  thinking = signal(false);
  userInput = '';

  async send() {
    const question = this.userInput.trim();
    if (!question) return;

    this.userInput = '';
    this.messages.update((m) => [...m, { role: 'user', content: question }]);
    this.thinking.set(true);

    try {
      const callable = httpsCallable<
        { contractId: string; userMessage: string; conversationHistory: ChatMessage[] },
        { answer: string; citations: string[] }
      >(this.functions, 'chatWithContract');

      const result = await callable({
        contractId: this.contractId(),
        userMessage: question,
        conversationHistory: this.messages().slice(0, -1), // exclude the just-added user message
      });

      let answer = result.data.answer;
      if (result.data.citations?.length) {
        answer += '\n\nSources: ' + result.data.citations.join(', ');
      }

      this.messages.update((m) => [...m, { role: 'assistant', content: answer }]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to get response';
      this.messages.update((m) => [
        ...m,
        { role: 'assistant', content: `Error: ${msg}` },
      ]);
    } finally {
      this.thinking.set(false);
    }
  }
}
