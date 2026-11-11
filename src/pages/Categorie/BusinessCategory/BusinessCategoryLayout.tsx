import { createContext, useState } from "react";
import { Outlet, useOutletContext } from "react-router-dom";
import type { MainContext } from "../../../layouts/MainScreen/MainScreen";
import type { Category } from "../../../types/typesCategory";
import { businessCategoryData } from "../../../data/businessCategory.mock";

export type BusinessCategoryContextType = {
  businessCategories: Category[];
  setBusinessCategories: React.Dispatch<
    React.SetStateAction<Category[]>
  >;
};

export const BusinessCategoryContext =
  createContext<BusinessCategoryContextType | null>(null);

// Quan ly state va cung cap du lieu danh muc doanh nghiep
function BusinessCategoryLayout() {
  const mainContext = useOutletContext<MainContext>();
  const [businessCategories, setBusinessCategories] =
    useState<Category[]>(businessCategoryData);

  const categoryContext: BusinessCategoryContextType = {
    businessCategories,
    setBusinessCategories,
  };

  return (
    <BusinessCategoryContext.Provider value={categoryContext}>
      <Outlet context={mainContext} />
    </BusinessCategoryContext.Provider>
  );
}

export default BusinessCategoryLayout;