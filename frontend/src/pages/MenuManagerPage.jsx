import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BookOpen, Plus, ToggleLeft, ToggleRight, Search } from 'lucide-react';
import { menuApi } from '../api/menu.api.js';
import { inventoryApi } from '../api/inventory.api.js';
import { DashboardShell } from '../components/layout/DashboardShell.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';

export function MenuManagerPage() {
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Coffee');
  const [price, setPrice] = useState('');
  const [prepTime, setPrepTime] = useState('5');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [recipeIngredient, setRecipeIngredient] = useState('');
  const [recipeQty, setRecipeQty] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: menuItems = [], isLoading } = useQuery({
    queryKey: ['adminMenu'],
    queryFn: () => menuApi.getMenu(false),
  });

  const { data: ingredients = [] } = useQuery({
    queryKey: ['inventory'],
    queryFn: inventoryApi.getIngredients,
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: ({ id, isAvailable }) => menuApi.updateMenuItem(id, { isAvailable }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['adminMenu'] });
      toast.success(`${updated.name} availability updated`);
    },
  });

  const createItemMutation = useMutation({
    mutationFn: (payload) => menuApi.createMenuItem(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminMenu'] });
      setIsAddOpen(false);
      setName('');
      setPrice('');
      setDescription('');
      toast.success('New menu item published!');
    },
  });

  const handleCreate = () => {
    if (!name || !price) return toast.error('Name and price are required');
    const recipe = [];
    if (recipeIngredient && recipeQty) {
      recipe.push({ ingredientId: recipeIngredient, quantity: Number(recipeQty) });
    }
    createItemMutation.mutate({
      name,
      category,
      price: Number(price),
      prepTimeMinutes: Number(prepTime) || 5,
      description,
      imageUrl: imageUrl || undefined,
      recipe,
    });
  };

  const menuCategories = useMemo(() => {
    const cats = new Set(menuItems.map((m) => m.category));
    return ['ALL', ...Array.from(cats)];
  }, [menuItems]);

  const visibleItems = useMemo(() => {
    return menuItems.filter((m) => {
      const catOk = categoryFilter === 'ALL' || m.category === categoryFilter;
      const searchOk = m.name.toLowerCase().includes(searchTerm.trim().toLowerCase());
      return catOk && searchOk;
    });
  }, [menuItems, categoryFilter, searchTerm]);

  return (
    <DashboardShell>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-amber-400" />
            Menu Catalog & Recipe Formulator
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Manage live guest offerings and link ingredients for automatic stock deduction
          </p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="font-bold text-xs">
          <Plus className="w-4 h-4 mr-1.5" /> Add New Dish / Drink
        </Button>
      </div>

      {/* Category & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap gap-1.5">
          {menuCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                categoryFilter === cat
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter dishes..."
            className="bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500">Loading menu catalog...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleItems.map((item) => (
            <div key={item._id} className="glass-panel rounded-2xl p-4 border border-slate-800 flex gap-4">
              <img
                src={item.imageUrl || 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=300&q=80'}
                alt={item.name}
                className="w-20 h-20 rounded-xl object-cover bg-slate-900 flex-shrink-0"
              />
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <h4 className="text-sm font-bold text-white truncate">{item.name}</h4>
                    <span className="text-xs font-extrabold text-amber-400">${item.price.toFixed(2)}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">{item.category}</span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 mt-2">
                  <span className="text-[10px] text-slate-400">
                    {item.recipe?.length || 0} recipe link(s)
                  </span>
                  <button
                    onClick={() =>
                      toggleAvailabilityMutation.mutate({
                        id: item._id,
                        isAvailable: !item.isAvailable,
                      })
                    }
                    className="flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-white"
                  >
                    {item.isAvailable ? (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <ToggleRight className="w-5 h-5" /> Available
                      </span>
                    ) : (
                      <span className="text-rose-400 flex items-center gap-1">
                        <ToggleLeft className="w-5 h-5" /> 86'd (Sold Out)
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Menu Item Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Create New Café Menu Item">
        <div className="space-y-3.5">
          <Input label="Item Name" placeholder="e.g., Spanish Caramel Latte" value={name} onChange={(e) => setName(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="Coffee">Coffee</option>
              <option value="Tea">Tea</option>
              <option value="Artisan Bakery">Artisan Bakery</option>
              <option value="Desserts">Desserts</option>
              <option value="Breakfast">Breakfast</option>
            </Select>
            <Input label="Price ($)" type="number" step="0.25" placeholder="5.50" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <Input label="Description" placeholder="Notes & ingredients..." value={description} onChange={(e) => setDescription(e.target.value)} />
          <Input label="Image URL (Unsplash or CDN)" placeholder="https://..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />

          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
            <span className="text-xs font-bold text-amber-400">Link Recipe Ingredient:</span>
            <div className="grid grid-cols-2 gap-2">
              <Select value={recipeIngredient} onChange={(e) => setRecipeIngredient(e.target.value)}>
                <option value="">Select ingredient</option>
                {ingredients.map((ing) => (
                  <option key={ing._id} value={ing._id}>
                    {ing.name} ({ing.unit})
                  </option>
                ))}
              </Select>
              <Input placeholder="Deduction qty (e.g. 18)" type="number" value={recipeQty} onChange={(e) => setRecipeQty(e.target.value)} />
            </div>
          </div>

          <Button onClick={handleCreate} loading={createItemMutation.isPending} className="w-full font-bold py-3">
            Publish Menu Item
          </Button>
        </div>
      </Modal>
    </DashboardShell>
  );
}
