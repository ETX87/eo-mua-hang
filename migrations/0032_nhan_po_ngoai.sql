-- v0.206 (Giam doc 13/12/2026): API nhan don hang tu he ngoai (eOffice...) tao PO / them dong vao PO - routes/nhanPo.ts.
-- Moi lan goi co (nguon, ma_ngoai) duy nhat -> goi lai cung ma = tra ket qua cu, KHONG tao trung (chong gui lap khi mang chap chon).
-- eo_id NULL = dang giu cho (request dang chay); loi giua chung -> xoa dong giu cho de gui lai duoc.
CREATE TABLE po_nhan_ngoai (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  nguon          TEXT NOT NULL,                 -- ma he gui, vd 'eoffice'
  ma_ngoai       TEXT NOT NULL,                 -- ma don ben gui
  trang_thai_gui TEXT NOT NULL CHECK (trang_thai_gui IN ('MOI_TAO','DA_DUYET')),
  hanh_dong      TEXT CHECK (hanh_dong IN ('TAO_PO','THEM_DONG')),
  eo_id          INTEGER REFERENCES eo(id),
  ket_qua        TEXT,                          -- JSON tra ve lan dau
  payload        TEXT,                          -- JSON nguyen van ben gui (doi chieu)
  created_at     TEXT NOT NULL DEFAULT (datetime('now','+7 hours')),
  UNIQUE (nguon, ma_ngoai)
);
CREATE INDEX idx_po_nhan_ngoai_eo ON po_nhan_ngoai(eo_id);
