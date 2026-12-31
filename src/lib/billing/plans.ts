export type PlanId = 'free' | 'pro_monthly' | 'lifetime';
export type PaidPlanId = 'pro_monthly' | 'lifetime';
export type BillingProvider = 'vietqr_sepay' | 'polar';
export type BillingCurrency = 'VND' | 'USD';

export const STARTER_THEME_SLUGS = [
  'atelier',
  'vellum',
  'cobalt',
  'dusk',
  'kiln',
  'furrow',
  'solstice',
  'editorial',
  'newsprint',
  'terminal',
] as const;

const STARTER_SET = new Set<string>(STARTER_THEME_SLUGS);

export function isStarterTheme(slug: string): boolean {
  return STARTER_SET.has(slug.trim().toLowerCase());
}

export interface PlanDefinition {
  id: PlanId;
  dailyLimit: number;
  maxActiveKeys: number;
  unlockAllThemes: boolean;
  commercialFonts: boolean;
  priceVnd: number;
  priceUsdCents: number;
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    dailyLimit: 30,
    maxActiveKeys: 2,
    unlockAllThemes: false,
    commercialFonts: false,
    priceVnd: 0,
    priceUsdCents: 0,
  },
  pro_monthly: {
    id: 'pro_monthly',
    dailyLimit: 5000,
    maxActiveKeys: 10,
    unlockAllThemes: true,
    commercialFonts: true,
    priceVnd: Number(process.env.BILLING_PRO_MONTHLY_VND || 199000),
    priceUsdCents: Number(process.env.BILLING_PRO_MONTHLY_USD_CENTS || 1200),
  },
  lifetime: {
    id: 'lifetime',
    dailyLimit: 10000,
    maxActiveKeys: 25,
    unlockAllThemes: true,
    commercialFonts: true,
    priceVnd: Number(process.env.BILLING_LIFETIME_VND || 1490000),
    priceUsdCents: Number(process.env.BILLING_LIFETIME_USD_CENTS || 7900),
  },
};

export interface EntitlementRow {
  user_id?: string;
  plan?: string | null;
  status?: string | null;
  current_period_end?: string | null;
}

export interface EffectiveEntitlement {
  plan: PlanId;
  status: string;
  isPro: boolean;
  dailyLimit: number;
  maxActiveKeys: number;
  currentPeriodEnd: string | null;
}

export function resolveEffectiveEntitlement(row?: EntitlementRow | null): EffectiveEntitlement {
  if (!row) {
    return {
      plan: 'free',
      status: 'active',
      isPro: false,
      dailyLimit: PLANS.free.dailyLimit,
      maxActiveKeys: PLANS.free.maxActiveKeys,
      currentPeriodEnd: null,
    };
  }

  const rawPlan = row.plan;
  const status = row.status || 'active';
  const periodEnd = row.current_period_end || null;

  if (rawPlan === 'lifetime' && status === 'active') {
    return {
      plan: 'lifetime',
      status,
      isPro: true,
      dailyLimit: PLANS.lifetime.dailyLimit,
      maxActiveKeys: PLANS.lifetime.maxActiveKeys,
      currentPeriodEnd: null,
    };
  }

  if (rawPlan === 'pro_monthly' && (status === 'active' || status === 'canceled')) {
    const notExpired = !periodEnd || new Date(periodEnd).getTime() > Date.now();
    if (notExpired) {
      return {
        plan: 'pro_monthly',
        status,
        isPro: true,
        dailyLimit: PLANS.pro_monthly.dailyLimit,
        maxActiveKeys: PLANS.pro_monthly.maxActiveKeys,
        currentPeriodEnd: periodEnd,
      };
    }
  }

  return {
    plan: 'free',
    status: 'active',
    isPro: false,
    dailyLimit: PLANS.free.dailyLimit,
    maxActiveKeys: PLANS.free.maxActiveKeys,
    currentPeriodEnd: periodEnd,
  };
}

export const OWNER_PAYMENT = {
  holder: 'Lê Xuân Khánh',
  holderUnaccented: 'LE XUAN KHANH',
  walletPhone: '0907514020',
  bank: {
    code: 'TCB',
    name: 'Techcombank',
    branch: 'Chi nhánh Hồ Chí Minh',
    accountNumber: '9907514020',
  },
} as const;

export type VndChannelId = 'techcombank' | 'momo' | 'zalopay';

export interface VietQrBankConfig {
  configured: boolean;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
  branch: string;
  webhookConfigured: boolean;
}

export interface VndPaymentChannel {
  id: VndChannelId;
  holder: string;
  holderUnaccented: string;
  bankCode?: string;
  bankName?: string;
  branch?: string;
  accountNumber?: string;
  phone?: string;
  autoActivate: boolean;
}

export interface PolarGatewayConfig {
  configured: boolean;
  server: 'production' | 'sandbox';
  hasProMonthlyProduct: boolean;
  hasLifetimeProduct: boolean;
  webhookConfigured: boolean;
}

export function getVietQrConfig(): VietQrBankConfig {
  const bankCode = (process.env.SEPAY_BANK_CODE || '').trim() || OWNER_PAYMENT.bank.code;
  const accountNumber =
    (process.env.SEPAY_ACCOUNT_NUMBER || '').trim() || OWNER_PAYMENT.bank.accountNumber;
  const accountName =
    (process.env.SEPAY_ACCOUNT_NAME || '').trim() || OWNER_PAYMENT.holderUnaccented;
  const webhookSecret = (process.env.SEPAY_WEBHOOK_SECRET || '').trim();

  return {
    configured: Boolean(bankCode && accountNumber),
    bankCode,
    accountNumber,
    accountName,
    bankName: OWNER_PAYMENT.bank.name,
    branch: OWNER_PAYMENT.bank.branch,
    webhookConfigured: Boolean(webhookSecret),
  };
}

export function getVndPaymentChannels(vq: VietQrBankConfig): VndPaymentChannel[] {
  return [
    {
      id: 'techcombank',
      holder: OWNER_PAYMENT.holder,
      holderUnaccented: vq.accountName,
      bankCode: vq.bankCode,
      bankName: vq.bankName,
      branch: vq.branch,
      accountNumber: vq.accountNumber,
      autoActivate: true,
    },
    {
      id: 'momo',
      holder: OWNER_PAYMENT.holder,
      holderUnaccented: OWNER_PAYMENT.holderUnaccented,
      phone: OWNER_PAYMENT.walletPhone,
      autoActivate: false,
    },
    {
      id: 'zalopay',
      holder: OWNER_PAYMENT.holder,
      holderUnaccented: OWNER_PAYMENT.holderUnaccented,
      phone: OWNER_PAYMENT.walletPhone,
      autoActivate: false,
    },
  ];
}

export function getWalletReceiveQrPayload(channel: 'momo' | 'zalopay'): string | null {
  const envKey = channel === 'momo' ? 'MOMO_QR_PAYLOAD' : 'ZALOPAY_QR_PAYLOAD';
  return (process.env[envKey] || '').trim() || null;
}

export function buildWalletPaymentPayload(
  channel: 'momo' | 'zalopay',
  amount: number,
  orderCode: string
): string {
  const wallet = channel === 'momo' ? 'MOMO' : 'ZALOPAY';
  return `${orderCode}|${wallet}|${OWNER_PAYMENT.walletPhone}|${OWNER_PAYMENT.holderUnaccented}|${amount}`;
}

export function buildVietQrImageUrl(params: {
  bankCode: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  orderCode: string;
}): string {
  const qs = new URLSearchParams({
    amount: String(params.amount),
    addInfo: params.orderCode,
    accountName: params.accountName,
  });
  return `https://img.vietqr.io/image/${encodeURIComponent(params.bankCode)}-${encodeURIComponent(params.accountNumber)}-compact2.png?${qs.toString()}`;
}

export function getPolarConfig(): PolarGatewayConfig {
  const token = (process.env.POLAR_ACCESS_TOKEN || '').trim();
  const proProduct = (process.env.POLAR_PRO_MONTHLY_PRODUCT_ID || '').trim();
  const lifeProduct = (process.env.POLAR_LIFETIME_PRODUCT_ID || '').trim();
  const webhookSecret = (process.env.POLAR_WEBHOOK_SECRET || '').trim();
  const server = process.env.POLAR_SERVER === 'sandbox' ? 'sandbox' : 'production';

  return {
    configured: Boolean(token && (proProduct || lifeProduct)),
    server,
    hasProMonthlyProduct: Boolean(proProduct),
    hasLifetimeProduct: Boolean(lifeProduct),
    webhookConfigured: Boolean(webhookSecret),
  };
}

export function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} VND`;
}

export function formatUsd(cents: number): string {
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}
