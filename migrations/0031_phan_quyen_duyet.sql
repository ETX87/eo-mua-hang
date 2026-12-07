-- v0.201 (chu he thong 07/12/2026): MA TRAN PHAN QUYEN THAM DINH / DUYET theo loai hinh PO (D2-D3, D101-103, D401, D402, D501-502, D6, D7, ma /C).
-- Ma tran KHOA CUNG trong code (backend/src/lib/phanQuyenDuyet.ts). Moi nguoi dung duoc Admin gan 1 hoac nhieu "vai tro duyet"
-- (TP, GD Khoi, Tro ly van hanh, Ke toan kho, Kho, TP/TN van hanh, KTT, GD Cong ty). Gui trinh PO chon nguoi lech ma tran -> KHONG chan,
-- chi luu canh bao "co the sai phan quyen" vao eo.canh_bao_pq.
ALTER TABLE users ADD COLUMN vai_tro_duyet TEXT;   -- CSV ma vai tro duyet, vd 'KT_KHO,KHO'
ALTER TABLE eo ADD COLUMN canh_bao_pq TEXT;        -- JSON [chuoi canh bao]; NULL = chua kiem (PO gui truoc v0.201); '[]' = dung phan quyen
