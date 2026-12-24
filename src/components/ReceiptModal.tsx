import { Printer } from 'lucide-react';
import type { BusinessSettings, Transaction } from '../types';
import { formatDateTime, formatINR } from '../utils/format';
import { Modal } from './ui/Modal';

interface ReceiptModalProps {
  transaction: Transaction | null;
  settings: BusinessSettings;
  onClose: () => void;
  onToggleStatus?: (id: string) => void;
}

export function ReceiptModal({ transaction, settings, onClose, onToggleStatus }: ReceiptModalProps) {
  if (!transaction) return null;

  return (
    <Modal
      open={Boolean(transaction)}
      onClose={onClose}
      title="Service Receipt"
      subtitle={transaction.id}
      maxWidth="md"
    >
      <div
        id="printable-receipt"
        className="bg-white border border-[#E2E7EE] rounded-lg p-6 text-[#0F172A]"
      >
        <div className="text-center border-b border-dashed border-[#CBD5E1] pb-4">
          <h3 className="text-xl font-bold tracking-tight text-[#0F172A]">
            {settings.businessName}
          </h3>
          <p className="mt-1 text-xs text-[#475569]">{settings.location}</p>
          <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
            Ph: {settings.contact} · {settings.website}
          </p>
        </div>

        <div className="py-4 border-b border-dashed border-[#CBD5E1] space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Transaction ID</span>
            <span className="font-mono font-medium tabular-nums">{transaction.id}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Date & Time</span>
            <span className="font-mono text-xs tabular-nums">{formatDateTime(transaction.dateTime)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Customer</span>
            <span className="font-medium text-right">{transaction.customerName}</span>
          </div>
          {transaction.customerMobile && (
            <div className="flex justify-between gap-4">
              <span className="text-[#64748B]">Mobile</span>
              <span className="font-mono tabular-nums">{transaction.customerMobile}</span>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Operator</span>
            <span>{transaction.operatorName}</span>
          </div>
        </div>

        <div className="py-4 border-b border-dashed border-[#CBD5E1] space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Service</span>
            <span className="font-medium text-right">{transaction.serviceName}</span>
          </div>
          {transaction.serviceCategory && (
            <div className="flex justify-between gap-4">
              <span className="text-[#64748B]">Category</span>
              <span className="text-right text-[#475569]">{transaction.serviceCategory}</span>
            </div>
          )}
          <div className="flex justify-between gap-4 pt-2">
            <span className="text-[#64748B]">Government Fee</span>
            <span className="font-mono tabular-nums">{formatINR(transaction.govtFee)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-[#64748B]">Service Charge</span>
            <span className="font-mono tabular-nums">{formatINR(transaction.customerCharge)}</span>
          </div>
          <div className="flex justify-between gap-4 pt-2 border-t border-[#E2E7EE] text-base font-bold">
            <span>Total Amount</span>
            <span className="font-mono tabular-nums">{formatINR(transaction.totalAmount)}</span>
          </div>
        </div>

        <div className="py-4 flex justify-between gap-4 text-sm">
          <div>
            <span className="text-[#64748B] block text-xs">Payment Mode</span>
            <span className="font-medium">{transaction.paymentMode}</span>
          </div>
          <div className="text-right">
            <span className="text-[#64748B] block text-xs">Payment Status</span>
            <span
              className={`font-semibold ${
                transaction.paymentStatus === 'Paid' ? 'text-[#15803D]' : 'text-[#B45309]'
              }`}
            >
              {transaction.paymentStatus}
            </span>
          </div>
        </div>

        {transaction.notes && (
          <div className="mt-1 pt-3 border-t border-[#E2E7EE] text-xs text-[#475569]">
            <span className="font-medium text-[#0F172A]">Notes: </span>
            {transaction.notes}
          </div>
        )}

        <p className="mt-5 pt-4 border-t border-dashed border-[#CBD5E1] text-center text-xs text-[#64748B]">
          {settings.receiptFooter}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 no-print">
        {onToggleStatus && (
          <button
            type="button"
            onClick={() => onToggleStatus(transaction.id)}
            className="px-4 py-2 text-sm font-medium text-[#0F4C81] bg-[#EFF5FB] border border-[#CBDDF0] rounded-lg hover:bg-[#E1EEF9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Mark as {transaction.paymentStatus === 'Paid' ? 'Pending' : 'Paid'}
          </button>
        )}
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-[#475569] bg-white border border-[#E2E7EE] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
        </div>
      </div>
    </Modal>
  );
}
