// js/pages/work-order.page.js

// ==========================================
// LOGIC FORM WORK ORDER (PENGERJAAN TEKNISI)
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  // A. Logic Upload Gambar WO (Galeri & Kamera)
  let woFile = null;
  const woFileInput = document.getElementById('wo-file');
  const woFileCam = document.getElementById('wo-file-cam');
  const woPreview = document.getElementById('wo-preview');
  const woBtnPick = document.getElementById('wo-btn-pick');
  const woBtnCam = document.getElementById('wo-btn-cam');
  const woBtnDel = document.getElementById('wo-btn-del');

  const handleWoFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    woFile = file;
    const objectUrl = URL.createObjectURL(file);
    woPreview.innerHTML = `<img src="${objectUrl}" style="width: 100%; height: 100%; object-fit: cover;">`;
    woBtnDel.style.display = 'inline-flex';
  };

  if (woBtnPick) woBtnPick.addEventListener('click', () => woFileInput.click());
  if (woBtnCam) woBtnCam.addEventListener('click', () => woFileCam.click());
  if (woFileInput) woFileInput.addEventListener('change', handleWoFile);
  if (woFileCam) woFileCam.addEventListener('change', handleWoFile);

  if (woBtnDel) {
    woBtnDel.addEventListener('click', () => {
      woFile = null;
      woFileInput.value = '';
      woFileCam.value = '';
      woPreview.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`;
      woBtnDel.style.display = 'none';
    });
  }

  // B. Submit Form WO
  const formWO = document.getElementById('form-work-order');
  if (formWO) {
    formWO.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const btn = document.getElementById('btn-submit-wo');
      const originalText = btn.textContent;
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span> Menyimpan...`;

      // Upload gambar jika ada
      let foto_hasil_url = null;
      if (woFile) {
        const uploadRes = await uploadGambarBarang(woFile); 
        if (uploadRes.success) foto_hasil_url = uploadRes.url;
        else {
          alert('Gagal upload gambar: ' + uploadRes.message);
          btn.disabled = false;
          btn.textContent = originalText;
          return;
        }
      }

      const idTiket = document.getElementById('wo-job-id').value;
      const laporan = document.getElementById('wo-laporan').value;
      const status = document.querySelector('input[name="wo-status"]:checked').value;
      const namaTeknisi = document.getElementById('wo-teknisi').value;

      const { error } = await supabaseClient
        .from('job_orders')
        .update({ 
          status: status, 
          nama_teknisi: namaTeknisi, 
          laporan_pengerjaan: laporan, 
          foto_hasil: foto_hasil_url 
        })
        .eq('id', idTiket);

      if (error) {
        alert('Gagal menyimpan: ' + error.message);
      } else {
        alert('Laporan pengerjaan berhasil disimpan!');
        
        if (typeof window.catatLog === 'function') {
          window.catatLog(namaTeknisi, 'Menyelesaikan Pengerjaan', `Tiket ID: ${idTiket} - Status: ${status}`);
        }
        
        formWO.reset();
        woBtnDel.click(); 
        
        if (typeof window.tutupTabFormWO === 'function') window.tutupTabFormWO();
        if (typeof renderDaftarTiket === 'function') renderDaftarTiket();
        if (typeof renderDashboardJO === 'function') renderDashboardJO();
      }
      
      btn.disabled = false;
      btn.textContent = originalText;
    });
  }
});