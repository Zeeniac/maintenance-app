// js/pages/pengajuan.page.js

document.addEventListener('DOMContentLoaded', () => {
  const radioOutlet = document.getElementById('radio-outlet-pengajuan');
  const radioDivisi = document.getElementById('radio-divisi-pengajuan');

  if (typeof OUTLETS !== 'undefined' && radioOutlet) {
    OUTLETS.forEach(o => {
      radioOutlet.innerHTML += `<label class="opt-btn"><input type="radio" name="pb-outlet" value="${o}" required><span>${o}</span></label>`;
    });
  }

  if (typeof DIVISIONS !== 'undefined' && radioDivisi) {
    DIVISIONS.forEach(d => {
      radioDivisi.innerHTML += `<label class="opt-btn"><input type="radio" name="pb-divisi" value="${d}" required><span>${d}</span></label>`;
    });
  }

  let selectedFile = null;
  const fileInput = document.getElementById('pb-file');
  const fileCam = document.getElementById('pb-file-cam');
  const previewBox = document.getElementById('pb-preview');
  const btnPick = document.getElementById('pb-btn-pick');
  const btnCam = document.getElementById('pb-btn-cam');
  const btnDel = document.getElementById('pb-btn-del');

  const handlePbFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    selectedFile = file;
    const objectUrl = URL.createObjectURL(file);
    previewBox.innerHTML = `<img src="${objectUrl}" style="width: 100%; height: 100%; object-fit: cover;">`;
    btnDel.style.display = 'inline-flex';
  };

  if (btnPick) btnPick.addEventListener('click', () => fileInput.click());
  if (btnCam) btnCam.addEventListener('click', () => fileCam.click());
  if (fileInput) fileInput.addEventListener('change', handlePbFile);
  if (fileCam) fileCam.addEventListener('change', handlePbFile);

  if (btnDel) {
    btnDel.addEventListener('click', () => {
      selectedFile = null;
      fileInput.value = '';
      fileCam.value = '';
      previewBox.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`;
      btnDel.style.display = 'none';
    });
  }

  const form = document.getElementById('form-pengajuan');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const selectedOutlet = document.querySelector('input[name="pb-outlet"]:checked');
    const selectedDivisi = document.querySelector('input[name="pb-divisi"]:checked');
    const selectedUrgensi = document.querySelector('input[name="pb-urgensi"]:checked');
    
    if (!selectedOutlet || !selectedDivisi) return alert('Harap pilih Outlet dan Divisi pengaju terlebih dahulu!');

    const btn = document.getElementById('btn-submit-pb');
    const originalText = btn.textContent;
    btn.disabled = true;
      btn.disabled = true;
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span> Memproses...`;
      btn.disabled = false;
      btn.textContent = originalText;


    let gambar_url = null;

    if (selectedFile) {
      btn.textContent = 'Mengunggah gambar...';
      const uploadRes = await uploadGambarBarang(selectedFile);
      if (uploadRes.success) gambar_url = uploadRes.url;
      else {
        alert('Gagal mengunggah gambar: ' + uploadRes.message);
        btn.disabled = false;
        btn.textContent = originalText;
        return;
      }
    }

    btn.textContent = 'Menyimpan data...';

    const payload = {
      outlet: selectedOutlet.value,
      divisi: selectedDivisi.value,
      nama_barang: document.getElementById('pb-nama').value,
      merk_barang: document.getElementById('pb-merk').value,
      deskripsi_barang: document.getElementById('pb-desk').value,
      deskripsi_keperluan: document.getElementById('pb-keperluan').value,
      gambar_url: gambar_url,
      urgensi: selectedUrgensi.value,
      qty: parseInt(document.getElementById('pb-qty').value),
      status_beli: 'belum'
    };

    const result = await createPengajuanBarang(payload);

    if (result.success) {
      alert('Pengajuan barang berhasil dikirim!');
      form.reset();
      btnDel.click(); 
      document.querySelector('[data-target="tab-pengajuan"]').click();
    } else {
      alert('Gagal menyimpan data: ' + result.message);
    }

    btn.disabled = false;
    btn.textContent = originalText;
  });
});