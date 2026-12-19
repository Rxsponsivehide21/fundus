import { Check, CreditCard, MessageCircle, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';

export interface ChallengePlan {
  name: string;
  fullName: string;
  price: string;
  balance: string;
  profitSplit: string;
  popular: boolean;
}

interface ChallengeDetailsModalProps {
  isOpen: boolean;
  plan: ChallengePlan | null;
  onClose: () => void;
  onChatWithSales: (paymentMethod: string) => void;
}

const PAYMENT_METHODS = ['Credit or debit card', 'Bank transfer', 'Cryptocurrency', 'PayPal', 'Other'];

export function ChallengeDetailsModal({
  isOpen,
  plan,
  onClose,
  onChatWithSales,
}: ChallengeDetailsModalProps) {
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [customPaymentMethod, setCustomPaymentMethod] = useState('');

  if (!isOpen || !plan) return null;

  const selectedPaymentMethod =
    paymentMethod === 'Other' ? customPaymentMethod.trim() : paymentMethod;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-lg rounded-2xl overflow-hidden relative"
        style={{
          background: 'rgba(10,10,10,.97)',
          border: '1px solid rgba(255,255,255,.1)',
          boxShadow: '0 24px 72px rgba(0,0,0,.65)',
        }}
      >
        <div className="h-1" style={{ background: 'linear-gradient(90deg,#dc2626,#ef4444)' }} />
        <div className="p-6 sm:p-8">
          <button
            onClick={onClose}
            aria-label="Close challenge details"
            className="absolute top-5 right-5 text-gray-500 hover:text-white transition"
          >
            <X size={20} />
          </button>

          <div className="mb-6">
            <div className="text-red-400 text-xs font-semibold uppercase tracking-[.18em] mb-2">
              Challenge details
            </div>
            <h2 className="text-2xl font-bold text-white">{plan.fullName}</h2>
            <p className="text-gray-500 text-sm mt-1">One-time fee: ${plan.price}</p>
          </div>

          <div
            className="rounded-xl p-4 mb-5"
            style={{ background: 'rgba(255,255,255,.035)', border: '1px solid rgba(255,255,255,.08)' }}
          >
            <div className="text-white text-sm font-semibold mb-2">How this challenge works</div>
            <p className="text-gray-400 text-sm leading-relaxed">
              Complete the two evaluation phases, reach the profit targets, and trade your
              {` ${plan.balance} `}funded account while keeping {plan.profitSplit} of your profits.
              There are no time limits and weekend holding is allowed.
            </p>
            <div className="grid grid-cols-2 gap-2 mt-4 text-xs text-gray-300">
              {['Phase 1: 10% target', 'Phase 2: 5% target', 'No time limits', 'Weekend holding'].map((item) => (
                <div key={item} className="flex items-center gap-2">
                  <Check size={14} className="text-red-400 shrink-0" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label htmlFor="payment-method" className="block text-white text-sm font-medium mb-2">
              Preferred payment method
            </label>
            <div className="relative">
              <CreditCard
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <select
                id="payment-method"
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value)}
                className="w-full appearance-none pl-10 pr-4 py-3 rounded-xl text-white text-sm outline-none"
                style={{ background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.08)' }}
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method} className="bg-zinc-950">
                    {method}
                  </option>
                ))}
              </select>
            </div>
            {paymentMethod === 'Other' && (
              <input
                value={customPaymentMethod}
                onChange={(event) => setCustomPaymentMethod(event.target.value)}
                placeholder="Enter your preferred payment method"
                className="w-full mt-3 px-4 py-3 rounded-xl text-white text-sm placeholder-gray-600 outline-none"
                style={{ background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.08)' }}
              />
            )}
          </div>

          <button
            onClick={() => selectedPaymentMethod && onChatWithSales(selectedPaymentMethod)}
            disabled={!selectedPaymentMethod}
            className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl text-white font-semibold transition-all disabled:opacity-40"
            style={{
              background: 'linear-gradient(135deg,#dc2626,#ef4444)',
              boxShadow: '0 6px 24px rgba(220,38,38,.35)',
            }}
          >
            <MessageCircle size={18} />
            Chat with Sales
          </button>
          <p className="text-center text-gray-600 text-xs mt-3">
            A FundusEC sales administrator will receive your challenge and payment preference.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
