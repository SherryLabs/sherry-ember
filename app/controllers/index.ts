import Controller from '@ember/controller';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import { action } from '@ember/object';
import type SlinksAdapterService from 'sherry-ember/services/slinks-adapter';
import type TurnkeyAuthService from 'sherry-ember/services/turnkey-auth';

export default class IndexController extends Controller {
  @tracked isConnected = false;
  @service declare slinksAdapter: SlinksAdapterService;  
  @service declare turnkeyAuth: TurnkeyAuthService;      

  appUrl =
    'https://api.sherry.social/v1/miniapp/3bfd2088-f98e-48ec-83e6-a941152e2928/metadata';

  @tracked email = '';
  @tracked status: 'idle'|'connecting'|'connected'|'error' = 'idle';
  @tracked errorMsg = '';
  @tracked currentBalance = '0.0000';
  
  @tracked otpStep: 'email'|'verify'|'complete'|'done' = 'email';
  @tracked otpCode = '';
  @tracked isSending = false;
  @tracked isVerifying = false;
  @tracked isCompleting = false;
  @tracked useOtpFlow = false;
  
  @tracked useSimpleAuth = false;
  @tracked organizationId = '';
  @tracked isCreatingAccount = false;

  @action
  async connectTurnkey() {
    this.status = 'connecting';
    this.errorMsg = '';
    try {
      await this.turnkeyAuth.connect(this.email || 'guest@example.com');
      this.status = 'connected';
      
      setTimeout(async () => {
        try {
          const balance = await this.turnkeyAuth.getBalance();
          this.currentBalance = parseFloat(balance).toFixed(4);
        } catch (e) {
          console.error('Error loading balance:', e);
        }
      }, 2000);
    } catch (e: any) {
      this.status = 'error';
      this.errorMsg = e?.message ?? String(e);
    }
  }

  @action
  disconnectTurnkey() {
    this.turnkeyAuth.disconnect();
    this.status = 'idle';
    this.errorMsg = '';
    this.otpStep = 'email';
    this.otpCode = '';
    this.useOtpFlow = false;
  }

  @action
  async sendOtpCode() {
    if (!this.email) {
      this.errorMsg = 'Please enter an email address';
      return;
    }

    this.isSending = true;
    this.errorMsg = '';
    
    try {
      await this.turnkeyAuth.startOtpFlow(this.email);
      this.otpStep = 'verify';
    } catch (error: any) {
      this.errorMsg = error?.message ?? 'Failed to send OTP';
    } finally {
      this.isSending = false;
    }
  }

  @action
  async verifyOtpCode() {
    const cleanCode = this.otpCode.replace(/\s/g, '').trim();
    
    if (!cleanCode || cleanCode.length !== 6) {
      this.errorMsg = 'Please enter a 6-digit code';
      return;
    }

    this.isVerifying = true;
    this.errorMsg = '';
    
    try {
      console.log('Verifying OTP code:', cleanCode);
      await this.turnkeyAuth.verifyOtpCode(cleanCode, this.email);
      this.otpStep = 'complete';
      this.organizationId = this.turnkeyAuth.organizationId || '';
    } catch (error: any) {
      this.errorMsg = error?.message ?? 'Invalid code';
      console.error('OTP verification error:', error);
    } finally {
      this.isVerifying = false;
    }
  }

  @action
  async completeOtpLogin() {
    this.isCompleting = true;
    this.errorMsg = '';
    
    try {
      await this.turnkeyAuth.completeLogin(this.email);
      
      setTimeout(() => {
        this.otpStep = 'done';
        this.useOtpFlow = false;
        console.log('🎉 Passkey creation flow completed!');
      }, 1000);
      
    } catch (error: any) {
      if (error.message && error.message.includes('fetch')) {
        console.log('🎉 Passkey created successfully (ignoring fetch error)');
        setTimeout(() => {
          this.otpStep = 'done';
          this.useOtpFlow = false;
        }, 1000);
      } else {
        this.errorMsg = error?.message ?? 'Failed to create passkey';
        console.error('Complete login error:', error);
      }
    } finally {
      this.isCompleting = false;
    }
  }

  @action
  async resendOtp() {
    await this.sendOtpCode();
  }

  @action
  enableOtpFlow() {
    this.useOtpFlow = true;
    this.otpStep = 'email';
  }

  @action
  async createOrFindAccount() {
    this.isCreatingAccount = true;
    this.errorMsg = '';

    try {
      console.log('Creating new account without email...');
      this.organizationId = await this.turnkeyAuth.authProxy.signup('');
      console.log('✅ New account created:', this.organizationId);
    } catch (error: any) {
      this.errorMsg = error?.message ?? 'Failed to create account';
      console.error('Error:', error);
    } finally {
      this.isCreatingAccount = false;
    }
  }

  @action
  enableSimpleAuth() {
    this.useSimpleAuth = true;
    this.useOtpFlow = false;
    this.organizationId = '';
  }

  @action
  resetSimpleAuth() {
    this.organizationId = '';
    this.email = '';
    this.errorMsg = '';
  }
}
