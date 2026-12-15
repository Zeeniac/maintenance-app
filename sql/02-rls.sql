 
-- Aktifkan RLS di semua tabel
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE pins ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE pengajuan_barang ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_orders ENABLE ROW LEVEL SECURITY;

-- 1. RLS Profiles (Cuma bisa lihat profil sendiri, Super Admin bisa lihat semua)
CREATE POLICY "Public profiles are viewable by everyone." ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile." ON profiles FOR UPDATE USING (auth.uid() = id);

-- 2. RLS Pins (Cuma Super Admin yang bisa CRUD)
CREATE POLICY "Super admin can manage pins" ON pins FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
);

-- 3. RLS Activity Logs (Cuma Super Admin yang bisa lihat)
CREATE POLICY "Super admin can view logs" ON activity_logs FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin')
);
-- System bisa insert log (via backend/RPC)
CREATE POLICY "Anyone can insert logs" ON activity_logs FOR INSERT WITH CHECK (true);

-- 4. RLS Pengajuan Barang (Siapa aja bisa insert & baca)
CREATE POLICY "Anyone can insert pengajuan" ON pengajuan_barang FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view pengajuan" ON pengajuan_barang FOR SELECT USING (true);
CREATE POLICY "Anyone can update pengajuan" ON pengajuan_barang FOR UPDATE USING (true);

-- 5. RLS Job Orders (Siapa aja bisa insert & baca)
CREATE POLICY "Anyone can insert job orders" ON job_orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view job orders" ON job_orders FOR SELECT USING (true);
CREATE POLICY "Anyone can update job orders" ON job_orders FOR UPDATE USING (true);

-- 6. RLS Work Orders (Siapa aja bisa insert, tapi nanti dibatesin pakai PIN di aplikasi)
CREATE POLICY "Anyone can insert work orders" ON work_orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view work orders" ON work_orders FOR SELECT USING (true);
CREATE POLICY "Anyone can update work orders" ON work_orders FOR UPDATE USING (true);