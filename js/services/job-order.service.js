// js/services/job-order.service.js

let allTiketData = [];
let filterTiket = { outlet: 'all', status: 'all', q: '' };

function formatStatus(str) {
  if (!str) return '-';
  return str.replace(/_/g, ' ').toUpperCase();
}

// Fungsi ngecek apakah udah lewat 3 hari dari tanggal laporan
function isLewat3Hari(tanggalLaporan, status) {
  if (status === 'selesai' || status === 'menunggu_vendor' || status === 'menunggu_barang') return false;
  if (!tanggalLaporan) return false;
  
  const tglLapor = new Date(tanggalLaporan);
  const tglSekarang = new Date();
  const diffTime = Math.abs(tglSekarang - tglLapor);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays > 3;
}

async function createJobOrder(payload) {
  try {
    const { data, error } = await supabaseClient.from('job_orders').insert([payload]).select(); 
    if (error) throw error;
    if (typeof window.catatLog === 'function') {
      window.catatLog(payload.nama_pelapor || 'Pelapor', 'Membuat Laporan (JO)', `Tiket: ${data[0].nomor_tiket} - ${payload.permasalahan}`);
    }
    return { success: true, data: data[0] };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

async function getJobOrders() {
  try {
    const { data, error } = await supabaseClient.from('job_orders').select('*').order('created_at', { ascending: false }); 
    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

async function renderDashboardJO() {
  const list = document.getElementById('list-jo');
  // Skeleton Loading
  list.innerHTML = `
    <li style="border:0; padding: 20px;">
      <div class="skeleton" style="width: 60%;"></div>
      <div class="skeleton" style="width: 40%;"></div>
    </li>
    <li style="border:0; padding: 20px;">
      <div class="skeleton" style="width: 80%;"></div>
      <div class="skeleton" style="width: 50%;"></div>
    </li>
  `;

  const res = await getJobOrders();
  if (!res.success) return;

  const data = res.data;
  const activeData = data.filter(d => d.status !== 'selesai');

  document.getElementById('stat-total-jo').textContent = activeData.length;
  document.getElementById('stat-urgent-jo').textContent = activeData.filter(d => d.urgensi === 'urgent').length;
  document.getElementById('stat-pending-jo').textContent = activeData.filter(d => d.status === 'pending').length;
  document.getElementById('stat-selesai-jo').textContent = data.filter(d => d.status === 'selesai').length;

  if (data.length === 0) {
    list.innerHTML = `<li style="border:0; justify-content:center; color:var(--muted); padding: 20px;">Belum ada tiket.</li>`;
  } else {
    list.innerHTML = data.slice(0, 5).map(item => {
      let badgeColor = item.urgensi === 'urgent' ? 'var(--bad)' : 'var(--muted)';
      let statusColor = item.status === 'selesai' ? 'var(--good)' : (item.status === 'pending' ? 'var(--warn)' : 'var(--muted)');
      let warningLabel = isLewat3Hari(item.tanggal_laporan, item.status) ? `<span style="color:var(--bad); font-size:10px; font-weight:700; margin-left:8px;">⚠️ LEBIH 3 HARI</span>` : '';
      
      return `
        <li>
          <div>
            <b>${item.nomor_tiket}</b> ${warningLabel}<br>
            <span style="font-size: 13px; color: var(--muted);">${item.permasalahan} - ${item.outlet}</span>
          </div>
          <div style="text-align: right;">
            <span style="color: ${badgeColor}; font-size: 11px; font-weight: 700; text-transform: uppercase;">${item.urgensi}</span><br>
            <span style="color: ${statusColor}; font-weight: 600; font-size: 13px;">${formatStatus(item.status)}</span>
          </div>
        </li>
      `;
    }).join('');
  }

  const listUrgent = data.filter(d => d.urgensi === 'urgent' && d.status !== 'selesai');
  const listNormal = data.filter(d => d.urgensi === 'normal' && d.status !== 'selesai');
  document.getElementById('info-urgent').innerHTML = listUrgent.length ? listUrgent.map(item => `<li style="margin-bottom: 6px;"><b style="font-family:var(--f-mono);">${item.nomor_tiket}</b><br><span style="font-size: 13px; color: var(--muted);">${item.permasalahan}</span></li>`).join('') : `<li style="color:var(--muted); font-weight:400; list-style:none; margin-left:-20px;">Tidak ada antrean</li>`;
  document.getElementById('info-normal').innerHTML = listNormal.length ? listNormal.map(item => `<li style="margin-bottom: 6px;"><b style="font-family:var(--f-mono);">${item.nomor_tiket}</b><br><span style="font-size: 13px; color: var(--muted);">${item.permasalahan}</span></li>`).join('') : `<li style="color:var(--muted); font-weight:400; list-style:none; margin-left:-20px;">Tidak ada antrean</li>`;
}

async function renderDaftarTiket() {
  const container = document.getElementById('list-daftar-tiket');
  // Skeleton Loading
  container.innerHTML = `
    <li class="item-card" style="display:block; grid-column:1/-1;">
      <div class="skeleton" style="width: 80%;"></div>
      <div class="skeleton" style="width: 60%;"></div>
    </li>
    <li class="item-card" style="display:block; grid-column:1/-1;">
      <div class="skeleton" style="width: 70%;"></div>
      <div class="skeleton" style="width: 50%;"></div>
    </li>
  `;

  const res = await getJobOrders();
  if (!res.success) return;
  
  allTiketData = res.data;

  const fOutlet = document.getElementById('filter-outlet-tiket');
  if (fOutlet) {
    let htmlFilter = `<button class="chip-b" data-outlet="all" aria-pressed="${filterTiket.outlet === 'all'}">Semua Outlet</button>`;
    if (typeof OUTLETS !== 'undefined') {
      OUTLETS.forEach(o => {
        htmlFilter += `<button class="chip-b" data-outlet="${o}" aria-pressed="${filterTiket.outlet === o}">${o}</button>`;
      });
    }
    fOutlet.innerHTML = htmlFilter;
  }

  let filtered = allTiketData.filter(item => {
    if (filterTiket.outlet !== 'all' && item.outlet !== filterTiket.outlet) return false;
    if (filterTiket.status !== 'all' && item.status !== filterTiket.status) return false;
    if (filterTiket.q) {
      const q = filterTiket.q.toLowerCase();
      const hay = `${item.nomor_tiket} ${item.permasalahan} ${item.outlet}`.toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<li style="color:var(--muted); grid-column:1/-1; text-align:center; padding:20px;">Tidak ada tiket yang cocok.</li>`;
    return;
  }

  container.innerHTML = filtered.map(item => {
    let statusColor = item.status === 'selesai' ? 'var(--good)' : (item.status === 'pending' ? 'var(--warn)' : 'var(--muted)');
    let badgeColor = item.urgensi === 'urgent' ? 'var(--bad)' : 'var(--muted)';
    let isWarning = isLewat3Hari(item.tanggal_laporan, item.status);
    let cardClass = isWarning ? 'item-card warning' : 'item-card';
    
    let imgHtml = item.foto_url ? `<img src="${item.foto_url}" alt="">` : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>`;

    let btnProses = '';
    if (item.status === 'pending') {
       btnProses = `<button class="btn sm primary" onclick="bukaPinModal('${item.id}', '${item.nomor_tiket}')">Proses</button>`;
    } else {
       btnProses = `<button class="btn sm" onclick="bukaInfoWO('${item.id}')">Informasi Pengerjaan</button>`;
    }

    let warningLabel = isWarning ? `<span class="tag" style="color:var(--bad); border-color:var(--bad); background:rgba(238,93,80,0.1);">⚠️ LEBIH 3 HARI</span>` : '';

    return `
      <li class="${cardClass}">
        <div class="img-box">${imgHtml}</div>
        <div>
          <div class="irow">
            <span class="tag">${item.nomor_tiket}</span>
            <span class="tag" style="color: ${badgeColor}; border-color: ${badgeColor};">${item.urgensi.toUpperCase()}</span>
            <span style="color: ${statusColor}; font-weight: 600; font-size: 13px;">${formatStatus(item.status)}</span>
            ${warningLabel}
          </div>
          <h3 style="margin-bottom: 4px;">${item.permasalahan}</h3>
          <p style="font-size: 13px; color: var(--muted); margin-bottom: 12px;">
            ${item.outlet} - ${item.divisi}<br>
            ${item.deskripsi}
          </p>
          <div style="display:flex; gap: 8px;">${btnProses}</div>
        </div>
      </li>
    `;
  }).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  const searchTiket = document.getElementById('q-tiket');
  if(searchTiket) searchTiket.addEventListener('input', (e) => { filterTiket.q = e.target.value; renderDaftarTiket(); });

  const fOutletTiket = document.getElementById('filter-outlet-tiket');
  if(fOutletTiket) {
    fOutletTiket.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-outlet]');
      if(!btn) return;
      filterTiket.outlet = btn.dataset.outlet;
      renderDaftarTiket();
    });
  }

  const fStatusTiket = document.getElementById('filter-status-tiket');
  if(fStatusTiket) {
    fStatusTiket.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-status]');
      if(!btn) return;
      filterTiket.status = btn.dataset.status;
      Array.from(fStatusTiket.children).forEach(c => c.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', 'true');
      renderDaftarTiket();
    });
  }
});