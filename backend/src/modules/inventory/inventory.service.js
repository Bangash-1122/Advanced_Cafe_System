import { Ingredient } from '../../models/Ingredient.model.js';
import { Vendor } from '../../models/Vendor.model.js';
import { ApiError } from '../../utils/api-error.js';
import { emitStockLow } from '../../sockets/socket.server.js';

export async function fetchIngredients() {
  return Ingredient.find().populate('vendorId', 'name phone balanceDue').sort({ currentStock: 1 });
}

export async function createIngredientItem(data) {
  return Ingredient.create(data);
}

export async function restockIngredientItem(id, { quantity, unitCost, vendorId }) {
  const ingredient = await Ingredient.findById(id);
  if (!ingredient) {
    throw ApiError.notFound('Ingredient not found');
  }

  ingredient.currentStock += quantity;
  if (unitCost !== undefined) {
    ingredient.unitCost = unitCost;
  }
  await ingredient.save();

  // Update linked vendor dues ledger per SRS Page 6 & Page 8
  const targetVendorId = vendorId || ingredient.vendorId;
  if (targetVendorId) {
    const cost = (unitCost !== undefined ? unitCost : ingredient.unitCost) * quantity;
    const vendor = await Vendor.findById(targetVendorId);
    if (vendor) {
      vendor.balanceDue += cost;
      vendor.ledger.push({
        amount: cost,
        type: 'PURCHASE',
        method: 'BANK_TRANSFER',
        note: `Restocked ${quantity} ${ingredient.unit} of ${ingredient.name}`,
        date: new Date(),
      });
      await vendor.save();
    }
  }

  if (ingredient.currentStock <= ingredient.reorderLevel) {
    emitStockLow(ingredient);
  }

  return ingredient;
}

export async function getLowStockAlerts() {
  return Ingredient.find({
    $expr: { $lte: ['$currentStock', '$reorderLevel'] },
  }).populate('vendorId', 'name phone');
}
