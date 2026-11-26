import { useCallback } from "react";
import { Outlet, useOutletContext } from "react-router-dom";

import type { MainContext } from "../../../layouts/MainScreen/MainScreen";
import type { Category } from "../../../types/typesCategory";
import {
  getBusinessCategories,
  createBusinessCategory,
  updateBusinessCategory,
  deleteBusinessCategory,
} from "../../../services/apiCategory";
import { useCategoryResource } from "../../../hooks/useCategoryResource";

type CreateBusinessCategoryPayload = {
  code: string;
  name: string;
  description?: string;
};

type UpdateBusinessCategoryPayload = {
  name: string;
  description?: string;
};

export type BusinessCategoryContextType = {
  businessCategories: Category[];
  items: Category[];
  loading: boolean;
  error: string | null;
  actionError: string | null;
  submitting: boolean;
  reload: () => Promise<void>;
  createItem: (data: CreateBusinessCategoryPayload) => Promise<boolean>;
  updateItem: (
    code: string,
    data: UpdateBusinessCategoryPayload,
  ) => Promise<boolean>;
  deleteItem: (code: string) => Promise<boolean>;
};

function BusinessCategoryLayout() {
  const mainContext = useOutletContext<MainContext>();

  const listBusinessCategories = useCallback(
    (signal?: AbortSignal) => getBusinessCategories(undefined, signal),
    [],
  );

  const mapBusinessCategory = useCallback(
    (item: any, index: number): Category => ({
      id: item.code || String(index + 1),
      code: item.code,
      name: item.name,
      description: item.description || "",
    }),
    [],
  );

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
    CreateBusinessCategoryPayload,
    UpdateBusinessCategoryPayload
  >({
    resourceLabel: "doanh nghiệp",
    list: listBusinessCategories,
    mapItem: mapBusinessCategory,
    create: createBusinessCategory,
    update: updateBusinessCategory,
    remove: deleteBusinessCategory,
  });

  const categoryContext: BusinessCategoryContextType = {
    businessCategories: items,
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

  return <Outlet context={{ ...mainContext, ...categoryContext }} />;
}

export default BusinessCategoryLayout;