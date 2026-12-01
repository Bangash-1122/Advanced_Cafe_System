import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Boxes, AlertTriangle, ArrowUpRight, Search } from 'lucide-react';
import { inventoryApi } from '../api/inventory.api.js';
import { financeApi } from '../api/finance.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { Badge } from '../components/ui/Badge.jsx';

export function InventoryPage() {
  const queryClient = useQueryClient();
  const [isRestockOpen, setIsRestockOpen] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState(null);
  const [restockQty, setRestockQty] = useState('');
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [stockFilter, setStockFilter] = useState('ALL'); // 'ALL' | 'LOW' | 'OK'
  const [searchQuery, setSearchQuery] = useState('');

  const { data: ingredients = [], isLoading } = useQuery({
    queryKey: ['inventory'],
    queryFn: inventoryApi.getIngredients,
  });

  const { data: vendors = [] } = useQuery({
    queryKey: ['vendors'],
    queryFn: financeApi.getVendors,
  });

  const restockMutation = useMutation({
    mutationFn: ({ id, payload }) => inventoryApi.restock(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      setIsRestockOpen(false);
      setRestockQty('');
      toast.success(`Restocked ${updated.name}`, {
        description: `Current stock: ${updated.currentStock} ${updated.unit}. Vendor ledger updated.`,
      });
    },
  });

  const handleOpenRestock = (ing) => {
    setSelectedIngredient(ing);
    setSelectedVendorId(ing.vendorId?._id || '');
    setIsRestockOpen(true);
  };

  const handleConfirmRestock = () => {
    if (!restockQty || Number(restockQty) <= 0) return toast.error('Enter valid positive quantity');
    restockMutation.mutate({
      id: selectedIngredient._id,
      payload: {
        quantity: Number(restockQty),
        vendorId: selectedVendorId || undefined,
      },
    });
  };

  const lowCount = useMemo(
    () => ingredients.filter((i) => i.currentStock <= i.reorderLevel).length,
    [ingredients]
  );

  const filteredIngredients = useMemo(() => {
    return ingredients.filter((ing) => {
      const isLow = ing.currentStock <= ing.reorderLevel;
      const filterOk =
        stockFilter === 'ALL' || (stockFilter === 'LOW' ? isLow : !isLow);
      const searchOk = ing.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return filterOk && searchOk;
    });
  }, [ingredients, stockFilter, searchQuery]);

  return (
    <DashboardShell>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <Boxes className="w-6 h-6 text-amber-400" />
            Live Inventory & Recipe Stock
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time raw ingredient tracking auto-deducted on order placement
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ingredients..."
              className="bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          {[
            { key: 'ALL', label: `All (${ingredients.length})` },
            { key: 'LOW', label: `Low Stock (${lowCount})` },
            { key: 'OK', label: `Healthy (${ingredients.length - lowCount})` },
          ].map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setStockFilter(pill.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                stockFilter === pill.key
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500">Loading ingredient levels...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredIngredients.map((ing) => {
            const isLow = ing.currentStock <= ing.reorderLevel;
            const maxRef = Math.max(ing.reorderLevel * 3, ing.currentStock);
            const percent = Math.min(100, Math.round((ing.currentStock / maxRef) * 100));

            return (
              <div
                key={ing._id}
                className={`glass-panel rounded-2xl p-5 border flex flex-col justify-between ${
                  isLow ? 'border-rose-500/40 bg-rose-500/5' : 'border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4 className="text-sm font-bold text-white">{ing.name}</h4>
                      <span className="text-[11px] text-slate-400">{ing.category || 'General'}</span>
                    </div>
                    <Badge variant={isLow ? 'rose' : 'emerald'} size="xs">
                      {isLow ? 'Low Stock' : 'Adequate'}
                    </Badge>
                  </div>

                  <div className="flex items-baseline gap-1 my-3">
                    <span className="text-2xl font-extrabold text-white">{ing.currentStock}</span>
                    <span className="text-xs font-semibold text-slate-400">{ing.unit}</span>
                    <span className="text-[10px] text-slate-500 ml-auto">
                      Reorder at: {ing.reorderLevel} {ing.unit}
                    </span>
                  </div>

                  {/* Stock progress bar */}
                  <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden mb-3">
                    <div
                      style={{ width: `${percent}%` }}
                      className={`h-full rounded-full transition-all ${
                        isLow ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                    />
                  </div>

                  {ing.vendorId?.name && (
                    <p className="text-[10px] text-slate-400">
                      Supplier: <span className="text-slate-200 font-semibold">{ing.vendorId.name}</span>
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800/80 mt-3">
                  <Button
                    onClick={() => handleOpenRestock(ing)}
                    size="sm"
                    variant="outline"
                    className="w-full text-xs font-bold"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5 mr-1" />
                    Restock Quantity
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Restock Ingredient Modal */}
      <Modal
        isOpen={isRestockOpen}
        onClose={() => setIsRestockOpen(false)}
        title={`Restock: ${selectedIngredient?.name}`}
      >
        <div className="space-y-4">
          <Input
            label={`Quantity to Add (${selectedIngredient?.unit})`}
            type="number"
            placeholder="e.g., 500"
            value={restockQty}
            onChange={(e) => setRestockQty(e.target.value)}
          />

          <Select
            label="Linked Supplier / Vendor (Adds purchase cost to balance)"
            value={selectedVendorId}
            onChange={(e) => setSelectedVendorId(e.target.value)}
          >
            <option value="">No vendor (Petty cash)</option>
            {vendors.map((v) => (
              <option key={v._id} value={v._id}>
                {v.name} (Current Baaki: ${v.balanceDue?.toFixed(2)})
              </option>
            ))}
          </Select>

          <Button
            onClick={handleConfirmRestock}
            loading={restockMutation.isPending}
            className="w-full font-bold py-3 mt-2"
          >
            Confirm Restock & Update Stock
          </Button>
        </div>
      </Modal>
    </DashboardShell>
  );
}
