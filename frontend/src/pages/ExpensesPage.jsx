import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DollarSign, Plus, Filter } from 'lucide-react';
import { financeApi } from '../api/finance.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { DataTable } from '../components/shared/DataTable.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { Badge } from '../components/ui/Badge.jsx';

export function ExpensesPage() {
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('RENT');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ['expenses', selectedCategory],
    queryFn: () => financeApi.getExpenses(selectedCategory),
  });

  const createExpenseMutation = useMutation({
    mutationFn: (payload) => financeApi.createExpense(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      setIsAddOpen(false);
      setTitle('');
      setAmount('');
      toast.success('Expense logged successfully');
    },
  });

  const handleAdd = () => {
    if (!title || !amount) return toast.error('Title and amount are required');
    createExpenseMutation.mutate({
      title,
      category,
      amount: Number(amount),
      paymentMethod,
    });
  };

  const columns = [
    {
      header: 'Title / Purpose',
      accessorKey: 'title',
      render: (row) => <span className="font-bold text-white">{row.title}</span>,
    },
    {
      header: 'Category',
      accessorKey: 'category',
      render: (row) => <Badge variant="amber" size="xs">{row.category}</Badge>,
    },
    {
      header: 'Amount ($)',
      accessorKey: 'amount',
      render: (row) => <span className="font-extrabold text-rose-400">-${row.amount.toFixed(2)}</span>,
    },
    {
      header: 'Payment Method',
      accessorKey: 'paymentMethod',
      render: (row) => <span className="text-slate-400 font-semibold">{row.paymentMethod}</span>,
    },
    {
      header: 'Date',
      accessorKey: 'expenseDate',
      render: (row) => <span>{new Date(row.expenseDate).toLocaleDateString()}</span>,
    },
  ];

  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <DashboardShell>
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <DollarSign className="w-6 h-6 text-amber-400" />
            Categorized Expenses Register
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Track daily operating overheads, utilities, and vendor payouts
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Total Logged</span>
            <div className="text-lg font-black text-rose-400">-${totalExpense.toFixed(2)}</div>
          </div>
          <Button onClick={() => setIsAddOpen(true)} className="font-bold text-xs">
            <Plus className="w-4 h-4 mr-1.5" /> Log Expense
          </Button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-4 mb-2">
        {['ALL', 'RENT', 'UTILITIES', 'VENDOR', 'KITCHEN', 'SALARY'].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              selectedCategory === cat
                ? 'bg-amber-500 text-slate-950 shadow-glow-amber'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="glass-panel rounded-2xl p-5 border border-slate-800">
        <DataTable
          data={expenses}
          columns={columns}
          searchKey="title"
          placeholder="Search expense titles..."
        />
      </div>

      {/* Log Expense Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Log New Operational Expense">
        <div className="space-y-4">
          <Input label="Expense Description" placeholder="e.g. Electricity bill or HVAC repair" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="RENT">Rent Lease</option>
              <option value="UTILITIES">Utilities (Water, Power)</option>
              <option value="VENDOR">Vendor Bills</option>
              <option value="KITCHEN">Kitchen Supplies & Repair</option>
              <option value="SALARY">Staff Salaries</option>
            </Select>
            <Input label="Amount ($)" type="number" step="10" placeholder="150" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <Select label="Payment Mode" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            <option value="CASH">Cash Register</option>
            <option value="BANK_TRANSFER">Bank Wire</option>
            <option value="CARD">Debit/Credit Card</option>
          </Select>
          <Button onClick={handleAdd} loading={createExpenseMutation.isPending} className="w-full font-bold py-3">
            Record Expense
          </Button>
        </div>
      </Modal>
    </DashboardShell>
  );
}
