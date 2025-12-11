import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartConfiguration, ChartOptions } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { Asset, MarketService } from './market.service';
import confetti from 'canvas-confetti';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  @ViewChild(BaseChartDirective) chart?: BaseChartDirective;

  selectedAsset: Asset | null = null;
  assets: Asset[] = [];
  
  showWinModal = false;

  isMusicMuted = true;
  private musicPlayer = new Audio();
  private sfxPlayer = new Audio();
  private carPlayer = new Audio(); // NOWOŚĆ: Odtwarzacz dla auta
  
  private playlist = [
    'assets/sounds/sweden.mp3',
    'assets/sounds/moog.mp3',
    'assets/sounds/mice.mp3'
  ];
  private currentSongIndex = 0;

  public lineChartData: ChartConfiguration<'line'>['data'] = {
    labels: Array(50).fill(''),
    datasets: [
      {
        data: [],
        label: 'Cena',
        fill: true,
        tension: 0.4,
        borderColor: '#D4AF37',
        backgroundColor: 'rgba(212, 175, 55, 0.2)',
        pointBackgroundColor: '#fff',
        pointBorderColor: '#D4AF37',
      }
    ]
  };

  public lineChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: { display: false },
      y: {
        grid: { color: 'rgba(255,255,255,0.1)' },
        ticks: { color: '#D4AF37' }
      }
    },
    plugins: {
      legend: { display: false }
    }
  };

  constructor(public marketService: MarketService) {
    this.musicPlayer.volume = 1.0;
    this.musicPlayer.addEventListener('ended', () => this.playNextSong());
    
    this.sfxPlayer.src = 'assets/sounds/cash.mp3';
    this.sfxPlayer.volume = 1.0;

    // NOWOŚĆ: Konfiguracja dźwięku auta
    this.carPlayer.src = 'assets/sounds/santaFE.mp3';
    this.carPlayer.volume = 1.0;
  }

  ngOnInit() {
    this.marketService.assets$.subscribe(assets => {
      this.assets = assets;
      if (!this.selectedAsset && assets.length > 0) {
        this.selectAsset(assets[0]);
      } else if (this.selectedAsset) {
        const updated = assets.find(a => a.id === this.selectedAsset!.id);
        if (updated) {
          this.selectedAsset = updated;
          this.updateChart();
        }
      }
    });

    this.marketService.gameWon$.subscribe(() => {
      this.showWinModal = true;
      this.triggerConfetti();
    });
  }

  triggerConfetti() {
    const duration = 5000;
    const end = Date.now() + duration;

    (function frame() {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#D4AF37', '#ffffff']
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#D4AF37', '#ffffff']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  }

  // NOWOŚĆ: Funkcja do odpalania auta
  driveCar() {
    // Odpalamy dźwięk niezależnie od wyciszenia muzyki (bo to nagroda!)
    this.carPlayer.currentTime = 0;
    this.carPlayer.play().catch(e => console.log(e));
    
    // Zamykamy okienko
    this.closeModal();
  }

  closeModal() {
    this.showWinModal = false;
  }

  toggleMusic() {
    this.isMusicMuted = !this.isMusicMuted;
    if (!this.isMusicMuted) {
      if (!this.musicPlayer.src) this.playSong(0);
      else this.musicPlayer.play();
    } else {
      this.musicPlayer.pause();
    }
  }

  playNextSong() {
    this.currentSongIndex++;
    if (this.currentSongIndex >= this.playlist.length) this.currentSongIndex = 0;
    this.playSong(this.currentSongIndex);
  }

  playSong(index: number) {
    this.musicPlayer.src = this.playlist[index];
    if (!this.isMusicMuted) {
      this.musicPlayer.play().catch(e => console.log("Autoplay blocked:", e));
    }
  }

  playCashSound() {
    if (!this.isMusicMuted) {
      this.sfxPlayer.currentTime = 0; 
      this.sfxPlayer.play().catch(e => {});
    }
  }

  selectAsset(asset: Asset) {
    this.selectedAsset = asset;
    this.updateChart();
  }

  updateChart() {
    if (this.selectedAsset && this.chart) {
      this.lineChartData.datasets[0].data = this.selectedAsset.history;
      this.lineChartData.datasets[0].label = this.selectedAsset.name;
      this.chart.update('none');
    }
  }

  buy() {
    if (this.selectedAsset) {
      this.marketService.buy(this.selectedAsset.id);
      this.playCashSound();
    }
  }

  sell() {
    if (this.selectedAsset) {
      this.marketService.sell(this.selectedAsset.id);
      this.playCashSound();
    }
  }

  buyMiner() {
    this.marketService.buyMiner();
    this.playCashSound();
  }

  takeLoan() {
    this.marketService.takeLoan();
    this.playCashSound();
  }

  payDebt() {
    this.marketService.payDebt();
    this.playCashSound();
  }
}