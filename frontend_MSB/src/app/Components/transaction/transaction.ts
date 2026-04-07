import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../Services/auth-service';
import { TransactionServices } from '../../Services/transaction-services';
import { AccountServices } from '../../Services/account-services';

@Component({
  selector: 'app-transaction',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './transaction.html',
  styleUrls: ['./transaction.css']
})
export class Transaction implements OnInit {

  accounts: any[] = [];
  balances: { [key: string]: number } = {};
  selectedAccountId: string = '';
  selectedAccountBalance: number = 0;
  selectedFromAccount: any = null;
  
  
  transactions: any[] = [];
  filteredTransactions: any[] = [];
  selectedTransaction: any = null;
  
  transferData = {
    fromaccount: '',
    toaccount: '',
    amount: null as number | null,
    idempotencykey: ''
  };
  
  systemData = {
    toaccount: '',
    amount: null as number | null,
    idempotencykey: ''
  };
  
  
  loading: boolean = false;
  transferring: boolean = false;
  systemTransferring: boolean = false;
  
  
  showTransferModal: boolean = false;
  showSystemTransferModal: boolean = false;
  showDetailsModal: boolean = false;
  
  
  insufficientBalance: boolean = false;
  sameAccount: boolean = false;
  
  
  showToast: boolean = false;
  toastMessage: string = '';
  toastType: 'success' | 'error' = 'success';
  

  totalSent: number = 0;
  totalReceived: number = 0;
  
  
  isSystemUser: boolean = false;

  constructor(
    private transactionService: TransactionServices,
    private accountService: AccountServices,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadAccounts();
    this.checkSystemUser();
  }

 
  checkSystemUser() {
    this.authService.user$.subscribe(user => {
      this.isSystemUser = user?.SystemUser || false;
    });
  }


  loadAccounts() {
    this.loading = true;
    this.accountService.getUserAccounts().subscribe({
      next: (response: any) => {
        this.accounts = response.account || [];
        if (this.accounts.length > 0) {
          this.loadBalances();
          this.loadAllTransactions();
        } else {
          this.loading = false;
          this.showToastMessage('No accounts found. Please create an account first.', 'error');
        }
      },
      error: (error) => {
        console.error('Error loading accounts:', error);
        this.loading = false;
        if (error.status === 401) {
          this.router.navigate(['/auth']);
        } else {
          this.showToastMessage('Failed to load accounts', 'error');
        }
      }
    });
  }

 
  loadBalances() {
    this.accounts.forEach(account => {
      this.accountService.getBalance(account._id).subscribe({
        next: (response: any) => {
          this.balances[account._id] = response.balance || 0;
          if (account._id === this.selectedAccountId) {
            this.selectedAccountBalance = this.balances[account._id];
          }
        },
        error: (error) => {
          console.error('Error loading balance:', error);
          this.balances[account._id] = 0;
        }
      });
    });
  }

  loadAllTransactions() {
    this.loading = true;
    this.transactionService.getUserTransactions().subscribe({
      next: (response: any) => {
        this.transactions = response.transactions || [];
        this.filterTransactions();
        this.calculateStats();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading transactions:', error);
        this.loading = false;
        if (error.status === 404) {
          this.showToastMessage('Transactions API not found. Please check backend.', 'error');
        } else {
          this.showToastMessage('Failed to load transactions', 'error');
        }
      }
    });
  }

 
  filterTransactions() {
    if (this.selectedAccountId) {
      this.filteredTransactions = this.transactions.filter(t => 
        t.fromaccount === this.selectedAccountId || 
        t.toaccount === this.selectedAccountId
      );
    } else {
      this.filteredTransactions = this.transactions;
    }
    this.calculateStats();
  }

  calculateStats() {
    if (!this.selectedAccountId) {
      this.totalSent = 0;
      this.totalReceived = 0;
      return;
    }

    this.totalSent = this.filteredTransactions
      .filter(t => t.fromaccount === this.selectedAccountId && t.status === 'SUCCESS')
      .reduce((sum, t) => sum + t.amount, 0);

    this.totalReceived = this.filteredTransactions
      .filter(t => t.toaccount === this.selectedAccountId && t.status === 'SUCCESS')
      .reduce((sum, t) => sum + t.amount, 0);
  }

 
  onAccountChange(event: any) {
    this.selectedAccountId = event.target.value;
    this.filterTransactions();
    if (this.selectedAccountId) {
      this.selectedAccountBalance = this.balances[this.selectedAccountId] || 0;
    }
  }

  openTransferModal() {
    this.showTransferModal = true;
    this.resetTransferData();
    document.body.style.overflow = 'hidden';
  }

 
  openSystemTransferModal() {
    this.showSystemTransferModal = true;
    this.resetSystemData();
    document.body.style.overflow = 'hidden';
  }

  resetTransferData() {
    this.transferData = {
      fromaccount: '',
      toaccount: '',
      amount: null,
      idempotencykey: ''
    };
    this.selectedFromAccount = null;
    this.insufficientBalance = false;
    this.sameAccount = false;
  }

 
  resetSystemData() {
    this.systemData = {
      toaccount: '',
      amount: null,
      idempotencykey: ''
    };
  }

  
  onFromAccountChange() {
    this.selectedFromAccount = this.accounts.find(
      account => account._id === this.transferData.fromaccount
    ) || null;
    this.validateAmount();
  }

  
  getCurrentBalance(): number {
    if (!this.transferData.fromaccount) return 0;
    return this.balances[this.transferData.fromaccount] || 0;
  }

  validateAmount() {
    if (!this.transferData.fromaccount || !this.transferData.amount) {
      this.insufficientBalance = false;
      return;
    }
    
    const balance = this.getCurrentBalance();
    this.insufficientBalance = this.transferData.amount > balance;
    this.sameAccount = this.transferData.fromaccount === this.transferData.toaccount;
  }

  
  isTransferValid(): boolean {
    return !!(
      this.transferData.fromaccount &&
      this.transferData.toaccount &&
      this.transferData.amount &&
      this.transferData.amount > 0 &&
      !this.insufficientBalance &&
      !this.sameAccount
    );
  }

  
  isSystemTransferValid(): boolean {
    return !!(
      this.systemData.toaccount &&
      this.systemData.amount &&
      this.systemData.amount > 0
    );
  }

 
  initiateTransfer() {
    if (!this.isTransferValid()) return;

    this.transferring = true;
    this.transferData.idempotencykey = this.transactionService.generateIdempotencyKey();

    this.transactionService.createTransaction({
      fromaccount: this.transferData.fromaccount,
      toaccount: this.transferData.toaccount,
      amount: this.transferData.amount!,
      idempotencykey: this.transferData.idempotencykey
    }).subscribe({
      next: (response: any) => {
        this.transferring = false;
        this.closeModal();
        this.showToastMessage('Transfer completed successfully!', 'success');
        this.loadAllTransactions();
        this.loadBalances();
      },
      error: (error) => {
        this.transferring = false;
        console.error('Transfer failed:', error);
        this.showToastMessage(error.error?.message || 'Transfer failed. Please try again.', 'error');
      }
    });
  }

 
  initiateSystemTransfer() {
    if (!this.isSystemTransferValid()) return;

    this.systemTransferring = true;
    this.systemData.idempotencykey = this.transactionService.generateIdempotencyKey();

    this.transactionService.systemTransaction({
      toaccount: this.systemData.toaccount,
      amount: this.systemData.amount!,
      idempotencykey: this.systemData.idempotencykey
    }).subscribe({
      next: (response: any) => {
        this.systemTransferring = false;
        this.closeSystemModal();
        this.showToastMessage('Funds added successfully!', 'success');
        this.loadAllTransactions();
        this.loadBalances();
      },
      error: (error) => {
        this.systemTransferring = false;
        console.error('System transfer failed:', error);
        this.showToastMessage(error.error?.message || 'Transfer failed. Please try again.', 'error');
      }
    });
  }

 
  viewTransactionDetails(transaction: any) {
    this.selectedTransaction = transaction;
    this.showDetailsModal = true;
    document.body.style.overflow = 'hidden';
  }

 
  refreshTransactions() {
    this.loadAllTransactions();
    this.loadBalances();
    this.showToastMessage('Transactions refreshed!', 'success');
  }

  getTransactionSign(transaction: any): string {
    if (!this.selectedAccountId) return '';
    if (transaction.toaccount === this.selectedAccountId) return '+';
    if (transaction.fromaccount === this.selectedAccountId) return '-';
    return '';
  }

  
  isSystemAccount(accountId: string): boolean {
    const systemAccountId = 'SYSTEM';
    return accountId === systemAccountId || accountId === 'SYSTEM';
  }

  getTransactionType(transaction: any): string {
    if (!this.selectedAccountId) return 'Transfer';
    
    if (transaction.fromaccount === this.selectedAccountId) {
      return 'Sent';
    } else if (transaction.toaccount === this.selectedAccountId) {
      if (this.isSystemAccount(transaction.fromaccount)) {
        return 'System Funding';
      }
      return 'Received';
    }
    return 'Transfer';
  }

  
  closeModal(event?: any) {
    if (event && event.target.classList.contains('fixed')) {
      this.showTransferModal = false;
      this.resetTransferData();
      document.body.style.overflow = 'auto';
    } else if (!event) {
      this.showTransferModal = false;
      this.resetTransferData();
      document.body.style.overflow = 'auto';
    }
  }

  closeSystemModal(event?: any) {
    if (event && event.target.classList.contains('fixed')) {
      this.showSystemTransferModal = false;
      this.resetSystemData();
      document.body.style.overflow = 'auto';
    } else if (!event) {
      this.showSystemTransferModal = false;
      this.resetSystemData();
      document.body.style.overflow = 'auto';
    }
  }

  closeDetailsModal(event?: any) {
    if (event && event.target.classList.contains('fixed')) {
      this.showDetailsModal = false;
      this.selectedTransaction = null;
      document.body.style.overflow = 'auto';
    } else if (!event) {
      this.showDetailsModal = false;
      this.selectedTransaction = null;
      document.body.style.overflow = 'auto';
    }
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
    this.toastType = type;
    this.showToast = true;
    
    setTimeout(() => {
      this.showToast = false;
    }, 3000);
  }
}