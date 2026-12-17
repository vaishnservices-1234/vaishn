'use client';

import type { PlacedOrder } from './store';

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && (window as unknown as { Razorpay?: unknown }).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function payForPendingOrder(opts: {
  orderNo: string;
  contact?: string;
  onSuccess: (order: PlacedOrder) => void;
  onError: (msg: string) => void;
  onFinally?: () => void;
}): Promise<void> {
  try {
    const res = await fetch('/api/orders/retry-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNo: opts.orderNo, contact: opts.contact }),
    });
    const data = await res.json();
    if (!res.ok) {
      opts.onError(data?.error || 'Could not start payment.');
      opts.onFinally?.();
      return;
    }

    const loaded = await loadRazorpayScript();
    if (!loaded) {
      opts.onError('Unable to load Razorpay Checkout. Please check your internet connection.');
      opts.onFinally?.();
      return;
    }

    const RazorpayCtor = (window as unknown as {
      Razorpay: new (cfg: Record<string, unknown>) => {
        open: () => void;
        on: (ev: string, cb: (resp: { error?: { description?: string } }) => void) => void;
      };
    }).Razorpay;

    const rzp = new RazorpayCtor({
      key: data.keyId,
      amount: data.amount,
      currency: data.currency,
      name: 'VAISHN',
      description: `Order ${data.orderNo}`,
      order_id: data.razorpayOrderId,
      prefill: data.customer,
      theme: { color: '#5A2536' },
      modal: {
        ondismiss: () => {
          opts.onFinally?.();
        },
      },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const verifyRes = await fetch('/api/checkout/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.verified || !verifyData.order) {
            opts.onError(verifyData?.error || 'Payment signature verification failed.');
            opts.onFinally?.();
            return;
          }
          opts.onSuccess(verifyData.order as PlacedOrder);
        } catch {
          opts.onError('Unable to verify payment. Please refresh in a moment.');
        } finally {
          opts.onFinally?.();
        }
      },
    });

    rzp.on('payment.failed', (resp) => {
      opts.onError(resp?.error?.description || 'Payment failed. Please try again.');
      opts.onFinally?.();
    });

    rzp.open();
  } catch {
    opts.onError('Unable to connect to Razorpay. Please try again.');
    opts.onFinally?.();
  }
}
