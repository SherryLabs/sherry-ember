// app/modifiers/mount-slinks-trigger.ts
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

export default modifier((container: Element, [props]: [SlinksProps]) => {
  let wc = (container as any).__slinksWC as (HTMLElement & any) | undefined;

  if (!wc) {
    wc = document.createElement('slinks-trigger') as any;
    (container as any).__slinksWC = wc;
    container.appendChild(wc);
  }

  wc.adapter = props.adapter;
  wc.url = props.url;
  wc.metadata = props.metadata;
  wc.securityState = props.securityState ?? (props.metadata ? 'unknown' : undefined);
  wc.stylePreset = props.stylePreset;
  wc.enableAnalytics = !!props.enableAnalytics;
  wc.player = !!props.player;

  if (props.className) wc.className = props.className;
});
