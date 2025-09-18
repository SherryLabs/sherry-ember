import Controller from '@ember/controller';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import { action } from '@ember/object';
import type SlinksAdapterService from 'sherry-ember/services/slinks-adapter';
import type TurnkeyAuthService from 'sherry-ember/services/turnkey-auth';

export default class IndexController extends Controller {
  @tracked isConnected = false;
  @service declare slinksAdapter: SlinksAdapterService;   // lo que ya tenías
  @service declare turnkeyAuth: TurnkeyAuthService;       // NEW

  appUrl =
    'https://api.sherry.social/v1/miniapp/3bfd2088-f98e-48ec-83e6-a941152e2928/metadata';

  @tracked email = '';
  @tracked status: 'idle'|'connecting'|'connected'|'error' = 'idle';
  @tracked errorMsg = '';
  @tracked currentBalance = '0.0000';

  @action
  async connectTurnkey() {
    this.status = 'connecting';
    this.errorMsg = '';
    try {
      await this.turnkeyAuth.connect(this.email || 'guest@example.com');
      this.status = 'connected';
      
      // Load balance after connecting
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
  }
}
