import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LoanServices } from '../../Services/loan-services';
import { AccountServices } from '../../Services/account-services';
import { AuthService } from '../../Services/auth-service';


interface LoanData {
  _id: string;
  amount: number;
  interestRate: number;
  tenureMonths: number;
  monthlyPayment: number;
  totalPayable: number;
  paidAmount: number;
  status: string;
  purpose: string;
  appliedAt: string;
  approvedAt?: string;
}

@Component({
  selector: 'app-loan',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './loan.html',
  styleUrls: ['./loan.css']
})

export class Loan implements OnInit {
  
  
  accounts: any[] = [];
  
  loans: LoanData[] = [];
  selectedLoan: LoanData | null = null;

  loanApplication = {
    accountId: '',
    amount: 50000,
    tenureMonths: 12,
    purpose: 'Personal Loan'
  };
  
  
  monthlyPayment: number = 0;
  totalPayable: number = 0;
  interestRate: number = 12; 
  
  
  loading: boolean = false;
  applying: boolean = false;
  
 
  showApplyModal: boolean = false;
  showDetailsModal: boolean = false;
  showSuccessModal: boolean = false;
  
  
  showToast: boolean = false;
  toastMessage: string = '';
  toastType: 'success' | 'error' = 'success';
  

  activeTab: 'available' | 'applications' = 'available';

  constructor(
    private loanService: LoanServices,
    private accountService: AccountServices,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadAccounts();
    this.loadLoans();
  }

  loadAccounts() {
    this.accountService.getUserAccounts().subscribe({
      next: (response: any) => {
        this.accounts = response.accounts || response.account || [];
        if (this.accounts.length > 0 && !this.loanApplication.accountId) {
          this.loanApplication.accountId = this.accounts[0]._id;
        }
      },
      error: (error) => {
        console.error('Error loading accounts:', error);
        this.showToastMessage('Failed to load accounts', 'error');
      }
    });
  }

  loadLoans() {
    this.loading = true;
    this.loanService.getUserLoans().subscribe({
      next: (response: any) => {
        this.loans = response.loans || [];
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading loans:', error);
        this.loading = false;
        this.showToastMessage('Failed to load loans', 'error');
      }
    });
  }

  
  calculateLoan() {
    const amount = this.loanApplication.amount;
    const months = this.loanApplication.tenureMonths;
    const monthlyRate = this.interestRate / 100 / 12;
    
 
    if (amount > 0 && months > 0) {
      const emi = amount * monthlyRate * Math.pow(1 + monthlyRate, months) / 
                  (Math.pow(1 + monthlyRate, months) - 1);
      
      this.monthlyPayment = Math.round(emi);
      this.totalPayable = Math.round(emi * months);
    } else {
      this.monthlyPayment = 0;
      this.totalPayable = 0;
    }
  }

  
  onLoanInputChange() {
    this.calculateLoan();
  }

 
  openApplyModal() {
    if (this.accounts.length === 0) {
      this.showToastMessage('You need an account first', 'error');
      return;
    }
    
    this.showApplyModal = true;
    this.loanApplication = {
      accountId: this.accounts[0]?._id || '',
      amount: 50000,
      tenureMonths: 12,
      purpose: 'Personal Loan'
    };
    this.calculateLoan();
  }

  
  applyForLoan() {
    if (!this.loanApplication.accountId) {
      this.showToastMessage('Please select an account', 'error');
      return;
    }
    
    if (this.loanApplication.amount < 1000) {
      this.showToastMessage('Minimum loan amount is 1,000 PKR', 'error');
      return;
    }
    
    if (this.loanApplication.amount > 10000000) {
      this.showToastMessage('Maximum loan amount is 10,000,000 PKR', 'error');
      return;
    }
    
    if (this.loanApplication.tenureMonths < 1 || this.loanApplication.tenureMonths > 60) {
      this.showToastMessage('Tenure must be between 1 and 60 months', 'error');
      return;
    }

    this.applying = true;
    this.loanService.applyForLoan(this.loanApplication).subscribe({
      next: (response: any) => {
        this.applying = false;
        this.showApplyModal = false;
        this.showToastMessage('Loan application submitted successfully!', 'success');
        this.loadLoans();
        
       
        this.showSuccessModal = true;
        setTimeout(() => {
          this.showSuccessModal = false;
        }, 3000);
      },
      error: (error) => {
        this.applying = false;
        console.error('Error applying for loan:', error);
        this.showToastMessage(error.error?.message || 'Failed to apply for loan', 'error');
      }
    });
  }

 
  viewLoanDetails(loan: LoanData) {
    this.selectedLoan = loan;
    this.showDetailsModal = true;
  }

  
  getStatusColor(status: string): string {
    switch(status?.toUpperCase()) {
      case 'APPROVED': return 'bg-green-100 text-green-800 border-green-200';
      case 'PENDING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'ACTIVE': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'REJECTED': return 'bg-red-100 text-red-800 border-red-200';
      case 'CLOSED': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  }


  getStatusIcon(status: string): string {
    switch(status?.toUpperCase()) {
      case 'APPROVED': return '✓';
      case 'PENDING': return '⏳';
      case 'ACTIVE': return '💰';
      case 'REJECTED': return '✗';
      case 'CLOSED': return '✅';
      default: return '•';
    }
  }


  formatCurrency(amount: number): string {
    if (!amount && amount !== 0) return '0';
    return amount.toLocaleString('en-PK');
  }

  
  formatDate(date: string): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

 
  getProgressPercentage(loan: LoanData): number {
    if (!loan.paidAmount || !loan.totalPayable) return 0;
    return (loan.paidAmount / loan.totalPayable) * 100;
  }

  
  closeModal(event?: any) {
    if (event && event.target && event.target.classList && event.target.classList.contains('fixed')) {
      this.showApplyModal = false;
      this.showDetailsModal = false;
    } else if (!event) {
      this.showApplyModal = false;
      this.showDetailsModal = false;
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


  setActiveTab(tab: 'available' | 'applications') {
    this.activeTab = tab;
  }
}