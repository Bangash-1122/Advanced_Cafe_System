import { create } from 'zustand';

export const useCartStore = create((set, get) => ({
  tableNumber: 'T1',
  items: [],
  notes: '',

  setTableNumber: (tableNumber) => set({ tableNumber: tableNumber.toUpperCase() }),
  setNotes: (notes) => set({ notes }),

  addItem: (menuItem) => {
    const current = get().items;
    const existing = current.find((i) => i.menuItemId === menuItem._id);
    if (existing) {
      set({
        items: current.map((i) =>
          i.menuItemId === menuItem._id ? { ...i, quantity: i.quantity + 1 } : i
        ),
      });
    } else {
      set({
        items: [
          ...current,
          {
            menuItemId: menuItem._id,
            name: menuItem.name,
            price: menuItem.price,
            quantity: 1,
            notes: '',
            imageUrl: menuItem.imageUrl,
          },
        ],
      });
    }
  },

  updateQuantity: (menuItemId, delta) => {
    const updated = get()
      .items.map((i) => {
        if (i.menuItemId === menuItemId) {
          const next = i.quantity + delta;
          return next > 0 ? { ...i, quantity: next } : null;
        }
        return i;
      })
      .filter(Boolean);
    set({ items: updated });
  },

  updateItemNotes: (menuItemId, itemNotes) => {
    set({
      items: get().items.map((i) =>
        i.menuItemId === menuItemId ? { ...i, notes: itemNotes } : i
      ),
    });
  },

  clearCart: () => set({ items: [], notes: '' }),

  getTotalAmount: () => {
    return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  },

  getTotalCount: () => {
    return get().items.reduce((sum, item) => sum + item.quantity, 0);
  },
}));
