 -- Contoh: Insert Super Admin Pertama
-- GANTI 'UUID-DARI-SUPABASE-AUTH' dengan ID user yang kamu buat di Supabase Auth
INSERT INTO profiles (id, full_name, role) 
VALUES ('0147d608-cbe1-4ec3-892c-136c2622be61', 'Super Admin Utama', 'super_admin')
ON CONFLICT (id) DO NOTHING;

-- Contoh: Insert PIN Awal (Opsional, bisa nanti lewat aplikasi)
INSERT INTO pins (pin_code, assigned_to, role) 
VALUES 
  ('123456', 'Teknisi 1', 'teknisi'),
  ('654321', 'GA Utama', 'ga')
ON CONFLICT (pin_code) DO NOTHING;
