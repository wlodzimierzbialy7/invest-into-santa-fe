import { Injectable } from '@angular/core';
import { BehaviorSubject, Subject, interval } from 'rxjs';

export interface Asset {
  id: string;
  name: string;
  price: number;
  prevPrice: number;
  owned: number;
  history: number[];
  volatility: number;
  type: 'crypto' | 'stock' | 'special';
}

@Injectable({
  providedIn: 'root'
})
export class MarketService {
  cash = 1000;
  
  // Koparki
  miners = 0;
  minerCost = 5000;
  minerIncome = 50;

  // Bank
  debt = 0;
  maxLoan = 5000;
  hasLoan = false;
  
  private _assets = new BehaviorSubject<Asset[]>([]);
  assets$ = this._assets.asObservable();
  
  // SYGNAŁ WYGRANEJ (Zamiast alertu)
  gameWon$ = new Subject<void>();
  
  dayCounter = 0;
  readonly GOAL = 100000;
  gameWon = false;

  constructor() {
    this.initAssets();
    this.startGameLoop();
  }

  private initAssets() {
    const assets: Asset[] = [
      { id: 'btc', name: 'Bitcoin', price: 1000, prevPrice: 1000, owned: 0, history: [], volatility: 0.05, type: 'crypto' },
      { id: 'doge', name: 'Dogecoin', price: 5, prevPrice: 5, owned: 0, history: [], volatility: 0.15, type: 'crypto' },
      { id: 'nvda', name: 'Nvidia', price: 200, prevPrice: 200, owned: 0, history: [], volatility: 0.03, type: 'stock' },
      { id: 'zabka', name: 'Żabka', price: 50, prevPrice: 50, owned: 0, history: [], volatility: 0.01, type: 'stock' },
      { id: 'gold', name: 'Złoto', price: 500, prevPrice: 500, owned: 0, history: [], volatility: 0.005, type: 'stock' },
      { id: 'ddr5', name: 'Pamięć DDR5', price: 100, prevPrice: 100, owned: 100, history: [], volatility: 0.001, type: 'special' }
    ];
    
    assets.forEach(a => {
      for(let i=0; i<50; i++) a.history.push(a.price);
    });

    this._assets.next(assets);
  }

  private startGameLoop() {
    interval(1000).subscribe(() => {
      this.dayCounter++;
      
      if (this.miners > 0) {
        this.cash += this.miners * this.minerIncome;
      }
      if (this.debt > 0) {
        this.debt += 10; 
      }

      this.updatePrices();
    });
  }

  private updatePrices() {
    const currentAssets = this._assets.value;

    currentAssets.forEach(asset => {
      asset.prevPrice = asset.price;
      let changePercent = 0;

      if (asset.id === 'ddr5') {
        if (this.dayCounter === 20) changePercent = 10.0; 
        else if (this.dayCounter > 20) changePercent = (Math.random() - 0.6) * 0.1; 
        else changePercent = (Math.random() - 0.5) * 0.002;
      } else {
        changePercent = (Math.random() - 0.5) * 2 * asset.volatility;
      }

      asset.price = asset.price * (1 + changePercent);
      if (asset.price < 0.01) asset.price = 0.01;

      asset.history.push(asset.price);
      if (asset.history.length > 50) asset.history.shift();
    });

    this._assets.next(currentAssets);
    this.checkWinCondition();
  }

  buy(assetId: string) {
    const assets = this._assets.value;
    const asset = assets.find(a => a.id === assetId);
    if (asset && this.cash >= asset.price) {
      this.cash -= asset.price;
      asset.owned++;
      this._assets.next(assets);
    }
  }

  sell(assetId: string) {
    const assets = this._assets.value;
    const asset = assets.find(a => a.id === assetId);
    if (asset && asset.owned > 0) {
      this.cash += asset.price;
      asset.owned--;
      this._assets.next(assets);
    }
  }

  buyMiner() {
    if (this.cash >= this.minerCost) {
      this.cash -= this.minerCost;
      this.miners++;
      this.minerCost = Math.floor(this.minerCost * 1.1);
    }
  }

  takeLoan() {
    if (!this.hasLoan) {
      this.cash += this.maxLoan;
      this.debt = this.maxLoan + 500;
      this.hasLoan = true;
    }
  }

  payDebt() {
    if (this.cash >= this.debt) {
      this.cash -= this.debt;
      this.debt = 0;
      this.hasLoan = false;
    }
  }

  getTotalValue(): number {
    const assetsValue = this._assets.value.reduce((acc, curr) => acc + (curr.price * curr.owned), 0);
    return this.cash + assetsValue - this.debt;
  }

  private checkWinCondition() {
    if (!this.gameWon && this.getTotalValue() >= this.GOAL && this.debt === 0) {
      this.gameWon = true;
      // Tu wysyłamy sygnał do komponentu zamiast alertu!
      this.gameWon$.next(); 
    }
  }
}