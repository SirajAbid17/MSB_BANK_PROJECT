// src/app/Components/admin/admin.component.ts
import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminServices } from '../../Services/admin-services';
import { AuthService } from '../../Services/auth-service';
import Chart from 'chart.js/auto';

interface User {
  _id: string;
  name: string;
  email: string;
  mobileNumber: string;
  createdAt: string;
  totalBalance: number;
  totalLoans: number;
  accounts: Array<{
    id: string;
    status: string;
    currency: string;
    balance: number;
  }>;
  isSystemUser?: boolean;
}

interface Transaction {
  _id: string;
  amount: number;
  status: string;
  createdAt: string;
  fromUser: string;
  toUser: string;
}

interface Loan {
  _id: string;
  amount: number;
  tenureMonths: number;
  purpose: string;
  appliedAt: string;
  user: string;
  email: string;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './admin.html',
  styleUrls: ['./admin.css']
})
export class AdminComponent implements OnInit, OnDestroy {
  @ViewChild('transactionChart') transactionChartRef!: ElementRef;
  @ViewChild('loanChart') loanChartRef!: ElementRef;
  
  Math = Math;
  
  stats: any = null;
  users: User[] = [];
  transactions: Transaction[] = [];
  loans: Loan[] = [];
  selectedUser: User | null = null;
  selectedTransaction: Transaction | null = null;
  
  activeTab: string = 'dashboard';
  isLoading: boolean = true;
  error: string | null = null;
  searchQuery: string = '';
  filteredUsers: User[] = [];
  
  currentPage: number = 1;
  pageSize: number = 10;
  totalItems: number = 0;
  totalPages: number = 0;
  
  transactionChart: Chart | null = null;
  loanChart: Chart | null = null;
  
  showUserModal: boolean = false;
  showTransactionModal: boolean = false;
  showBlockModal: boolean = false;
  
  processingAction: boolean = false;
  blockReason: string = '';
  selectedUserId: string = '';
  selectedUserName: string = '';
  
  transactionStatusFilter: string = '';

  constructor(
    private adminService: AdminServices,
    public authService: AuthService,
    private router: Router
  ) {}

  
  ngOnInit() {
    console.log('🟢 ========== ADMIN COMPONENT INITIALIZED ==========');
    console.log('🟢 Checking if user is system user...');
    
    const currentUser = this.authService.getCurrentUserValue();
    console.log('🟢 Current User:', currentUser);
    console.log('🟢 User SystemUser property:', currentUser?.SystemUser);
    console.log('🟢 User SystemUser type:', typeof currentUser?.SystemUser);
    
    const isSystemUser = this.authService.isSystemUser();
    console.log('🟢 isSystemUser() returned:', isSystemUser);
    
    // Check if user is system user
    if (!isSystemUser) {
      console.log('🟢 NOT a system user, redirecting to home page');
      this.router.navigate(['/']);
      return;
    }
    
    console.log('🟢 User IS a system user, loading admin dashboard');
    this.loadDashboardData();
    this.loadUsers();
  }

  ngOnDestroy() {
    if (this.transactionChart) this.transactionChart.destroy();
    if (this.loanChart) this.loanChart.destroy();
  }

  loadDashboardData() {
    this.isLoading = true;
    this.adminService.getStats().subscribe({
      next: (data: any) => {
        this.stats = data;
        setTimeout(() => this.initCharts(), 100);
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading stats:', error);
        this.error = 'Failed to load dashboard data';
        this.isLoading = false;
      }
    });
  }

  loadUsers() {
    this.adminService.getUsers(this.currentPage, this.pageSize).subscribe({
      next: (data: any) => {
        this.users = data.users || [];
        this.filteredUsers = [...this.users];
        this.totalItems = data.pagination?.totalUsers || 0;
        this.totalPages = data.pagination?.totalPages || 0;
      },
      error: (error) => {
        console.error('Error loading users:', error);
      }
    });
  }

  loadTransactions() {
    this.adminService.getAllTransactions(this.currentPage, this.pageSize, this.transactionStatusFilter).subscribe({
      next: (data: any) => {
        this.transactions = data.transactions || [];
        this.totalItems = data.pagination?.totalTransactions || 0;
        this.totalPages = data.pagination?.totalPages || 0;
      },
      error: (error) => {
        console.error('Error loading transactions:', error);
      }
    });
  }

  loadLoans() {
    this.adminService.getLoanAnalytics().subscribe({
      next: (data: any) => {
        this.loans = data.pendingApprovals || [];
      },
      error: (error) => {
        console.error('Error loading loans:', error);
      }
    });
  }

  initCharts() {
    if (!this.stats || !this.transactionChartRef) return;
    
    if (this.transactionChartRef) {
      if (this.transactionChart) this.transactionChart.destroy();
      
      this.transactionChart = new Chart(this.transactionChartRef.nativeElement, {
        type: 'bar',
        data: {
          labels: ['Success', 'Failed', 'Pending'],
          datasets: [{
            label: 'Transaction Count',
            data: [
              this.stats.transactionStats?.find((t: any) => t._id === 'SUCCESS')?.count || 0,
              this.stats.transactionStats?.find((t: any) => t._id === 'FAILED')?.count || 0,
              this.stats.transactionStats?.find((t: any) => t._id === 'PENDING')?.count || 0
            ],
            backgroundColor: ['#22c55e', '#ef4444', '#eab308']
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false
        }
      });
    }
    
    if (this.loanChartRef) {
      if (this.loanChart) this.loanChart.destroy();
      
      this.loanChart = new Chart(this.loanChartRef.nativeElement, {
        type: 'pie',
        data: {
          labels: this.stats.loanStats?.map((l: any) => l._id) || [],
          datasets: [{
            data: this.stats.loanStats?.map((l: any) => l.count) || [],
            backgroundColor: ['#3b82f6', '#22c55e', '#ef4444', '#eab308']
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false
        }
      });
    }
  }

  searchUsers() {
    if (this.searchQuery.trim()) {
      this.adminService.searchUsers(this.searchQuery).subscribe({
        next: (data: any) => {
          this.filteredUsers = data.users;
        },
        error: (error) => {
          console.error('Error searching users:', error);
        }
      });
    } else {
      this.filteredUsers = [...this.users];
    }
  }

  viewUserDetails(user: User) {
    this.selectedUser = user;
    this.showUserModal = true;
  }

  closeUserModal() {
    this.showUserModal = false;
    this.selectedUser = null;
  }

  viewTransactionDetails(transaction: Transaction) {
    this.selectedTransaction = transaction;
    this.showTransactionModal = true;
  }

  closeTransactionModal() {
    this.showTransactionModal = false;
    this.selectedTransaction = null;
  }

  openBlockModal(userId: string, userName: string) {
    this.selectedUserId = userId;
    this.selectedUserName = userName;
    this.blockReason = '';
    this.showBlockModal = true;
  }

  closeBlockModal() {
    this.showBlockModal = false;
  }

  blockUser() {
    this.processingAction = true;
    this.adminService.updateUserStatus(this.selectedUserId, 'BLOCK', this.blockReason).subscribe({
      next: () => {
        alert('User blocked successfully');
        this.loadUsers();
        this.closeBlockModal();
        this.processingAction = false;
      },
      error: (error) => {
        console.error('Error blocking user:', error);
        alert('Failed to block user');
        this.processingAction = false;
      }
    });
  }

  unblockUser(userId: string) {
    if (confirm('Are you sure you want to unblock this user?')) {
      this.adminService.updateUserStatus(userId, 'UNBLOCK').subscribe({
        next: () => {
          alert('User unblocked successfully');
          this.loadUsers();
        },
        error: (error) => {
          console.error('Error unblocking user:', error);
          alert('Failed to unblock user');
        }
      });
    }
  }

  makeSystemAdmin(userId: string) {
    if (confirm('Are you sure you want to make this user a system admin?')) {
      this.adminService.makeSystemUser(userId).subscribe({
        next: () => {
          alert('User promoted to system admin');
          this.loadUsers();
        },
        error: (error) => {
          console.error('Error making system user:', error);
          alert('Failed to promote user');
        }
      });
    }
  }

  approveLoan(loan: any) {
    if (confirm(`Approve loan of ${this.formatCurrency(loan.amount)} for ${loan.user}?`)) {
      this.adminService.approveLoan(loan._id, 'APPROVE').subscribe({
        next: () => {
          alert('Loan approved successfully');
          this.loadLoans();
          this.loadDashboardData();
        },
        error: (error) => {
          console.error('Error approving loan:', error);
          alert('Failed to approve loan');
        }
      });
    }
  }

  rejectLoan(loan: any) {
    const reason = prompt('Enter reason for rejection:');
    if (reason !== null) {
      this.adminService.approveLoan(loan._id, 'REJECT', reason).subscribe({
        next: () => {
          alert('Loan rejected successfully');
          this.loadLoans();
          this.loadDashboardData();
        },
        error: (error) => {
          console.error('Error rejecting loan:', error);
          alert('Failed to reject loan');
        }
      });
    }
  }

  changePage(page: number) {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    
    if (this.activeTab === 'users') {
      this.loadUsers();
    } else if (this.activeTab === 'transactions') {
      this.loadTransactions();
    }
  }

  setActiveTab(tab: string) {
    this.activeTab = tab;
    this.currentPage = 1;
    
    if (tab === 'users') {
      this.loadUsers();
    } else if (tab === 'transactions') {
      this.loadTransactions();
    } else if (tab === 'loans') {
      this.loadLoans();
    }
  }

  formatCurrency(amount: number): string {
    if (!amount && amount !== 0) return '₨ 0';
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }

  formatDate(date: string): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      'SUCCESS': 'bg-green-100 text-green-800',
      'FAILED': 'bg-red-100 text-red-800',
      'PENDING': 'bg-yellow-100 text-yellow-800',
      'ACTIVE': 'bg-green-100 text-green-800',
      'FROZEN': 'bg-orange-100 text-orange-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  }

  goBack() {
    this.router.navigate(['/']);
  }

  getFirstLetter(name: string): string {
    if (!name) return 'U';
    return name.charAt(0).toUpperCase();
  }
}