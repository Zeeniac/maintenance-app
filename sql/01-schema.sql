 -- 1. Tabel Profiles (Untuk Super Admin / GA)
-- Ini akan otomatis nyambung sama Supabase Auth
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  role TEXT CHECK (role IN ('super_admin', 'ga', 'teknisi')) DEFAULT 'ga',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel PIN (Akses Teknisi & GA)
CREATE TABLE pins (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  pin_code TEXT UNIQUE NOT NULL,
  assigned_to TEXT NOT NULL,
  role TEXT CHECK (role IN ('ga', 'teknisi')) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id)
);

-- 3. Tabel Log Activity
CREATE TABLE activity_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  user_name TEXT,
  action TEXT NOT NULL,
  table_name TEXT,
  record_id TEXT,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabel Pengajuan Barang (Tanpa Login)
CREATE TABLE pengajuan_barang (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  outlet TEXT NOT NULL,
  nama_barang TEXT NOT NULL,
  merk_barang TEXT,
  deskripsi_barang TEXT,
  deskripsi_keperluan TEXT,
  gambar_url TEXT,
  qty INTEGER DEFAULT 1,
  status_beli TEXT CHECK (status_beli IN ('belum', 'sudah')) DEFAULT 'belum',
  tanggal_beli TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Tabel Job Orders (Tiket)
CREATE TABLE job_orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nomor_tiket TEXT UNIQUE NOT NULL,
  outlet TEXT NOT NULL,
  nama_pelapor TEXT NOT NULL,
  divisi TEXT NOT NULL,
  tanggal_laporan DATE DEFAULT CURRENT_DATE,
  permasalahan TEXT NOT NULL,
  deskripsi TEXT,
  foto_url TEXT,
  urgensi TEXT CHECK (urgensi IN ('urgent', 'normal')) DEFAULT 'normal',
  note_perbaikan TEXT,
  status TEXT CHECK (status IN ('pending', 'selesai', 'menunggu_vendor', 'menunggu_barang')) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Tabel Work Orders (Pengerjaan Teknisi)
CREATE TABLE work_orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  job_order_id UUID REFERENCES job_orders(id) ON DELETE CASCADE,
  nama_teknisi TEXT NOT NULL,
  tanggal_pengerjaan DATE DEFAULT CURRENT_DATE,
  laporan_pengerjaan TEXT,
  foto_hasil_url TEXT,
  status_pengerjaan TEXT CHECK (status_pengerjaan IN ('selesai', 'menunggu_vendor', 'menunggu_barang', 'pending')) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
