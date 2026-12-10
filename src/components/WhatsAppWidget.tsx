import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

export const WHATSAPP_NUMBER_RAW = '+8801782804921';
export const WHATSAPP_NUMBER_DIGITS = '8801782804921';
export const WHATSAPP_DIRECT_LINK = 'https://wa.me/8801782804921';
export const WHATSAPP_DEFAULT_MESSAGE =
  'Hello Mission Language Training Center, I would like to know more about your courses and services.';

export interface WhatsAppPublicConfig {
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  whatsappVisible: boolean;
  whatsappTooltip: string;
  whatsappPosition: 'bottom-right' | 'bottom-left';
}

export function normalizeWhatsAppDigits(rawNumber?: string): string {
  const digits = String(rawNumber || WHATSAPP_NUMBER_RAW).replace(/[^\d]/g, '');
  if (!digits) return WHATSAPP_NUMBER_DIGITS;
  if (digits.startsWith('01') && digits.length === 11) {
    return `88${digits}`;
  }
  return digits;
}

export function isMobileClient(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

export function buildWhatsAppUrl(
  message: string = WHATSAPP_DEFAULT_MESSAGE,
  preferWebOnDesktop = true,
  phoneNumber: string = WHATSAPP_NUMBER_RAW
): string {
  const digits = normalizeWhatsAppDigits(phoneNumber);
  const encodedText = encodeURIComponent(message);
  if (preferWebOnDesktop && typeof window !== 'undefined' && !isMobileClient()) {
    return `https://web.whatsapp.com/send?phone=${digits}&text=${encodedText}`;
  }
  return `https://wa.me/${digits}?text=${encodedText}`;
}

export function useWhatsAppHref(
  message: string = WHATSAPP_DEFAULT_MESSAGE,
  phoneNumber: string = WHATSAPP_NUMBER_RAW
): string {
  const [href, setHref] = useState<string>(
    () => `https://wa.me/${normalizeWhatsAppDigits(phoneNumber)}?text=${encodeURIComponent(message)}`
  );

  useEffect(() => {
    setHref(buildWhatsAppUrl(message, true, phoneNumber));
  }, [message, phoneNumber]);

  return href;
}

export function WhatsAppIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M16.004 3.2C8.943 3.2 3.2 8.94 3.2 15.998c0 2.53.738 4.999 2.133 7.118L3.01 29.06l6.135-2.256A12.74 12.74 0 0 0 16.004 28.8c7.06 0 12.8-5.74 12.8-12.802C28.804 8.94 23.064 3.2 16.004 3.2Zm0 23.224a10.4 10.4 0 0 1-5.588-1.622l-.4-.254-3.64 1.34 1.367-3.53-.265-.416a10.42 10.42 0 0 1-1.894-5.944c0-5.752 4.67-10.422 10.42-10.422 5.752 0 10.423 4.67 10.423 10.422 0 5.751-4.671 10.426-10.423 10.426Zm5.72-7.8c-.313-.157-1.855-.916-2.142-1.021-.287-.104-.496-.157-.705.157-.209.313-.81 1.02-.993 1.229-.182.21-.365.236-.678.079-.313-.157-1.322-.488-2.518-1.554-.931-.83-1.56-1.855-1.743-2.168-.182-.314-.02-.484.137-.64.14-.14.313-.366.47-.549.156-.182.209-.313.313-.522.104-.209.052-.392-.026-.549-.078-.156-.705-1.698-.966-2.325-.254-.611-.513-.528-.705-.538l-.6-.01c-.21 0-.549.078-.836.392-.287.313-1.097 1.072-1.097 2.613 0 1.542 1.123 3.031 1.28 3.24.156.21 2.209 3.373 5.352 4.73.748.323 1.331.515 1.786.66.75.238 1.433.204 1.973.124.602-.09 1.855-.759 2.116-1.491.261-.732.261-1.36.183-1.491-.079-.13-.287-.209-.6-.366Z"
      />
    </svg>
  );
}

export function WhatsAppActionLink({
  label = 'Chat on WhatsApp',
  message = WHATSAPP_DEFAULT_MESSAGE,
  phoneNumber = WHATSAPP_NUMBER_RAW,
  className = '',
}: {
  label?: string;
  message?: string;
  phoneNumber?: string;
  className?: string;
}) {
  const href = useWhatsAppHref(message, phoneNumber);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={
        className ||
        'inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] text-white font-medium text-sm transition-transform duration-200 hover:-translate-y-0.5 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600'
      }
    >
      <WhatsAppIcon className="w-5 h-5 shrink-0" />
      <span>{label}</span>
    </a>
  );
}

export function FloatingWhatsAppButton({
  message,
}: {
  message?: string;
}) {
  const [config, setConfig] = useState<WhatsAppPublicConfig>({
    whatsappNumber: WHATSAPP_NUMBER_RAW,
    whatsappDefaultMessage: message || WHATSAPP_DEFAULT_MESSAGE,
    whatsappVisible: true,
    whatsappTooltip: 'Chat with us on WhatsApp',
    whatsappPosition: 'bottom-right',
  });

  useEffect(() => {
    let active = true;
    const loadConfig = () => {
      apiRequest<WhatsAppPublicConfig>('/api/public/whatsapp-config')
        .then((res) => {
          if (active && res) {
            setConfig({
              whatsappNumber: res.whatsappNumber || WHATSAPP_NUMBER_RAW,
              whatsappDefaultMessage: message || res.whatsappDefaultMessage || WHATSAPP_DEFAULT_MESSAGE,
              whatsappVisible: res.whatsappVisible ?? true,
              whatsappTooltip: res.whatsappTooltip || 'Chat with us on WhatsApp',
              whatsappPosition: res.whatsappPosition === 'bottom-left' ? 'bottom-left' : 'bottom-right',
            });
          }
        })
        .catch(() => {
          // Keep safe default WhatsApp config on transient network failure
        });
    };

    loadConfig();
    window.addEventListener('mltc:whatsapp-updated', loadConfig);
    return () => {
      active = false;
      window.removeEventListener('mltc:whatsapp-updated', loadConfig);
    };
  }, [message]);

  const href = useWhatsAppHref(config.whatsappDefaultMessage, config.whatsappNumber);
  const directUrl = `https://wa.me/${normalizeWhatsAppDigits(config.whatsappNumber)}`;

  if (!config.whatsappVisible) {
    return null;
  }

  const isLeft = config.whatsappPosition === 'bottom-left';

  return (
    <div
      className={`fixed bottom-4 sm:bottom-6 ${
        isLeft ? 'left-4 sm:left-6 flex-row-reverse' : 'right-4 sm:right-6'
      } z-40 group flex items-center gap-3 print:hidden`}
    >
      <div
        role="tooltip"
        className={`hidden sm:block px-3.5 py-2 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-medium whitespace-nowrap shadow-lg opacity-0 ${
          isLeft ? '-translate-x-2' : 'translate-x-2'
        } pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 transition-all duration-200 border border-slate-800 dark:border-slate-200`}
      >
        {config.whatsappTooltip}
      </div>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={config.whatsappTooltip}
        title={config.whatsappTooltip}
        data-wa-direct={directUrl}
        className="animate-whatsapp-float w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white flex items-center justify-center shadow-lg shadow-emerald-950/25 ring-2 ring-white/90 dark:ring-slate-900 transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
      >
        <WhatsAppIcon className="w-6 h-6 sm:w-7 sm:h-7" />
      </a>
    </div>
  );
}
