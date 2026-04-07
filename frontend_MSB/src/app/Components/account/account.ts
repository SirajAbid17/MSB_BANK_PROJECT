import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../Services/auth-service';
import { Router } from '@angular/router';
import { AccountServices } from '../../Services/account-services';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './account.html',
  styleUrls: ['./account.css']
})
export class Account implements OnInit {
  
  accounts: any[] = [];
  balances: { [key: string]: number } = {};
  hasAccount: boolean = false;

  hideBalance: { [key: string]: boolean } = {};

  copiedId: string = '';
  showCopyToast: boolean = false;
  copyToastPosition: { x: number, y: number } = { x: 0, y: 0 };
  

  showCreateModal: boolean = false;
  creatingAccount: boolean = false;
  
  
  showToast: boolean = false;
  toastMessage: string = '';

  showAllAccounts: boolean = false;

  constructor(
    private accountService: AccountServices,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadAccounts();
  }

  
  loadAccounts() {
    this.accountService.getUserAccounts().subscribe({
      next: (response: any) => {
        this.accounts = response.account || [];
        this.hasAccount = this.accounts.length > 0;
       
        this.accounts.forEach(account => {
          this.hideBalance[account._id] = false;
        });
        
       
        this.accounts.forEach(account => {
          this.loadBalance(account._id);
        });
      },
      error: (error) => {
        console.error('Error loading accounts:', error);
        
        if (error.status === 401) {
          this.router.navigate(['/auth']);
        }
      }
    });
  }

 
  loadBalance(accountId: string) {
    this.accountService.getBalance(accountId).subscribe({
      next: (response: any) => {
        this.balances[accountId] = response.balance || 0;
      },
      error: (error) => {
        console.error('Error loading balance:', error);
        this.balances[accountId] = 0;
      }
    });
  }

  
  toggleBalance(accountId: string) {
    this.hideBalance[accountId] = !this.hideBalance[accountId];
  }

  
  copyAccountId(accountId: string, event?: MouseEvent) {
    navigator.clipboard.writeText(accountId).then(() => {
      this.copiedId = accountId;
      
      if (event) {
        this.copyToastPosition = {
          x: event.clientX,
          y: event.clientY - 40
        };
      }
      
      this.showCopyToast = true;
      
      setTimeout(() => {
        this.copiedId = '';
        this.showCopyToast = false;
      }, 2000);
    }).catch(err => {
      console.error('Failed to copy:', err);
      this.showToastMessage('Failed to copy Account ID', 'error');
    });
  }


  refreshBalance(accountId: string) {
    this.loadBalance(accountId);
    this.showToastMessage('Balance updated successfully!');
  }


  openCreateAccountModal() {
    this.showCreateModal = true;
  }


  closeModal(event?: any) {
    if (event && event.target.classList.contains('fixed')) {
      this.showCreateModal = false;
    } else if (!event) {
      this.showCreateModal = false;
    }
  }

  
  createAccount() {
    this.creatingAccount = true;
    
    this.accountService.createAccount().subscribe({
      next: (response: any) => {
        this.creatingAccount = false;
        this.showCreateModal = false;
        this.showToastMessage('Account created successfully!');
        this.loadAccounts();
        this.showAllAccounts = false;
      },
      error: (error) => {
        this.creatingAccount = false;
        console.error('Error creating account:', error);
        this.showToastMessage('Failed to create account. Please try again.', 'error');
      }
    });
  }

  
  viewTransactions(accountId: string) {
    this.router.navigate(['/transactions'], { queryParams: { accountId } });
  }


  formatCurrency(amount: number): string {
    if (amount === undefined || amount === null) return '0.00';
    return amount.toLocaleString('en-PK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

 
  showToastMessage(message: string, type: 'success' | 'error' = 'success') {
    this.toastMessage = message;
    this.showToast = true;
    
    setTimeout(() => {
      this.showToast = false;
    }, 3000);
  }

 
  get primaryAccount() {
    return this.accounts.length > 0 ? this.accounts[0] : null;
  }

  
  get hasMultipleAccounts() {
    return this.accounts.length > 1;
  }
}