import * as inventoryService from './inventory.service.js';

export async function getIngredients(req, res, next) {
  try {
    const items = await inventoryService.fetchIngredients();
    res.json({
      success: true,
      data: items,
    });
  } catch (err) {
    next(err);
  }
}

export async function createIngredient(req, res, next) {
  try {
    const created = await inventoryService.createIngredientItem(req.body);
    res.status(201).json({
      success: true,
      message: 'Ingredient created successfully',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

export async function restockIngredient(req, res, next) {
  try {
    const updated = await inventoryService.restockIngredientItem(req.params.id, req.body);
    res.json({
      success: true,
      message: 'Ingredient restocked and vendor ledger updated',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function getLowStockAlerts(req, res, next) {
  try {
    const alerts = await inventoryService.getLowStockAlerts();
    res.json({
      success: true,
      data: alerts,
    });
  } catch (err) {
    next(err);
  }
}
