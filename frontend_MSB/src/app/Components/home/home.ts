import { Component, ElementRef, ViewChild, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HeroSection } from "../hero-section/hero-section";
import { Aiservices } from '../../Services/aiservices';
import { AuthService } from '../../Services/auth-service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

interface ChatMessage {
  text: string;
  isUser: boolean;
  timestamp: Date;
  formattedText?: SafeHtml;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, HeroSection],
  templateUrl: './home.html',
  styleUrls: ['./home.css']
})
export class Home implements AfterViewChecked {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;
  
  isChatOpen = false;
  messages: ChatMessage[] = [];
  userMessage = '';
  isLoading = false;

  constructor(
    private aiService: Aiservices,
    private authService: AuthService,
    private sanitizer: DomSanitizer
  ) {
   
    this.addMessage("Hello! I'm MSB Bank's AI Assistant. How can I help you today?", false);
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  addMessage(text: string, isUser: boolean) {
    const message: ChatMessage = {
      text: text,
      isUser: isUser,
      timestamp: new Date()
    };
    
    
    if (!isUser) {
      message.formattedText = this.sanitizer.bypassSecurityTrustHtml(this.formatMarkdown(text));
    }
    
    this.messages.push(message);
  }

  formatMarkdown(text: string): string {
    if (!text) return text;

    text = text.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold">$1</strong>');
    
    
    text = text.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');
    
    
    text = text.replace(/^### (.*?)$/gm, '<h3 class="text-sm font-bold mt-2 mb-1 text-blue-700">$1</h3>');
    text = text.replace(/^## (.*?)$/gm, '<h2 class="text-base font-bold mt-2 mb-1 text-blue-800">$1</h2>');
    text = text.replace(/^# (.*?)$/gm, '<h1 class="text-lg font-bold mt-2 mb-1 text-blue-900">$1</h1>');
    
  
    text = this.formatTables(text);
    
  
    text = this.formatLists(text);
    
    
    if (!text.includes('<table')) {
      text = text.replace(/\n/g, '<br>');
    } else {
      
      const parts = text.split(/(<table[\s\S]*?<\/table>)/g);
      text = parts.map((part: string) => {
        if (part.startsWith('<table')) {
          return part;
        }
        return part.replace(/\n/g, '<br>');
      }).join('');
    }
    
    
    text = text.replace(/---/g, '<hr class="my-2 border-gray-300">');
    
    return text;
  }

  formatTables(text: string): string {
    
    const tableRegex = /\|(.+)\|\n\|[-:\s|]+\|\n((?:\|.+\|\n?)+)/g;
    
    return text.replace(tableRegex, (match: string, headerRow: string, dataRows: string) => {
      
      const headers: string[] = headerRow.split('|')
        .map((h: string) => h.trim())
        .filter((h: string) => h && h !== '---');
      
     
      const rows: string[][] = dataRows.trim().split('\n').map((row: string) => 
        row.split('|')
          .map((cell: string) => cell.trim())
          .filter((cell: string) => cell && cell !== '---')
      );
      
     
      let tableHtml = '<div class="overflow-x-auto my-2"><table class="min-w-full border-collapse border border-gray-300 text-xs">';
      
     
      if (headers.length > 0) {
        tableHtml += '<thead class="bg-gray-100"><tr>';
        headers.forEach((header: string) => {
          tableHtml += `<th class="border border-gray-300 px-2 py-1 text-left font-semibold">${header}</th>`;
        });
        tableHtml += '</tr></thead>';
      }
      
     
      if (rows.length > 0) {
        tableHtml += '<tbody>';
        rows.forEach((row: string[]) => {
          tableHtml += '<tr class="hover:bg-gray-50">';
          row.forEach((cell: string) => {
            
            let formattedCell: string = cell;
            formattedCell = formattedCell.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            formattedCell = formattedCell.replace(/\*(.*?)\*/g, '<em>$1</em>');
            tableHtml += `<td class="border border-gray-300 px-2 py-1">${formattedCell}</td>`;
          });
          tableHtml += '</tr>';
        });
        tableHtml += '</tbody>';
      }
      
      tableHtml += '</table></div>';
      return tableHtml;
    });
  }

  formatLists(text: string): string {
    
    const lines: string[] = text.split('\n');
    const formattedLines: string[] = [];
    let inList: boolean = false;
    let listType: 'ul' | 'ol' | null = null;
    
    for (let i = 0; i < lines.length; i++) {
      const line: string = lines[i];
      const listMatch: RegExpMatchArray | null = line.match(/^[*-]\s+(.*)$/);
      const numberMatch: RegExpMatchArray | null = line.match(/^\d+\.\s+(.*)$/);
      
      if (listMatch) {
        if (!inList || listType !== 'ul') {
          if (inList) {
            formattedLines.push(`</${listType}>`);
          }
          formattedLines.push('<ul class="list-disc ml-4 my-1 space-y-1">');
          inList = true;
          listType = 'ul';
        }
        formattedLines.push(`<li class="text-sm">${listMatch[1]}</li>`);
      } 
      else if (numberMatch) {
        if (!inList || listType !== 'ol') {
          if (inList) {
            formattedLines.push(`</${listType}>`);
          }
          formattedLines.push('<ol class="list-decimal ml-4 my-1 space-y-1">');
          inList = true;
          listType = 'ol';
        }
        formattedLines.push(`<li class="text-sm">${numberMatch[1]}</li>`);
      } 
      else {
        if (inList) {
          formattedLines.push(`</${listType}>`);
          inList = false;
          listType = null;
        }
        formattedLines.push(line);
      }
    }
    
    if (inList) {
      formattedLines.push(`</${listType}>`);
    }
    
    return formattedLines.join('\n');
  }

  toggleChat() {
    this.isChatOpen = !this.isChatOpen;
    if (this.isChatOpen) {
      document.body.style.overflow = 'hidden';
      const mainContent = document.querySelector('.main-content');
      if (mainContent) {
        mainContent.classList.add('blur-background');
      }
    } else {
      document.body.style.overflow = 'auto';
      const mainContent = document.querySelector('.main-content');
      if (mainContent) {
        mainContent.classList.remove('blur-background');
      }
    }
  }

  closeChat() {
    this.isChatOpen = false;
    document.body.style.overflow = 'auto';
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
      mainContent.classList.remove('blur-background');
    }
  }

  sendMessage() {
    if (!this.userMessage.trim() || this.isLoading) return;

    const message: string = this.userMessage.trim();
    
    this.addMessage(message, true);
    
    this.userMessage = '';
    this.isLoading = true;

    const userId: string | undefined = this.authService.getCurrentUserValue()?._id;
    
    this.aiService.chat(message, userId).subscribe({
      next: (response: any) => {
        this.addMessage(response.response, false);
        this.isLoading = false;
      },
      error: (error: any) => {
        console.error('Chat error:', error);
        this.addMessage("Sorry, I'm having trouble connecting. Please try again later.", false);
        this.isLoading = false;
      }
    });
  }

  scrollToBottom() {
    if (this.messagesContainer) {
      setTimeout(() => {
        this.messagesContainer.nativeElement.scrollTop = this.messagesContainer.nativeElement.scrollHeight;
      }, 100);
    }
  }

  formatTime(date: Date): string {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }
}