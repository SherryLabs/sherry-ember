import { defineSlinksTriggerElement } from '@sherrylinks/slinks/wc';

export function initialize() {
  if (typeof window === 'undefined') return;
  defineSlinksTriggerElement('slinks-trigger');
}
export default { initialize };


