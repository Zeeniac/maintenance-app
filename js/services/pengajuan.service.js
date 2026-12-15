// js/services/pengajuan.service.js

let allPengajuanData = [];
let filterBarang = { outlet: 'all', status: 'all', q: '' };
let currentPengajuanId = null;
let currentPengajuanQty = 0;

function compressImage(file, maxSize = 800) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxSize) {
          height *= maxSize / width;
          width = maxSize;
        } else if (height > maxSize) {
          width *= maxSize / height;
          height = maxSize;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.75);
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  });
}

async function uploadGambarBarang(file) {
  try {
    const compressedBlob = await compressImage(file);
    const fileName = `barang-${Date.now()}.jpg`;
    
    const { data, error } = await supabaseClient.storage
      .from('barang-images')
      .upload(fileName, compressedBlob, { contentType: 'image/jpeg' });

    if (error) throw error;

    const { data: urlData } = supabaseClient.storage.from('barang-images').getPublicUrl(fileName);
    return { success: true, url: urlData.publicUrl };
  } catch (error) {
    console.error("Upload Error:", error);
    return { success: false, message: error.message };
  }
}

async function createPengajuanBarang(payload) {
  try {
    const { data, error } = await supabaseClient
      .from('pengajuan_barang')
      .insert([payload])
      .select();

    if (error) throw error;

    if (typeof window.catatLog === 'function') {
      window.catatLog(payload.divisi || 'Divisi', 'Mengajukan Barang', `Barang: ${payload.nama_barang} (${payload.qty}x) - Outlet: ${payload.outlet}`);
    }

    return { success: true, data: data[0] };
  } catch (error) {
    console.error("Error createPengajuan:", error);
    return { success: false, message: error.message };
  }
}

async function getPengajuanBarang() {
  try {
    const { data, error } = await supabaseClient
      .from('pengajuan_barang')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error("Error getPengajuan:", error);
    return { success: false, message: error.message };
  }
}

async function renderDashboardPB() {
  const res = await getPengajuanBarang();
  if (!res.success) return;

  const data = res.data;
  
  // REVISI: Filter dulu yang BELUM dibeli
  const activeData = data.filter(d => d.status_beli !== 'sudah');

  let total = activeData.length;
  let urgent = activeData.filter(d => d.urgensi === 'urgent').length;
  let normal = activeData.filter(d => d.urgensi === 'normal' || !d.urgensi).length;
  let selesai = data.filter(d => d.status_beli === 'sudah').length;

  document.getElementById('stat-total-pb').textContent = total;
  document.getElementById('stat-urgent-pb').textContent = urgent;
  document.getElementById('stat-normal-pb').textContent = normal;
  document.getElementById('stat-selesai-pb').textContent = selesai;

  const list = document.getElementById('list-pb');
  if (data.length === 0) {
    list.innerHTML = `<li style="border:0; justify-content:center; color:var(--muted); padding: 20px;">Belum ada pengajuan.</li>`;
  } else {
    list.innerHTML = data.slice(0, 5).map(item => {
      let statusColor = item.status_beli === 'sudah' ? 'var(--good)' : 'var(--warn)';
      let statusText = item.status_beli === 'sudah' ? 'Sudah Dibeli' : 'Belum Dibeli';
      
      let imgHtml = '';
      if (item.gambar_url) {
        imgHtml = `<div style="width:44px; height:44px; border-radius:8px; overflow:hidden; background:var(--surface-2); flex-shrink:0;"><img src="${item.gambar_url}" style="width:100%; height:100%; object-fit:cover;"></div>`;
      } else {
        imgHtml = `<div style="width:44px; height:44px; border-radius:8px; background:var(--surface-2); display:grid; place-items:center; color:var(--muted); flex-shrink:0;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
        </div>`;
      }

      let badgeColor = item.urgensi === 'urgent' ? 'var(--bad)' : 'var(--muted)';
      let badgeText = item.urgensi === 'urgent' ? 'URGENT' : 'NORMAL';

      return `
        <li>
          <div style="display: flex; gap: 12px; align-items: flex-start;">
            ${imgHtml}
            <div>
              <b style="font-size: 15px;">${item.nama_barang}</b> 
              <span style="font-family: var(--f-mono); font-size: 13px; background: var(--surface-2); padding: 2px 6px; border-radius: 4px; margin-left: 6px;">${item.qty}x</span><br>
              <span style="font-size: 13px; color: var(--muted);">${item.outlet} - ${item.divisi || 'Tanpa Divisi'}</span>
            </div>
          </div>
          <div style="text-align: right;">
            <span style="color: ${badgeColor}; font-size: 11px; font-weight: 700; text-transform: uppercase;">${badgeText}</span><br>
            <span style="color: ${statusColor}; font-weight: 600; font-size: 13px;">${statusText}</span>
          </div>
        </li>
      `;
    }).join('');
  }

  const listUrgent = data.filter(d => d.urgensi === 'urgent' && d.status_beli !== 'sudah');
  const listNormal = data.filter(d => (d.urgensi === 'normal' || !d.urgensi) && d.status_beli !== 'sudah');

  const infoUrgent = document.getElementById('info-urgent-pb');
  if (listUrgent.length === 0) {
    infoUrgent.innerHTML = `<li style="color:var(--muted); font-weight:400; list-style:none; margin-left:-20px;">Tidak ada antrean</li>`;
  } else {
    infoUrgent.innerHTML = listUrgent.map(item => `
      <li style="margin-bottom: 6px;">
        <b style="font-family:var(--f-mono);">${item.nama_barang}</b> (${item.qty}x)<br>
        <span style="font-size: 13px; color: var(--muted);">${item.outlet}</span>
      </li>
    `).join('');
  }

  const infoNormal = document.getElementById('info-normal-pb');
  if (listNormal.length === 0) {
    infoNormal.innerHTML = `<li style="color:var(--muted); font-weight:400; list-style:none; margin-left:-20px;">Tidak ada antrean</li>`;
  } else {
    infoNormal.innerHTML = listNormal.map(item => `
      <li style="margin-bottom: 6px;">
        <b style="font-family:var(--f-mono);">${item.nama_barang}</b> (${item.qty}x)<br>
        <span style="font-size: 13px; color: var(--muted);">${item.outlet}</span>
      </li>
    `).join('');
  }
}

async function renderDaftarBarang() {
  const res = await getPengajuanBarang();
  if (!res.success) return;
  
  allPengajuanData = res.data;
  
  const fOutlet = document.getElementById('filter-outlet-barang');
  let htmlFilter = `<button class="chip-b" data-outlet="all" aria-pressed="${filterBarang.outlet === 'all'}">Semua Outlet</button>`;
  if (typeof OUTLETS !== 'undefined') {
    OUTLETS.forEach(o => {
      htmlFilter += `<button class="chip-b" data-outlet="${o}" aria-pressed="${filterBarang.outlet === o}">${o}</button>`;
    });
  }
  fOutlet.innerHTML = htmlFilter;

  let filtered = allPengajuanData.filter(item => {
    if (filterBarang.outlet !== 'all' && item.outlet !== filterBarang.outlet) return false;
    if (filterBarang.status !== 'all' && item.status_beli !== filterBarang.status) return false;
    if (filterBarang.q) {
      const q = filterBarang.q.toLowerCase();
      const hay = `${item.nama_barang} ${item.merk_barang || ''} ${item.outlet}`.toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });

  const container = document.getElementById('list-daftar-barang');
  if (filtered.length === 0) {
    container.innerHTML = `<li style="color:var(--muted); grid-column:1/-1; text-align:center; padding:20px;">Tidak ada data yang cocok / belum ada pengajuan.</li>`;
    return;
  }

  container.innerHTML = filtered.map(item => {
    let statusColor = item.status_beli === 'sudah' ? 'var(--good)' : 'var(--warn)';
    let statusText = item.status_beli === 'sudah' ? 'Sudah Dibeli' : 'Belum Dibeli';
    let badgeColor = item.urgensi === 'urgent' ? 'var(--bad)' : 'var(--muted)';
    let badgeText = item.urgensi === 'urgent' ? 'URGENT' : 'NORMAL';
    
    let imgHtml = item.gambar_url 
      ? `<img src="${item.gambar_url}" alt="">` 
      : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>`;

    let btnProses = '';
    if (item.status_beli === 'belum') {
      if (window.isSuperAdmin) {
        btnProses = `<button class="btn sm primary" onclick="bukaModalBeli('${item.id}', ${item.qty})">Proses Beli</button>`;
      } else {
        btnProses = `<span style="font-size:12px; color:var(--warn); font-weight:600;">Belum Dibeli</span>`;
      }
    } else {
      btnProses = `<span style="font-size:12px; color:var(--good); font-weight:600;">Selesai Dibeli (Qty: ${item.qty_beli || item.qty})</span>`;
    }

    return `
      <li class="item-card">
        <div class="img-box">${imgHtml}</div>
        <div>
          <div class="irow">
            <span class="tag">${item.outlet}</span>
            <span class="tag" style="color: ${badgeColor}; border-color: ${badgeColor};">${badgeText}</span>
            <span style="color: ${statusColor}; font-weight: 600; font-size: 13px;">${statusText}</span>
          </div>
          <h3 style="margin-bottom: 4px;">${item.nama_barang} (${item.qty}x)</h3>
          <p style="font-size: 13px; color: var(--muted); margin-bottom: 12px;">
            ${item.merk_barang ? `Merk: ${item.merk_barang}<br>` : ''}
            ${item.deskripsi_keperluan || 'Tidak ada deskripsi keperluan.'}
          </p>
          <div style="display:flex; gap: 8px;">${btnProses}</div>
        </div>
      </li>
    `;
  }).join('');
}

function bukaModalBeli(id, qty) {
  currentPengajuanId = id;
  currentPengajuanQty = qty;
  document.getElementById('qty-diminta').textContent = qty;
  document.getElementById('input-qty-beli').value = qty; 
  document.getElementById('modal-beli').setAttribute('aria-hidden', 'false');
}

async function simpanPembelian() {
  const qtyBeli = parseInt(document.getElementById('input-qty-beli').value);
  
  if (qtyBeli < 1) {
    alert('QTY minimal 1');
    return;
  }

  try {
    const { error } = await supabaseClient
      .from('pengajuan_barang')
      .update({ 
        status_beli: 'sudah',
        qty_beli: qtyBeli 
      })
      .eq('id', currentPengajuanId);

    if (error) throw error;
    
    document.getElementById('modal-beli').setAttribute('aria-hidden', 'true');
    alert('Konfirmasi pembelian berhasil!');

    if (typeof window.catatLog === 'function') {
      window.catatLog('Super Admin', 'Konfirmasi Pembelian', `QTY dibeli: ${qtyBeli}`);
    }
    
    renderDaftarBarang();
    renderDashboardPB();
  } catch (err) {
    alert('Gagal simpan: ' + err.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('q-barang');
  if(searchInput) {
    searchInput.addEventListener('input', (e) => {
      filterBarang.q = e.target.value;
      renderDaftarBarang();
    });
  }

  const fOutlet = document.getElementById('filter-outlet-barang');
  if(fOutlet) {
    fOutlet.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-outlet]');
      if(!btn) return;
      filterBarang.outlet = btn.dataset.outlet;
      renderDaftarBarang();
    });
  }

  const fStatus = document.getElementById('filter-status-barang');
  if(fStatus) {
    fStatus.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-status]');
      if(!btn) return;
      filterBarang.status = btn.dataset.status;
      Array.from(fStatus.children).forEach(c => c.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', 'true');
      renderDaftarBarang();
    });
  }
});