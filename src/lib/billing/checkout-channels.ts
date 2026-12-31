import {
  buildVietQrImageUrl,
  buildWalletPaymentPayload,
  getVietQrConfig,
  getVndPaymentChannels,
  getWalletReceiveQrPayload,
  OWNER_PAYMENT,
  type VietQrBankConfig,
  type VndChannelId,
} from './plans';
import { buildQrSvgDataUrl } from './qr';

export interface CheckoutChannel {
  id: VndChannelId;
  holder: string;
  holderUnaccented: string;
  bankCode?: string;
  bankName?: string;
  branch?: string;
  accountNumber?: string;
  phone?: string;
  autoActivate: boolean;
  qrUrl: string | null;
  nativeWalletQr: boolean;
}

export async function buildCheckoutChannels(params: {
  amount: number;
  orderCode: string;
  vq?: VietQrBankConfig;
}): Promise<CheckoutChannel[]> {
  const vq = params.vq ?? getVietQrConfig();
  const vietQrUrl = vq.configured
    ? buildVietQrImageUrl({
        bankCode: vq.bankCode,
        accountNumber: vq.accountNumber,
        accountName: vq.accountName,
        amount: params.amount,
        orderCode: params.orderCode,
      })
    : null;

  return Promise.all(
    getVndPaymentChannels(vq).map(async (channel): Promise<CheckoutChannel> => {
      if (channel.id === 'techcombank') {
        return { ...channel, qrUrl: vietQrUrl, nativeWalletQr: false };
      }
      const walletChannel = channel.id as 'momo' | 'zalopay';
      const officialPayload = getWalletReceiveQrPayload(walletChannel);
      return {
        ...channel,
        qrUrl: await buildQrSvgDataUrl(
          officialPayload || buildWalletPaymentPayload(walletChannel, params.amount, params.orderCode)
        ),
        nativeWalletQr: Boolean(officialPayload),
      };
    })
  );
}

export function getOwnerBankDisplay(vq: VietQrBankConfig) {
  return {
    bankCode: vq.bankCode,
    bankName: vq.bankName,
    branch: vq.branch,
    accountNumber: vq.accountNumber,
    accountName: vq.accountName,
    holder: OWNER_PAYMENT.holder,
    momoPhone: OWNER_PAYMENT.walletPhone,
    zalopayPhone: OWNER_PAYMENT.walletPhone,
  };
}
