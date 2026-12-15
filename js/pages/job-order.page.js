// js/pages/job-order.page.js

let currentJobOrderId = null;
let currentJobOrderNomor = null;

// ==========================================
// 1. LOGIC PIN TEKNISI & WA ALERT
// ==========================================
function bukaPinModal(id, nomorTiket) {
  currentJobOrderId = id;
  currentJobOrderNomor = nomorTiket;
  document.getElementById('input-pin').value = '';
  document.getElementById('modal-pin').setAttribute('aria-hidden', 'false');
}

async function validasiPin() {
  const pin = document.getElementById('input-pin').value;
  if (!pin) return alert('Masukkan PIN terlebih dahulu!');

  const { data, error } = await supabaseClient.from('pins').select('*').eq('pin_code', pin).eq('is_active', true).single();
  if (error || !data) return alert('PIN Salah atau tidak aktif!');

  document.getElementById('modal-pin').setAttribute('aria-hidden', 'true');
  
  if (typeof window.catatLog === 'function') {
    window.catatLog(data.assigned_to, 'Memproses Tiket (JO)', `Membuka form Work Order untuk tiket: ${currentJobOrderNomor}`);
  }

  if (typeof window.bukaTabFormWO === 'function') {
    window.bukaTabFormWO(currentJobOrderId, currentJobOrderNomor, data.assigned_to);
  }
}

async function bukaInfoWO(id) {
  const { data, error } = await supabaseClient.from('job_orders').select('*').eq('id', id).single();
  if (error || !data) return alert('Gagal mengambil data pengerjaan.');

  if (!data.laporan_pengerjaan && !data.nama_teknisi) {
    document.getElementById('info-wo-teknisi').textContent = '-';
    document.getElementById('info-wo-laporan').textContent = 'Tiket ini belum pernah diproses oleh teknisi. (Data kosong)';
  } else {
    document.getElementById('info-wo-teknisi').textContent = data.nama_teknisi || '-';
    document.getElementById('info-wo-laporan').textContent = data.laporan_pengerjaan || '-';
  }
  
  const statusEl = document.getElementById('info-wo-status');
  statusEl.textContent = data.status.replace(/_/g, ' ');
  if (data.status === 'selesai') statusEl.style.color = 'var(--good)';
  else if (data.status === 'pending') statusEl.style.color = 'var(--warn)';
  else statusEl.style.color = 'var(--bad)';

  const imgEl = document.getElementById('info-wo-img');
  if (data.foto_hasil) {
    imgEl.src = data.foto_hasil;
    imgEl.style.display = 'block';
  } else {
    imgEl.src = '';
    imgEl.style.display = 'none';
  }

  window.currentWOData = data;

  const waWrapper = document.getElementById('wa-alert-wrapper');
  const isPending = data.status === 'pending';
  const isLewat3Hari = checkLewat3Hari(data.tanggal_laporan);
  
  if (isPending && isLewat3Hari) waWrapper.style.display = 'block';
  else waWrapper.style.display = 'none';

  document.getElementById('modal-info-wo').setAttribute('aria-hidden', 'false');
}

function checkLewat3Hari(tglLapor) {
  if (!tglLapor) return false;
  const tgl1 = new Date(tglLapor);
  const tgl2 = new Date();
  const diffDays = Math.ceil(Math.abs(tgl2 - tgl1) / (1000 * 60 * 60 * 24));
  return diffDays > 3;
}

async function kirimWA() {
  const data = window.currentWOData;
  if (!data) return;

  const { data: waData, error } = await supabaseClient.from('wa_settings').select('*').limit(1).single();
  if (error || !waData) return alert('Nomor WA Teknisi belum di-setting oleh Super Admin.');

  const pesan = `Halo ${waData.nama_penerima}, ini peringatan dari Sistem Maintenance.\n\nTiket *${data.nomor_tiket}* di Outlet *${data.outlet}* sudah lebih dari 3 hari belum dikerjakan.\n\nMasalah: ${data.permasalahan}\n\nMohon segera dicek. Terima kasih.`;
  window.open(`https://wa.me/${waData.nomor_wa}?text=${encodeURIComponent(pesan)}`, '_blank');
}


// ==========================================
// 2. LOGIC FORM BUAT LAPORAN BARU (JOB ORDER)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  const radioOutlet = document.getElementById('radio-outlet');
  const radioDivisi = document.getElementById('radio-divisi');

  if (typeof OUTLETS !== 'undefined' && radioOutlet) {
    OUTLETS.forEach(o => {
      radioOutlet.innerHTML += `<label class="opt-btn"><input type="radio" name="jo-outlet" value="${o}" required><span>${o}</span></label>`;
    });
  }

  if (typeof DIVISIONS !== 'undefined' && radioDivisi) {
    DIVISIONS.forEach(d => {
      radioDivisi.innerHTML += `<label class="opt-btn"><input type="radio" name="jo-divisi" value="${d}" required><span>${d}</span></label>`;
    });
  }

  const dateInput = document.getElementById('jo-tanggal');
  if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];

  let selectedFile = null;
  const fileInput = document.getElementById('jo-file');
  const fileCam = document.getElementById('jo-file-cam');
  const previewBox = document.getElementById('jo-preview');
  const btnPick = document.getElementById('jo-btn-pick');
  const btnCam = document.getElementById('jo-btn-cam');
  const btnDel = document.getElementById('jo-btn-del');

  const handleJoFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    selectedFile = file;
    const objectUrl = URL.createObjectURL(file);
    previewBox.innerHTML = `<img src="${objectUrl}" style="width: 100%; height: 100%; object-fit: cover;">`;
    btnDel.style.display = 'inline-flex';
  };

  if (btnPick) btnPick.addEventListener('click', () => fileInput.click());
  if (btnCam) btnCam.addEventListener('click', () => fileCam.click());
  if (fileInput) fileInput.addEventListener('change', handleJoFile);
  if (fileCam) fileCam.addEventListener('change', handleJoFile);

  if (btnDel) {
    btnDel.addEventListener('click', () => {
      selectedFile = null;
      fileInput.value = '';
      fileCam.value = '';
      previewBox.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`;
      btnDel.style.display = 'none';
    });
  }

  const formJO = document.getElementById('form-job-order');
  if (formJO) {
    formJO.addEventListener('submit', async (e) => {
      e.preventDefault();
      const selectedOutlet = document.querySelector('input[name="jo-outlet"]:checked');
      const selectedDivisi = document.querySelector('input[name="jo-divisi"]:checked');
      const selectedUrgensi = document.querySelector('input[name="jo-urgensi"]:checked');

      if (!selectedOutlet || !selectedDivisi) return alert('Harap pilih Outlet dan Divisi terlebih dahulu!');

      const btn = document.getElementById('btn-submit-jo');
      const originalText = btn.textContent;
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span> Memproses...`;

      let foto_url = null;
      if (selectedFile) {
        btn.innerHTML = `<span class="spinner"></span> Upload gambar...`;
        const uploadRes = await uploadGambarBarang(selectedFile); 
        if (uploadRes.success) foto_url = uploadRes.url;
        else {
          alert('Gagal mengunggah gambar: ' + uploadRes.message);
          btn.disabled = false;
          btn.textContent = originalText;
          return;
        }
      }

      btn.innerHTML = `<span class="spinner"></span> Menyimpan...`;
      const payload = {
        outlet: selectedOutlet.value,
        tanggal_laporan: dateInput.value,
        nama_pelapor: document.getElementById('jo-nama').value,
        divisi: selectedDivisi.value,
        permasalahan: document.getElementById('jo-masalah').value,
        deskripsi: document.getElementById('jo-deskripsi').value,
        foto_url: foto_url,
        urgensi: selectedUrgensi.value,
        note_perbaikan: document.getElementById('jo-note').value,
        status: 'pending' 
      };

      const result = await createJobOrder(payload);

      if (result.success) {
        alert(`Laporan berhasil dikirim!\nNomor Tiket: ${result.data.nomor_tiket}`);
        formJO.reset();
        dateInput.value = new Date().toISOString().split('T')[0]; 
        btnDel.click(); 
        document.querySelector('[data-target="tab-jo"]').click();
      } else {
        alert('Gagal mengirim laporan: ' + result.message);
      }
      btn.disabled = false;
      btn.textContent = originalText;
    });
  }
});