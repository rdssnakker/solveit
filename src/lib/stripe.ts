import Stripe from 'stripe';

// Lazy initialization to avoid build-time errors
let stripeClient: Stripe | null = null;

function getStripe(): Stripe {
  if (!stripeClient) {
    stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: '2025-11-17.clover',
      typescript: true,
    });
  }
  return stripeClient;
}

const PLATFORM_FEE_PERCENT = 10; // 10% platform fee

export async function createConnectAccount(
  email: string,
  userId: string
): Promise<string> {
  const stripe = getStripe();
  const account = await stripe.accounts.create({
    type: 'express',
    email,
    metadata: {
      userId,
    },
    capabilities: {
      transfers: { requested: true },
    },
  });

  return account.id;
}

export async function createConnectOnboardingLink(
  accountId: string,
  returnUrl: string,
  refreshUrl: string
): Promise<string> {
  const stripe = getStripe();
  const accountLink = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: refreshUrl,
    return_url: returnUrl,
    type: 'account_onboarding',
  });

  return accountLink.url;
}

export async function createPaymentIntent(
  amount: number, // in cents
  customerId: string | undefined,
  builderConnectId: string,
  metadata: Record<string, string>
): Promise<Stripe.PaymentIntent> {
  const stripe = getStripe();
  const platformFee = Math.round(amount * (PLATFORM_FEE_PERCENT / 100));

  const paymentIntent = await stripe.paymentIntents.create({
    amount,
    currency: 'usd',
    customer: customerId,
    application_fee_amount: platformFee,
    transfer_data: {
      destination: builderConnectId,
    },
    metadata,
    // Hold funds until we capture (for escrow)
    capture_method: 'manual',
  });

  return paymentIntent;
}

export async function capturePayment(
  paymentIntentId: string
): Promise<Stripe.PaymentIntent> {
  const stripe = getStripe();
  const paymentIntent = await stripe.paymentIntents.capture(paymentIntentId);
  return paymentIntent;
}

export async function refundPayment(
  paymentIntentId: string,
  amount?: number // Optional partial refund
): Promise<Stripe.Refund> {
  const stripe = getStripe();
  const refund = await stripe.refunds.create({
    payment_intent: paymentIntentId,
    amount, // If undefined, refunds the full amount
  });

  return refund;
}

export async function createCustomer(
  email: string,
  name: string,
  userId: string
): Promise<string> {
  const stripe = getStripe();
  const customer = await stripe.customers.create({
    email,
    name,
    metadata: {
      userId,
    },
  });

  return customer.id;
}

export async function getAccountStatus(
  accountId: string
): Promise<{
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
}> {
  const stripe = getStripe();
  const account = await stripe.accounts.retrieve(accountId);

  return {
    chargesEnabled: account.charges_enabled || false,
    payoutsEnabled: account.payouts_enabled || false,
    detailsSubmitted: account.details_submitted || false,
  };
}
