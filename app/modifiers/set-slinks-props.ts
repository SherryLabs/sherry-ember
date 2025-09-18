// app/modifiers/set-slinks-props.ts
import { modifier } from 'ember-modifier';

type SlinksProps = {
  adapter: any;
  url?: string;
  metadata?: any;
  securityState?: 'unknown' | 'verified' | 'malicious';
  stylePreset?: any;
  enableAnalytics?: boolean;
  player?: boolean;
  className?: string;
};

export default modifier((element: HTMLElement, [props]: [SlinksProps]) => {
  // Asigna **propiedades** al custom element
  Object.assign(element as any, {
    adapter: props.adapter,
    url: props.url,
    metadata: props.metadata,
    securityState: props.securityState,
    stylePreset: props.stylePreset,
    enableAnalytics: !!props.enableAnalytics,
    player: !!props.player,
    className: props.className,
  });
});
