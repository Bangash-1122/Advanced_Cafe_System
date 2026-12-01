import * as menuService from './menu.service.js';

export async function getMenu(req, res, next) {
  try {
    const isPublic = req.query.public === 'true';
    const items = isPublic
      ? await menuService.fetchPublicMenu()
      : await menuService.fetchAllMenuItemsAdmin();

    res.json({
      success: true,
      message: 'Menu fetched successfully',
      data: items,
    });
  } catch (err) {
    next(err);
  }
}

export async function createMenuItem(req, res, next) {
  try {
    const created = await menuService.createItem(req.body);
    res.status(201).json({
      success: true,
      message: 'Menu item created successfully',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateMenuItem(req, res, next) {
  try {
    const updated = await menuService.updateItem(req.params.id, req.body);
    res.json({
      success: true,
      message: 'Menu item updated successfully',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}
