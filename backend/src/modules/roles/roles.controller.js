import * as rolesService from './roles.service.js';

export async function getMatrix(req, res, next) {
  try {
    const matrix = await rolesService.getRolePermissionsMatrix();
    res.json({ success: true, data: matrix });
  } catch (err) {
    next(err);
  }
}

export async function updateMatrix(req, res, next) {
  try {
    const { role, permissions } = req.body;
    const updated = await rolesService.updateRolePermissions(role, permissions);
    res.json({
      success: true,
      message: `Permissions updated for role ${role}`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function getStaffList(req, res, next) {
  try {
    const staff = await rolesService.getAllStaffWithRoles();
    res.json({ success: true, data: staff });
  } catch (err) {
    next(err);
  }
}

export async function changeRole(req, res, next) {
  try {
    const { role } = req.body;
    const updated = await rolesService.updateUserRole(req.params.id, role);
    res.json({
      success: true,
      message: `Staff member role updated to ${role}`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function toggleStatus(req, res, next) {
  try {
    const user = await rolesService.toggleUserStatus(req.params.id);
    res.json({
      success: true,
      message: `Account status set to ${user.isActive ? 'Active' : 'Suspended'}`,
      data: user,
    });
  } catch (err) {
    next(err);
  }
}

export async function createStaff(req, res, next) {
  try {
    const user = await rolesService.createStaffMember(req.body);
    res.status(201).json({
      success: true,
      message: 'Staff account created successfully',
      data: user,
    });
  } catch (err) {
    next(err);
  }
}
