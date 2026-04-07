import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BankDetail } from '../bank-detail/bank-detail';

@Component({
  selector: 'app-hero-section',
  standalone: true,
  imports: [CommonModule,BankDetail],
  templateUrl: './hero-section.html',
  styleUrls: ['./hero-section.css']
})
export class HeroSection implements OnInit, OnDestroy {
  
  heroImages = [
    {
      url: './1.png',
      
    },
    {
     url: './2.jpg',
    },
    {
      url: './3.jpg',
    },
     {
      url: './4.jpg',
    },
     {
      url: './5.jpg',
    }
  ];

  currentImageIndex = 0;
  private intervalId: any;
  private preloadedImages: HTMLImageElement[] = [];

  ngOnInit() {
    this.preloadImages();
    this.startImageRotation();
  }

  ngOnDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  private preloadImages() {
   
    this.heroImages.forEach(image => {
      const img = new Image();
      img.src = image.url;
      this.preloadedImages.push(img);
    });
  }

  private startImageRotation() {
    this.intervalId = setInterval(() => {
      this.currentImageIndex = (this.currentImageIndex + 1) % this.heroImages.length;
    }, 5000);
  }

  
  nextImage() {
    this.currentImageIndex = (this.currentImageIndex + 1) % this.heroImages.length;
  }

  prevImage() {
    this.currentImageIndex = (this.currentImageIndex - 1 + this.heroImages.length) % this.heroImages.length;
  }

  goToImage(index: number) {
    this.currentImageIndex = index;
  }
}