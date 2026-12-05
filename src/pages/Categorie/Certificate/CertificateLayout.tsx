
import { useCallback } from "react";
import { Outlet, useOutletContext } from "react-router-dom";
import { usePermission } from "../../../hooks/usePermission";

import type { MainContext } from "../../../layouts/MainScreen/MainScreen";
import type { Category } from "../../../types/typesCategory";
import {
  getCertificates,
  createCertificate,
  updateCertificate,
  deleteCertificate,
} from "../../../services/apiCategory";
import { useCategoryResource } from "../../../hooks/useCategoryResource";

// Du lieu tao moi chung chi
type CreateCertificatePayload = {
  code: string;
  name: string;
  description?: string;
};

// Du lieu cap nhat chung chi
type UpdateCertificatePayload = {
  code: string;
  name: string;
  description?: string;
};

// Context du lieu chung chi cho cac trang con
export type CertificateContextType = {
  certificates: Category[];
  items: Category[];
  loading: boolean;
  error: string | null;
  actionError: string | null;
  submitting: boolean;
  reload: () => Promise<void>;
  createItem: (data: CreateCertificatePayload) => Promise<boolean>;
  updateItem: (
    code: string,
    data: UpdateCertificatePayload,
  ) => Promise<boolean>;
  deleteItem: (code: string) => Promise<boolean>;
};

// Quan ly state va cung cap du lieu danh muc chung chi
function CertificateLayout() {
  const mainContext = useOutletContext<MainContext>();

  // Giu on dinh ham lay danh sach chung chi
  const listCertificates = useCallback(
    (signal?: AbortSignal) => getCertificates(undefined, signal),
    [],
  );

  // Giu on dinh ham chuyen doi du lieu chung chi
  const mapCertificate = useCallback(
    (item: any, index: number): Category => ({
      id: item.code || String(index + 1),
      code: item.code,
      name: item.name,
      description: item.description || "",
    }),
    [],
  );

  const { hasPermission } = usePermission();

  const {
    items,
    loading,
    error,
    actionError,
    submitting,
    reload,
    createItem,
    updateItem,
    deleteItem,
  } = useCategoryResource<
    Category,
    CreateCertificatePayload,
    UpdateCertificatePayload
  >({
    resourceLabel: "chứng chỉ",
    enabled: hasPermission("19.1"),
    list: listCertificates,
    mapItem: mapCertificate,
    create: createCertificate,
    update: updateCertificate,
    remove: deleteCertificate,
  });

  const certificateContext: CertificateContextType = {
    certificates: items,
    items,
    loading,
    error,
    actionError,
    submitting,
    reload,
    createItem,
    updateItem,
    deleteItem,
  };

  return <Outlet context={{ ...mainContext, ...certificateContext }} />;
}

export default CertificateLayout;
