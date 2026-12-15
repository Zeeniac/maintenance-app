 
-- Fungsi & Trigger untuk Generate Nomor Tiket Otomatis
CREATE OR REPLACE FUNCTION generate_nomor_tiket()
RETURNS TRIGGER AS $$
DECLARE
  tanggal_str TEXT;
  urutan INTEGER;
  nomor_baru TEXT;
BEGIN
  -- Ambil format tanggal YYYYMMDD
  tanggal_str := TO_CHAR(NOW(), 'YYYYMMDD');
  
  -- Cari urutan terakhir hari ini
  SELECT COUNT(*) + 1 INTO urutan
  FROM job_orders
  WHERE nomor_tiket LIKE 'JO-' || tanggal_str || '-%';
  
  -- Format nomor tiket: JO-20261211-001
  nomor_baru := 'JO-' || tanggal_str || '-' || LPAD(urutan::TEXT, 3, '0');
  
  NEW.nomor_tiket := nomor_baru;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Pasang trigger ke tabel job_orders
CREATE TRIGGER set_nomor_tiket
BEFORE INSERT ON job_orders
FOR EACH ROW
EXECUTE FUNCTION generate_nomor_tiket();

-- Fungsi untuk update timestamp otomatis
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Pasang trigger updated_at di tabel yang butuh
CREATE TRIGGER update_pengajuan_modtime BEFORE UPDATE ON pengajuan_barang FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_job_orders_modtime BEFORE UPDATE ON job_orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();