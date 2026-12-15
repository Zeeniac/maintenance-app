 // js/pages/auth.page.js

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const btnSubmit = document.getElementById('btn-submit');
  const errorMsg = document.getElementById('error-msg');
  
  // Reset state
  errorMsg.style.display = 'none';
  btnSubmit.disabled = true;
  btnSubmit.textContent = 'Memproses...';

  try {
    // 1. Login ke Supabase Auth
    const { data: authData, error: authError } = await supabaseClient.auth.signInWithPassword({
      email: email,
      password: password
    });

    if (authError) throw authError;

    // 2. Cek apakah role-nya super_admin di tabel profiles
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('role')
      .eq('id', authData.user.id)
      .single();

    if (profileError) throw profileError;

    if (profile.role !== 'super_admin') {
      // Kalau bukan super admin, tendang (logout)
      await supabaseClient.auth.signOut();
      throw new Error('Akun ini tidak memiliki akses Super Admin.');
    }

    // 3. Jika berhasil semua, lempar ke dashboard
    window.location.href = 'dashboard.html';

  } catch (error) {
    errorMsg.textContent = error.message;
    errorMsg.style.display = 'block';
  } finally {
    btnSubmit.disabled = false;
    btnSubmit.textContent = 'Masuk';
  }
});
