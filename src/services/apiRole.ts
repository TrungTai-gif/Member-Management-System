import { toast } from "../utils/toast";
import type { Role } from "../types/typesRole";
import {
  ApiStatusError,
  handleApiError,
  showApiErrorToast,
  withSignal,
} from "./apiHelper";
import { RoleService } from "./generated";

export const getRole = async (signal?: AbortSignal): Promise<Role[]> => {
  // Lấy danh sách tất cả các vai trò từ hệ thống qua RoleService
  try {
    const promise = RoleService.getApiRole();
    const data = await withSignal(promise, signal);
    return Array.isArray(data)
      ? data.map((item: any) => ({
          id: item.id,
          code: item.code,
          name: item.name,
          permissionIds: item.permissionIds ?? item.permisions ?? [],
        }))
      : [];
  } catch (error) {
    return handleApiError(error, "Lấy danh sách vai trò thất bại");
  }
};

export const getRoleById = async (
  id: number | string,
  signal?: AbortSignal,
): Promise<Role> => {
  // Lấy thông tin chi tiết một vai trò theo ID qua RoleService
  try {
    const data = await withSignal(
      RoleService.getApiRoleByid(Number(id)),
      signal,
    );
    if (!data || typeof data !== "object" || data.id == null) {
      throw new Error("Không tìm thấy vai trò");
    }
    return {
      id: data.id,
      code: data.code ?? "",
      name: data.name ?? "",
      permissionIds: data.permissionIds ?? data.permisions ?? [],
    };
  } catch (error) {
    return handleApiError(error, "Lấy thông tin vai trò thất bại");
  }
};

export const postRole = async (
  code: string,
  name: string,
  permisions: string[] | null,
): Promise<Role> => {
  // Tạo mới một vai trò và phân quyền qua RoleService
  try {
    const data = await RoleService.postApiRole({
      code,
      name,
      permisions: permisions as any,
    });
    if (!data?.id) {
      throw new ApiStatusError("Thêm vai trò thất bại", 400);
    }
    toast.success("Thêm vai trò thành công");
    return {
      id: data.id,
      code: data.code ?? code,
      name: data.name ?? name,
      permissionIds: data.permissionIds ?? data.permisions ?? permisions ?? [],
    };
  } catch (error) {
    showApiErrorToast(toast.error, error, "Thêm vai trò thất bại");
    return handleApiError(error, "Thêm vai trò thất bại");
  }
};

export const putRole = async (
  id: number,
  code: string,
  name: string,
  permisions: string[] | null,
): Promise<Role> => {
  // Cập nhật thông tin và phân quyền của vai trò qua RoleService
  try {
    const raw = await RoleService.putApiRole(id, {
      id,
      code,
      name,
      permisions: permisions as any,
    });
    if (raw === false || raw === null) {
      throw new Error("Không thể xác nhận vai trò đã được cập nhật.");
    }
    const data = raw ?? { id, code, name, permisions };
    toast.success("Cập nhật vai trò thành công");
    return {
      id: data.id ?? id,
      code: data.code ?? code,
      name: data.name ?? name,
      permissionIds:
        data.permissionIds ?? data.permisions ?? permisions ?? [],
    };
  } catch (error) {
    showApiErrorToast(toast.error, error, "Cập nhật vai trò thất bại");
    return handleApiError(error, "Cập nhật vai trò thất bại");
  }
};

export const deleteRole = async (roleId: number): Promise<boolean> => {
  // Xóa vai trò theo mã roleId qua RoleService
  try {
    const deleted = await RoleService.deleteApiRole(roleId);
    if (deleted === false) throw new Error("Không thể xóa vai trò.");
    toast.success("Đã xóa vai trò thành công");
    return true;
  } catch (error) {
    showApiErrorToast(toast.error, error, "Xóa vai trò thất bại");
    return handleApiError(error, "Xóa vai trò thất bại");
  }
};
