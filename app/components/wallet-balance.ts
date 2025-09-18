import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { inject as service } from '@ember/service';
import type Owner from '@ember/owner';
import TurnkeyAuthService from '../services/turnkey-auth';

interface WalletBalanceArgs {
  address: `0x${string}` | null;
}

export default class WalletBalanceComponent extends Component<WalletBalanceArgs> {
  @service declare turnkeyAuth: TurnkeyAuthService;
  
  @tracked balance: string = '0.0000';
  @tracked isLoadingBalance: boolean = false;
  @tracked balanceError: boolean = false;
  @tracked copied: boolean = false;
  
  private hasLoadedInitialBalance = false;

  constructor(owner: Owner, args: WalletBalanceArgs) {
    super(owner, args);
  }

  // Este getter se ejecuta cada vez que cambia @address
  get currentAddress() {
    if (this.args.address && !this.hasLoadedInitialBalance) {
      this.hasLoadedInitialBalance = true;
      this.loadBalanceWithDelay();
    }
    return this.args.address;
  }

  loadBalanceWithDelay() {
    // Mostrar loading inmediatamente
    this.isLoadingBalance = true;
    
    // Load balance after 2 seconds to ensure RPC is ready
    setTimeout(() => {
      this.loadBalance();
    }, 2000);
  }

  get showFaucetHint(): boolean {
    // Show hint if balance is less than 0.001 AVAX
    return parseFloat(this.balance) < 0.001;
  }

  formatAddress(address: string): string {
    if (!address) return '';
    // Formato: 0x1234...5678
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }

  @action
  async loadBalance(): Promise<void> {
    if (!this.args.address) return;

    this.balanceError = false;

    try {
      const balanceInAvax = await this.turnkeyAuth.getBalance();
      // Formatear a 4 decimales
      this.balance = parseFloat(balanceInAvax).toFixed(4);
      console.log('Balance loaded:', this.balance, 'AVAX');
    } catch (error) {
      console.error('Error getting balance:', error);
      this.balanceError = true;
      this.balance = '0.0000';
    } finally {
      this.isLoadingBalance = false;
    }
  }

  @action
  async refreshBalance(): Promise<void> {
    await this.loadBalance();
  }

  @action
  async copyToClipboard(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.copied = true;
      
      // Reset después de 2 segundos
      setTimeout(() => {
        this.copied = false;
      }, 2000);
    } catch (error) {
      console.error('Error copying:', error);
    }
  }
}