import { createContext, useState } from "react";
import { Outlet, useOutletContext } from "react-router-dom";

import type { MainContext } from "../../../layouts/MainScreen/MainScreen";
import type { Category } from "../../../types/typesCategory";
import { organizationData } from "../../../data/organization.mock";

export type OrganizationContextType = {
  organizations: Category[];
  setOrganizations: React.Dispatch<
    React.SetStateAction<Category[]>
  >;
};

export const OrganizationContext =
  createContext<OrganizationContextType | null>(null);

// Quan ly state va cung cap du lieu to chuc cho cac trang con
function OrganizationLayout() {
  const mainContext = useOutletContext<MainContext>();

  const [organizations, setOrganizations] =
    useState<Category[]>(organizationData);

  const organizationContext: OrganizationContextType = {
    organizations,
    setOrganizations,
  };

  return (
    <OrganizationContext.Provider value={organizationContext}>
      <Outlet context={mainContext} />
    </OrganizationContext.Provider>
  );
}

export default OrganizationLayout;