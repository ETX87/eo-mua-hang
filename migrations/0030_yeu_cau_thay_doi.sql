-- v0.174 (chu he thong 01/12/2026, giai doan 2 chuyen giao dien - ../PHUONG_AN_GIAO_DIEN_3_COT.md muc 7.3, "Chot theo de xuat"):
-- PHIEU YEU CAU THAY DOI DON. Tu khi EO gui trinh tro di, huy PO / huy dong LK / doi ma tuong duong / giam SL phai gui phieu,
-- NGUOI DUYET MUA cua EO duyet (tu duyet / chua co nguoi duyet -> Admin). Duyet xong he thong tu ap dung thay doi.
-- Trong luc CHO_DUYET: cac dong cua phieu TAM DUNG TINH LOI R1 / R3 / R4 (lib/theoDoi danhGiaQuyTac); qua 8h LV chua duyet -> loi R5 (khoa R5:Y:<id>).
-- Khong xoa cung: rut / tu choi chi doi trang_thai.
CREATE TABLE eo_yeu_cau (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  ma          TEXT UNIQUE,                         -- YC-00001 (gan ngay sau INSERT)
  eo_id       INTEGER NOT NULL REFERENCES eo(id),
  loai        TEXT NOT NULL CHECK (loai IN ('HUY_PO', 'HUY_DONG', 'DOI_MA', 'DOI_SL')),
  trang_thai  TEXT NOT NULL DEFAULT 'CHO_DUYET' CHECK (trang_thai IN ('CHO_DUYET', 'DA_DUYET', 'TU_CHOI', 'DA_RUT', 'LOI_AP_DUNG')),
  item_ids    TEXT NOT NULL DEFAULT '[]',          -- JSON [eo_item.id] (HUY_PO: moi dong dang hieu luc luc gui)
  du_lieu     TEXT,                                -- JSON { ma_moi, ten_moi, sl_moi } + anh chup truoc (truoc: [{id, part_code, part_name, qty}])
  ly_do_ma    TEXT NOT NULL,                       -- ly do chon san (Doi tac doi ma / Ma cu het hang / ...)
  ly_do       TEXT NOT NULL,                       -- mo ta cu the
  hinh_anh    TEXT,                                -- JSON [{name, drive_file_id, url}] (Google Drive, nhu anh giai trinh)
  nguoi_tao   TEXT NOT NULL REFERENCES users(email),
  tao_luc     TEXT NOT NULL DEFAULT (datetime('now', '+7 hours')),
  nguoi_duyet TEXT,                                -- nguoi phai duyet = nguoi duyet mua cua EO; NULL = Admin duyet
  xu_ly_boi   TEXT,
  xu_ly_luc   TEXT,
  y_kien      TEXT,                                -- y kien nguoi duyet (bat buoc khi tu choi)
  loi_ap_dung TEXT                                 -- ma loi khi duyet nhung khong ap dung duoc (dong da huy, trung ma...)
);
CREATE INDEX idx_yc_eo ON eo_yeu_cau(eo_id);
CREATE INDEX idx_yc_tt ON eo_yeu_cau(trang_thai, nguoi_duyet);
