import { Component } from '@angular/core';
import { TransactionServices } from '../../Services/transaction-services';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-system-user',
  imports:[CommonModule,FormsModule],
  templateUrl: './system-user.html',
  styleUrls: ['./system-user.css'],
})
export class SystemUser {
  toAccount = '';
  amount!: number;
  responseMessage = '';

  constructor(private transactionService: TransactionServices) {}

  systemTransfer() {
    const idempotencyKey = this.transactionService.generateIdempotencyKey();

    const data = {
      toaccount: this.toAccount,
      amount: this.amount,
      idempotencykey: idempotencyKey,
    };

    this.transactionService.systemTransaction(data).subscribe({
      next: (res) => {
        this.responseMessage = 'Transaction successful!';
        console.log(res);
      },
      error: (err) => {
        this.responseMessage = 'Transaction failed!';
        console.error(err);
      },
    });
  }
}