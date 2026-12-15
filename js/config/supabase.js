 
// js/config/supabase.js

// GANTI URL DAN KEY DI BAWAH INI DENGAN MILIK KAMU
const SUPABASE_URL = 'https://xhpbzoujptxryhscxguv.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_cqV47uiAgWuZHUD9syqz8g_xcA6Oy_5';

// Inisialisasi Supabase Client
// Kita pakai window.supabase karena library-nya di-load via CDN di HTML nanti
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);