import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { CardServices } from '../../Services/card-services';
import { AccountServices } from '../../Services/account-services';
import { AuthService } from '../../Services/auth-service';

interface User {
  name?: string;
  email?: string;
  id?: string;
  _id?: string;
}

interface Transaction {
  _id: string;
  type: string;
  amount: number;
  date: string;
  status: string;
  description?: string;
  fromaccount?: any;
  toaccount?: any;
}


interface CardData {
  _id: string;
  cardNumber: string;
  cardType: string;
  expiryDate: string;
  cvv?: string;
  status: string;
  dailyLimit: number;
  monthlyLimit: number;
  issuedAt: string;
  blockedReason?: string;
  account?: any;
}

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './card.html',
  styleUrls: ['./card.css']
})

export class Card implements OnInit {
  

  accounts: any[] = [];
  selectedAccountId: string = '';
  
  
  card: CardData | null = null;
  hasCard: boolean = false;
  
  
  newCard = {
    accountId: '',
    cardType: 'DEBIT'
  };

  blockReason: string = '';
  

  currentPin: string = '';
  newPin: string = '';
  confirmPin: string = '';
  

  newDailyLimit: number = 50000;
  newMonthlyLimit: number = 500000;
  

  loading: boolean = false;
  requesting: boolean = false;
  blocking: boolean = false;
  changingPin: boolean = false;
  updatingLimits: boolean = false;
  activating: boolean = false;
  
  
  showRequestModal: boolean = false;
  showDetailsModal: boolean = false;
  showBlockModal: boolean = false;
  showPinModal: boolean = false;
  showLimitsModal: boolean = false;
  showSuccessModal: boolean = false;
  showConfirmModal: boolean = false;
  

  cardView: 'front' | 'back' = 'front';
  confirmAction: string = '';
  confirmMessage: string = '';
  

  showToast: boolean = false;
  toastMessage: string = '';
  toastType: 'success' | 'error' = 'success';
  

  cardTransactions: Transaction[] = [];
  showTransactions: boolean = false;
  loadingTransactions: boolean = false;
  

  userName: string = 'CARD HOLDER';

  constructor(
    private cardService: CardServices,
    private accountService: AccountServices,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadUserData();
  }

  loadUserData() {
    this.loadAccounts();
    this.loadUserCard();
    this.getUserName();
  }

  
  getUserName() {
    this.authService.user$.subscribe({
      next: (user: any) => {
        if (user && user.name) {
          this.userName = user.name.toUpperCase();
        }
      },
      error: (error) => {
        console.error('Error getting user:', error);
       
        const userStr = localStorage.getItem('user');
        if (userStr) {
          try {
            const user = JSON.parse(userStr);
            this.userName = user.name?.toUpperCase() || 'CARD HOLDER';
          } catch (e) {
            console.error('Error parsing user from localStorage:', e);
          }
        }
      }
    });
  }

  
  loadAccounts() {
    this.accountService.getUserAccounts().subscribe({
      next: (response: any) => {
        this.accounts = response.accounts || response.account || [];
        if (this.accounts.length > 0 && !this.newCard.accountId) {
          this.newCard.accountId = this.accounts[0]._id;
        }
      },
      error: (error) => {
        console.error('Error loading accounts:', error);
        this.showToastMessage('Failed to load accounts', 'error');
      }
    });
  }

  
  loadUserCard() {
    this.loading = true;
    this.cardService.getUserCards().subscribe({
      next: (response: any) => {
        console.log('Card response:', response);
        if (response.cards && response.cards.length > 0) {
          this.card = response.cards[0];
          this.hasCard = true;
          this.loadCardTransactions();
        } else if (response.card) {
          this.card = response.card;
          this.hasCard = true;
          this.loadCardTransactions();
        } else {
          this.card = null;
          this.hasCard = false;
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading card:', error);
        this.loading = false;
        this.card = null;
        this.hasCard = false;
        if (error.status === 401) {
          this.showToastMessage('Please login first', 'error');
          this.router.navigate(['/auth']);
        }
      }
    });
  }

  loadCardTransactions() {
    if (!this.card) return;
    
    this.loadingTransactions = true;
    this.cardService.getCardTransactions(this.card._id).subscribe({
      next: (response: any) => {
        this.cardTransactions = response.transactions || [];
        this.loadingTransactions = false;
      },
      error: (error) => {
        console.error('Error loading transactions:', error);
        this.loadingTransactions = false;
        
        this.cardTransactions = [];
        if (error.status !== 404) { 
          this.showToastMessage('Failed to load transactions', 'error');
        }
      }
    });
  }


  openRequestModal() {
    if (this.hasCard) {
      this.showToastMessage('You already have a card. Only one card allowed.', 'error');
      return;
    }
    if (this.accounts.length === 0) {
      this.showToastMessage('You need an account first', 'error');
      return;
    }
    this.showRequestModal = true;
    this.newCard = {
      accountId: this.accounts[0]?._id || '',
      cardType: 'DEBIT'
    };
  }

  
  requestCard() {
    if (!this.newCard.accountId || !this.newCard.cardType) {
      this.showToastMessage('Please select account and card type', 'error');
      return;
    }

    this.requesting = true;
    this.cardService.requestCard({
      accountId: this.newCard.accountId,
      cardType: this.newCard.cardType
    }).subscribe({
      next: (response: any) => {
        this.requesting = false;
        this.showRequestModal = false;
        this.showToastMessage('Card requested successfully!', 'success');
        this.loadUserCard();
        
     
        this.showSuccessModal = true;
        setTimeout(() => {
          this.showSuccessModal = false;
        }, 3000);
      },
      error: (error) => {
        this.requesting = false;
        console.error('Error requesting card:', error);
        this.showToastMessage(error.error?.message || 'Failed to request card', 'error');
      }
    });
  }

  viewCardDetails() {
    if (!this.card) return;
    this.showDetailsModal = true;
  }

 
  flipCard() {
    this.cardView = this.cardView === 'front' ? 'back' : 'front';
  }

  toggleTransactions() {
    this.showTransactions = !this.showTransactions;
    if (this.showTransactions && this.cardTransactions.length === 0) {
      this.loadCardTransactions();
    }
  }


  openBlockModal() {
    if (!this.card) return;
    this.confirmAction = 'block';
    this.confirmMessage = 'Are you sure you want to block this card? This action can be reversed later.';
    this.showConfirmModal = true;
  }

  
  confirmBlock() {
    this.showConfirmModal = false;
    this.blockReason = 'User requested';
    this.blocking = true;
    
    this.cardService.blockCard(this.card!._id, this.blockReason).subscribe({
      next: (response: any) => {
        this.blocking = false;
        this.showToastMessage('Card blocked successfully', 'success');
        this.loadUserCard();
      },
      error: (error) => {
        this.blocking = false;
        console.error('Error blocking card:', error);
        this.showToastMessage(error.error?.message || 'Failed to block card', 'error');
      }
    });
  }

  openActivateModal() {
    if (!this.card) return;
    this.confirmAction = 'activate';
    this.confirmMessage = 'Are you sure you want to activate this card?';
    this.showConfirmModal = true;
  }

 
  confirmActivate() {
    this.showConfirmModal = false;
    this.activating = true;
    
    this.cardService.activateCard(this.card!._id).subscribe({
      next: (response: any) => {
        this.activating = false;
        this.showToastMessage('Card activated successfully', 'success');
        this.loadUserCard();
      },
      error: (error) => {
        this.activating = false;
        console.error('Error activating card:', error);
        this.showToastMessage(error.error?.message || 'Failed to activate card', 'error');
      }
    });
  }

 
  openPinModal() {
    if (!this.card) return;
    this.currentPin = '';
    this.newPin = '';
    this.confirmPin = '';
    this.showPinModal = true;
  }


  changePin() {
    if (!this.currentPin || !this.newPin || !this.confirmPin) {
      this.showToastMessage('Please fill all fields', 'error');
      return;
    }
    
    if (this.newPin !== this.confirmPin) {
      this.showToastMessage('New PIN and confirm PIN do not match', 'error');
      return;
    }
    
    if (this.newPin.length !== 4 || !/^\d+$/.test(this.newPin)) {
      this.showToastMessage('PIN must be 4 digits', 'error');
      return;
    }

    this.changingPin = true;
    this.cardService.changePin(this.card!._id, this.currentPin, this.newPin).subscribe({
      next: (response: any) => {
        this.changingPin = false;
        this.showPinModal = false;
        this.showToastMessage('PIN changed successfully', 'success');
        // Clear PIN fields
        this.currentPin = '';
        this.newPin = '';
        this.confirmPin = '';
      },
      error: (error) => {
        this.changingPin = false;
        console.error('Error changing PIN:', error);
        this.showToastMessage(error.error?.message || 'Failed to change PIN', 'error');
      }
    });
  }

 
  openLimitsModal() {
    if (!this.card) return;
    this.newDailyLimit = this.card.dailyLimit || 50000;
    this.newMonthlyLimit = this.card.monthlyLimit || 500000;
    this.showLimitsModal = true;
  }


  updateLimits() {
    if (this.newDailyLimit < 1000) {
      this.showToastMessage('Daily limit must be at least 1,000 PKR', 'error');
      return;
    }
    
    if (this.newMonthlyLimit < 10000) {
      this.showToastMessage('Monthly limit must be at least 10,000 PKR', 'error');
      return;
    }

    this.updatingLimits = true;
    this.cardService.updateLimits(this.card!._id, this.newDailyLimit, this.newMonthlyLimit).subscribe({
      next: (response: any) => {
        this.updatingLimits = false;
        this.showLimitsModal = false;
        this.showToastMessage('Limits updated successfully', 'success');
        this.loadUserCard();
      },
      error: (error) => {
        this.updatingLimits = false;
        console.error('Error updating limits:', error);
        this.showToastMessage(error.error?.message || 'Failed to update limits', 'error');
      }
    });
  }


  getCurrentUserName(): string {
    return this.userName;
  }

  
  formatCardNumber(cardNumber: string): string {
    if (!cardNumber) return '**** **** **** ****';
    const cleaned = cardNumber.replace(/\s/g, '');
    const matches = cleaned.match(/.{1,4}/g);
    return matches ? matches.join(' ') : cleaned;
  }

 
  maskCardNumber(cardNumber: string): string {
    if (!cardNumber) return '**** **** **** ****';
    const cleaned = cardNumber.replace(/\s/g, '');
    const last4 = cleaned.slice(-4);
    const masked = '*'.repeat(cleaned.length - 4);
    const maskedWithSpaces = masked.replace(/.{4}/g, '$& ').trim();
    return `${maskedWithSpaces} ${last4}`;
  }

  
  getCardTypeDisplay(type: string): string {
    switch(type?.toUpperCase()) {
      case 'DEBIT': return 'DEBIT CARD';
      case 'CREDIT': return 'CREDIT CARD';
      case 'PREPAID': return 'PREPAID CARD';
      default: return 'BANK CARD';
    }
  }

 
  getCardTypeIcon(type: string): string {
    switch(type?.toUpperCase()) {
      case 'DEBIT': return '💳';
      case 'CREDIT': return '💰';
      case 'PREPAID': return '🎫';
      default: return '💳';
    }
  }

 
  getStatusColor(status: string): string {
    switch(status?.toUpperCase()) {
      case 'ACTIVE': return 'bg-green-100 text-green-800 border-green-200';
      case 'BLOCKED': return 'bg-red-100 text-red-800 border-red-200';
      case 'EXPIRED': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'CANCELLED': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  }


  getStatusIcon(status: string): string {
    switch(status?.toUpperCase()) {
      case 'ACTIVE': return '✓';
      case 'BLOCKED': return '🔒';
      case 'EXPIRED': return '⚠';
      case 'CANCELLED': return '✗';
      default: return '•';
    }
  }


  formatDate(date: string): string {
    if (!date) return '';
    try {
      const d = new Date(date);
      const month = (d.getMonth() + 1).toString().padStart(2, '0');
      const year = d.getFullYear().toString().slice(-2);
      return `${month}/${year}`;
    } catch (e) {
      return '';
    }
  }

  
  formatFullDate(date: string): string {
    if (!date) return '';
    try {
      return new Date(date).toLocaleDateString('en-PK', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (e) {
      return '';
    }
  }

 
  formatCurrency(amount: number): string {
    if (!amount && amount !== 0) return '0';
    return amount.toLocaleString('en-PK');
  }

  getTransactionType(transaction: any): string {
    if (!transaction) return 'Transaction';
    
    if (transaction.type === 'PURCHASE') return 'Purchase';
    if (transaction.type === 'WITHDRAWAL') return 'ATM Withdrawal';
    if (transaction.type === 'REFUND') return 'Refund';
    if (transaction.type === 'TRANSFER') return 'Transfer';
    if (transaction.type === 'PAYMENT') return 'Payment';
    return transaction.type || 'Transaction';
  }


  getTransactionIcon(type: string): string {
    switch(type?.toUpperCase()) {
      case 'PURCHASE': return '🛒';
      case 'WITHDRAWAL': return '🏧';
      case 'REFUND': return '↩';
      case 'TRANSFER': return '↔';
      case 'PAYMENT': return '💵';
      default: return '💳';
    }
  }

  getTransactionAmount(transaction: any): string {
    if (!transaction) return '0';
    
    
    const isDebit = transaction.type === 'PURCHASE' || 
                    transaction.type === 'WITHDRAWAL' || 
                    transaction.type === 'TRANSFER' ||
                    transaction.type === 'PAYMENT';
    
    const prefix = isDebit ? '-' : '+';
    return `${prefix}${this.formatCurrency(transaction.amount)}`;
  }

  getTransactionAmountColor(transaction: any): string {
    if (!transaction) return '';
    
    const isDebit = transaction.type === 'PURCHASE' || 
                    transaction.type === 'WITHDRAWAL' || 
                    transaction.type === 'TRANSFER' ||
                    transaction.type === 'PAYMENT';
    
    return isDebit ? 'text-red-600' : 'text-green-600';
  }

  
  closeModal(event?: any) {
    if (event && event.target && event.target.classList && event.target.classList.contains('fixed')) {
      this.showRequestModal = false;
      this.showDetailsModal = false;
      this.showBlockModal = false;
      this.showPinModal = false;
      this.showLimitsModal = false;
      this.showConfirmModal = false;
    } else if (!event) {
      this.showRequestModal = false;
      this.showDetailsModal = false;
      this.showBlockModal = false;
      this.showPinModal = false;
      this.showLimitsModal = false;
      this.showConfirmModal = false;
    }
  }


  showToastMessage(message: string, type: 'success' | 'error' = 'success') {
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;
    
    setTimeout(() => {
      this.showToast = false;
    }, 3000);
  }


  goToTransactions() {
    this.router.navigate(['/transaction']);
  }
}