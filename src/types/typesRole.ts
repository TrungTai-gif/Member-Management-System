export type PermissionItem = {
  id: string;
  title: string;
};

export type PermissionGroup = {
  id: number;
  name: string;
  permissions: PermissionItem[];
};

export type Role = {
  id: number;
  code: string;
  name: string;
  permissionIds: string[];
};
