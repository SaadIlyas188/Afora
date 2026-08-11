declare global {
  interface Window {
    fbq: (...args: unknown[]) => void;
  }
}

const eventQueue: Array<() => void> = [];
let flushed = false;

function flushQueue() {
  if (flushed) return;
  flushed = true;
  eventQueue.forEach((fn) => fn());
  eventQueue.length = 0;
}

if (typeof window !== 'undefined') {
  const check = setInterval(() => {
    if (typeof window.fbq === 'function') {
      clearInterval(check);
      flushQueue();
    }
  }, 50);
  setTimeout(() => clearInterval(check), 5000);
}

function fire(...args: unknown[]) {
  if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
    window.fbq(...args);
  } else {
    eventQueue.push(() => {
      if (typeof window.fbq === 'function') {
        window.fbq(...args);
      }
    });
  }
}

export function trackAddToCart(params: {
  content_name: string;
  content_ids: string[];
  content_type: 'product' | 'bundle';
  value: number;
  currency: string;
}) {
  fire('track', 'AddToCart', params);
}

export function trackInitiateCheckout(params: {
  content_ids: string[];
  content_type: 'product' | 'bundle';
  value: number;
  currency: string;
  num_items: number;
}) {
  fire('track', 'InitiateCheckout', params);
}

export function trackPurchase(params: {
  content_ids: string[];
  content_type: 'product' | 'bundle';
  value: number;
  currency: string;
  content_name: string;
}) {
  fire('track', 'Purchase', params);
}
