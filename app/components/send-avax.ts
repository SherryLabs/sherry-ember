import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { inject as service } from '@ember/service';
import type Owner from '@ember/owner';
import TurnkeyAuthService from '../services/turnkey-auth';
import { isAddress } from 'viem';

interface SendAvaxArgs {
  address: `0x${string}` | null;
  balance: string;
}

export default class SendAvaxComponent extends Component<SendAvaxArgs> {
  @service declare turnkeyAuth: TurnkeyAuthService;
  
  // Estados del formulario
  @tracked recipientAddress: string = '';
  @tracked amount: string = '';
  @tracked addressError: string = '';
  @tracked amountError: string = '';
  
  // Transaction states
  @tracked isConfirming: boolean = false;
  @tracked isSending: boolean = false;
  @tracked txHash: string = '';
  @tracked isConfirmed: boolean = false;
  @tracked copied: boolean = false;
  
  constructor(owner: Owner, args: SendAvaxArgs) {
    super(owner, args);
  }

  get showSummary(): boolean {
    return this.isConfirming && !this.addressError && !this.amountError;
  }

  formatAddress(address: string): string {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }

  @action
  validateAndPrepare(event: Event): void {
    event.preventDefault();
    
    // Reset errors
    this.addressError = '';
    this.amountError = '';
    
    // Validate address
    if (!this.recipientAddress) {
      this.addressError = 'Enter an address';
      return;
    }
    
    if (!isAddress(this.recipientAddress)) {
      this.addressError = 'Invalid address';
      return;
    }
    
    // Validar que no se envíe a sí mismo
    if (this.recipientAddress.toLowerCase() === this.args.address?.toLowerCase()) {
      this.addressError = 'You cannot send AVAX to yourself';
      return;
    }
    
    // Validate amount
    const amountNum = parseFloat(this.amount);
    const balanceNum = parseFloat(this.args.balance);
    
    if (!this.amount || amountNum <= 0) {
      this.amountError = 'Enter a valid amount';
      return;
    }
    
    if (amountNum < 0.0001) {
      this.amountError = 'Minimum amount: 0.0001 AVAX';
      return;
    }
    
    if (amountNum > balanceNum) {
      this.amountError = `Insufficient balance (max: ${this.args.balance} AVAX)`;
      return;
    }
    
    // Si todo está bien, mostrar confirmación
    this.isConfirming = true;
  }

  @action
  async handleSend(event: Event): Promise<void> {
    event.preventDefault();
    
    if (!this.isConfirming || this.isSending) return;
    
    this.isSending = true;
    
    try {
      console.log('🔐 Iniciando firma con Turnkey...');
      console.log('Sending:', this.amount, 'AVAX');
      console.log('A:', this.recipientAddress);
      
      // AQUÍ ES DONDE TURNKEY PIDE LA FIRMA CON TU PASSKEY
      // Se abrirá el prompt biométrico/PIN del navegador
      const hash = await this.turnkeyAuth.sendAvax(
        this.recipientAddress,
        this.amount
      );
      
      console.log('✅ Transaction sent:', hash);
      
      this.txHash = hash;
      this.isConfirming = false;
      
      // Esperar confirmación en background
      this.waitForConfirmation(hash);
      
    } catch (error: any) {
      console.error('❌ Error sending:', error);
      
      if (error.message?.includes('User rejected')) {
        alert('Transaction cancelled by user');
      } else if (error.message?.includes('insufficient funds')) {
        this.amountError = 'Insufficient funds for gas + amount';
      } else {
        alert(`Error: ${error.message || 'Unknown error'}`);
      }
      
      this.isConfirming = false;
    } finally {
      this.isSending = false;
    }
  }

  async waitForConfirmation(hash: string): Promise<void> {
    try {
      console.log('⏳ Esperando confirmación...');
      const receipt = await this.turnkeyAuth.waitForReceipt(hash as `0x${string}`, 1);
      
      if (receipt.status === 'success') {
        console.log('✅ Transaction confirmed!');
        this.isConfirmed = true;
        
        // Update balance after 2 seconds
        setTimeout(() => {
          window.location.reload(); // Simple reload to update balances
        }, 2000);
      } else {
        console.error('❌ Transaction failed');
        alert('Transaction failed');
      }
    } catch (error) {
      console.error('Error waiting for confirmation:', error);
    }
  }

  @action
  cancelTransaction(): void {
    this.isConfirming = false;
    this.addressError = '';
    this.amountError = '';
  }

  @action
  resetForm(): void {
    this.recipientAddress = '';
    this.amount = '';
    this.txHash = '';
    this.isConfirming = false;
    this.isConfirmed = false;
    this.addressError = '';
    this.amountError = '';
  }

  @action
  async copyToClipboard(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.copied = true;
      
      setTimeout(() => {
        this.copied = false;
      }, 2000);
    } catch (error) {
      console.error('Error copying:', error);
    }
  }
}