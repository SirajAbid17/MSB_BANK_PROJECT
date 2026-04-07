import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-bank-detail',
  imports: [RouterLink,RouterOutlet],
  templateUrl: './bank-detail.html',
  styleUrl: './bank-detail.css',
})
export class BankDetail {}
