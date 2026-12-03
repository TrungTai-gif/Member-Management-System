export interface DocumentBackendDto {
  fileName: string;
  filePath: string;
  fileUpload?: null;
  fileExtension: string;
  uploadDate?: string;
  sizeBytes?: number;
}

export const initialDocuments: DocumentBackendDto[] = [
  {
    fileName: "DieuLeHoiTinHocTPHCM_2026.pdf",
    filePath: "/app/Documents/DieuLeHoiTinHocTPHCM_2026.pdf",
    fileExtension: ".pdf",
    uploadDate: "2026-01-10T08:00:00Z",
    sizeBytes: 1048576,
  },
  {
    fileName: "QuyCheThuChiHoiPhi_HCA.pdf",
    filePath: "/app/Documents/QuyCheThuChiHoiPhi_HCA.pdf",
    fileExtension: ".pdf",
    uploadDate: "2026-02-15T09:30:00Z",
    sizeBytes: 524288,
  },
  {
    fileName: "MauBieuDangKyHoiVien_2026.docx",
    filePath: "/app/Documents/MauBieuDangKyHoiVien_2026.docx",
    fileExtension: ".docx",
    uploadDate: "2026-03-01T14:00:00Z",
    sizeBytes: 262144,
  },
  {
    fileName: "KeHoachHoatDongNam_2026.xlsx",
    filePath: "/app/Documents/KeHoachHoatDongNam_2026.xlsx",
    fileExtension: ".xlsx",
    uploadDate: "2026-03-20T10:15:00Z",
    sizeBytes: 786432,
  },
];
