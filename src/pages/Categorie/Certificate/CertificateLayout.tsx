import { createContext, useState } from "react";
import { Outlet, useOutletContext } from "react-router-dom";

import type { MainContext } from "../../../layouts/MainScreen/MainScreen";
import type { Category } from "../../../types/typesCategory";
import { certificateData } from "../../../data/certificate.mock";

export type CertificateContextType = {
  certificates: Category[];
  setCertificates: React.Dispatch<
    React.SetStateAction<Category[]>
  >;
};

export const CertificateContext =
  createContext<CertificateContextType | null>(null);

// Quan ly state va cung cap du lieu danh muc chung chi
function CertificateLayout() {
  const mainContext = useOutletContext<MainContext>();

  const [certificates, setCertificates] =
    useState<Category[]>(certificateData);

  const certificateContext: CertificateContextType = {
    certificates,
    setCertificates,
  };

  return (
    <CertificateContext.Provider value={certificateContext}>
      <Outlet context={mainContext} />
    </CertificateContext.Provider>
  );
}

export default CertificateLayout;