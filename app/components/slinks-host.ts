import Component from '@glimmer/component';
import { action } from '@ember/object';

interface Args {
  adapter?: any; // Puede ser SherryAdapter cuando lo tengas configurado
  url?: string;
  enableAnalytics?: boolean;
  player?: boolean;
  className?: string;
  onConnect?: () => void;
  onDisconnect?: () => void;
}

export default class SlinksHostComponent extends Component<Args> {
  @action
  attach(element: HTMLElement) {
    const props = {
      adapter: this.args.adapter,
      url: this.args.url,
      enableAnalytics: this.args.enableAnalytics ?? true,
      player: this.args.player ?? false,
      className: this.args.className,
      onConnect: this.args.onConnect,
      onDisconnect: this.args.onDisconnect
    };
    Object.entries(props).forEach(([key, value]) => {
      if (value !== undefined) {
        (element as any)[key] = value;
      }
    });

    console.log('🔗 Slinks trigger configurado con props:', props);
  }

  @action
  teardown() {
    console.log('🔚 Slinks trigger desmontado');
  }
}