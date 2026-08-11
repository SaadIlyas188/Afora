declare global {
  interface Window {
    fbq: (...args: unknown[]) => void;
  }
}

function fbq(...args: unknown[]) {
  if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
    window.fbq(...args);
  }
}

export function trackAddToCart(params: {
  content_name: string;
  content_ids: string[];
  content_type: 'product' | 'bundle';
  value: number;
  currency: string;
}) {
  fbq('track', 'AddToCart', params);
}

export function trackInitiateCheckout(params: {
  content_ids: string[];
  content_type: 'product' | 'bundle';
  value: number;
  currency: string;
  num_items: number;
}) {
  fbq('track', 'InitiateCheckout', params);
}

export function trackPurchase(params: {
  content_ids: string[];
  content_type: 'product' | 'bundle';
  value: number;
  currency: string;
  content_name: string;
}) {
  fbq('track', 'Purchase', params);
}
