import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Truck, Plus, DollarSign, History } from 'lucide-react';
import { financeApi } from '../api/finance.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { Badge } from '../components/ui/Badge.jsx';

export function VendorsPage() {
  const queryClient = useQueryClient();
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [isPayOpen, setIsPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('BANK_TRANSFER');
  const [payNote, setPayNote] = useState('');

  const { data: vendors = [], isLoading } = useQuery({
    queryKey: ['vendors'],
    queryFn: financeApi.getVendors,
  });

  const payVendorMutation = useMutation({
    mutationFn: ({ id, payload }) => financeApi.payVendor(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      setIsPayOpen(false);
      setPayAmount('');
      toast.success(`Payment recorded for ${updated.name}`, {
        description: `Remaining Baaki balance: $${updated.balanceDue?.toFixed(2)}`,
      });
    },
  });

  const handlePay = () => {
    if (!payAmount || Number(payAmount) <= 0) return toast.error('Enter valid amount');
    payVendorMutation.mutate({
      id: selectedVendor._id,
      payload: {
        amount: Number(payAmount),
        method: payMethod,
        note: payNote,
      },
    });
  };

  const totalDues = vendors.reduce((sum, v) => sum + v.balanceDue, 0);

  return (
    <DashboardShell>
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Truck className="w-6 h-6 text-amber-400" />
            Vendor Dues Ledger (Baaki)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Supplier credit balances, itemized purchases, and settlement history
          </p>
        </div>
        <div className="text-right">
          <span className="text-[10px] text-slate-400 uppercase font-bold">Total Outstanding Baaki</span>
          <div className="text-2xl font-black text-rose-400">${totalDues.toFixed(2)}</div>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500">Loading supplier accounts...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {vendors.map((vendor) => (
            <div key={vendor._id} className="glass-panel rounded-2xl p-5 border border-slate-800 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h4 className="text-base font-extrabold text-white">{vendor.name}</h4>
                  <Badge variant={vendor.balanceDue > 0 ? 'rose' : 'emerald'} size="xs">
                    {vendor.balanceDue > 0 ? 'Dues Pending' : 'Cleared'}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400 mb-4">{vendor.supplyType}</p>

                <div className="space-y-2 text-xs py-3 border-y border-slate-800/80">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Balance Due (Baaki):</span>
                    <span className="font-extrabold text-rose-400">${vendor.balanceDue?.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Settled:</span>
                    <span className="font-bold text-emerald-400">${vendor.totalPaid?.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Phone:</span>
                    <span className="font-semibold text-slate-300">{vendor.phone}</span>
                  </div>
                </div>

                {/* Recent Ledger History */}
                <div className="mt-3">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Recent Ledger:</span>
                  <div className="space-y-1 mt-1 max-h-24 overflow-y-auto">
                    {vendor.ledger?.slice(-3).map((l, idx) => (
                      <div key={idx} className="flex justify-between text-[11px] text-slate-400">
                        <span>{l.type === 'PURCHASE' ? 'Purchase' : 'Paid'}</span>
                        <span className={l.type === 'PURCHASE' ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                          ${l.amount.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800/80 mt-4">
                <Button
                  onClick={() => {
                    setSelectedVendor(vendor);
                    setPayAmount(vendor.balanceDue > 0 ? vendor.balanceDue.toString() : '');
                    setIsPayOpen(true);
                  }}
                  variant="primary"
                  size="sm"
                  className="w-full font-bold"
                >
                  <DollarSign className="w-3.5 h-3.5 mr-1" />
                  Settle / Pay Vendor
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pay Vendor Modal */}
      <Modal
        isOpen={isPayOpen}
        onClose={() => setIsPayOpen(false)}
        title={`Settle Balance for ${selectedVendor?.name}`}
      >
        <div className="space-y-4">
          <Input
            label="Payment Amount ($)"
            type="number"
            value={payAmount}
            onChange={(e) => setPayAmount(e.target.value)}
          />
          <Select label="Payment Method" value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
            <option value="BANK_TRANSFER">Bank Wire</option>
            <option value="CASH">Cash</option>
            <option value="CHEQUE">Corporate Cheque</option>
          </Select>
          <Input label="Reference Note" placeholder="Invoice # or voucher ref" value={payNote} onChange={(e) => setPayNote(e.target.value)} />

          <Button onClick={handlePay} loading={payVendorMutation.isPending} className="w-full font-bold py-3">
            Record Payment & Deduct Baaki
          </Button>
        </div>
      </Modal>
    </DashboardShell>
  );
}
