// js/pages/super-admin.page.js

async function renderPins() {
  const container = document.getElementById('list-pins');
  if (!container) return;

  const { data, error } = await supabaseClient
    .from('pins')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    container.innerHTML = `<li style="color: var(--bad);">Gagal memuat PIN: ${error.message}</li>`;
    return;
  }

  if (data.length === 0) {
    container.innerHTML = `<li style="color: var(--muted); text-align: center;">Belum ada PIN terdaftar.</li>`;
    return;
  }

  container.innerHTML = data.map(pin => `
    <li style="display: flex; justify-content: space-between; align-items: center;">
      <div>
        <b>${pin.assigned_to}</b><br>
        <span style="font-family: var(--f-mono); font-size: 14px; color: var(--accent); font-weight: 600;">${pin.pin_code}</span>
        <br>
        <span style="font-size: 12px; color: ${pin.is_active ? 'var(--good)' : 'var(--bad)'};">
          ${pin.is_active ? 'Aktif' : 'Nonaktif'}
        </span>
      </div>
      <button class="btn sm" style="color: var(--bad); border-color: var(--bad);" onclick="hapusPin('${pin.id}')">Hapus</button>
    </li>
  `).join('');
}

// FUNGSI BARU: Render Pengaturan WA
async function renderWASettings() {
  const { data, error } = await supabaseClient.from('wa_settings').select('*').limit(1).single();
  
  if (data) {
    document.getElementById('wa-nama').value = data.nama_penerima || '';
    document.getElementById('wa-nomor').value = data.nomor_wa || '';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Logic Form PIN
  const formPin = document.getElementById('form-pin');
  if (formPin) {
    formPin.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nama = document.getElementById('pin-nama').value;
      const kode = document.getElementById('pin-kode').value;

      const { error } = await supabaseClient
        .from('pins')
        .insert([{ assigned_to: nama, pin_code: kode, role: 'teknisi', is_active: true }]);

      if (error) {
        alert('Gagal menambah PIN: ' + error.message);
      } else {
        alert('PIN berhasil ditambahkan!');
        formPin.reset();
        renderPins();
        if (typeof window.catatLog === 'function') window.catatLog('Super Admin', 'Menambah PIN', `PIN baru untuk ${nama}`);
      }
    });
  }

  // Logic Form WA
  const formWA = document.getElementById('form-wa');
  if (formWA) {
    formWA.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nama = document.getElementById('wa-nama').value;
      const nomor = document.getElementById('wa-nomor').value;

      // Cek dulu apakah tabelnya udah ada isinya
      const { data: existing } = await supabaseClient.from('wa_settings').select('id').limit(1).single();

      let error;
      if (existing) {
        // Update
        const res = await supabaseClient.from('wa_settings').update({ nama_penerima: nama, nomor_wa: nomor }).eq('id', existing.id);
        error = res.error;
      } else {
        // Insert
        const res = await supabaseClient.from('wa_settings').insert([{ nama_penerima: nama, nomor_wa: nomor }]);
        error = res.error;
      }

      if (error) {
        alert('Gagal menyimpan: ' + error.message);
      } else {
        alert('Pengaturan WA berhasil disimpan!');
        if (typeof window.catatLog === 'function') window.catatLog('Super Admin', 'Mengubah Setting WA', `Nomor: ${nomor}`);
      }
    });
  }
});

async function hapusPin(id) {
  if (!confirm('Yakin mau hapus PIN ini?')) return;
  
  const { error } = await supabaseClient.from('pins').delete().eq('id', id);
  if (error) {
    alert('Gagal hapus: ' + error.message);
  } else {
    renderPins();
    if (typeof window.catatLog === 'function') window.catatLog('Super Admin', 'Menghapus PIN', `ID PIN: ${id}`);
  }
}

async function renderLogs() {
  const container = document.getElementById('list-logs');
  if (!container) return;

  const { data, error } = await supabaseClient
    .from('activity_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    container.innerHTML = `<li style="color: var(--bad);">Gagal memuat log: ${error.message}</li>`;
    return;
  }

  if (data.length === 0) {
    container.innerHTML = `<li style="color: var(--muted); text-align: center;">Belum ada aktivitas.</li>`;
    return;
  }

  container.innerHTML = data.map(log => {
    const tgl = new Date(log.created_at).toLocaleString('id-ID');
    return `
      <li>
        <div>
          <b style="font-size: 13px;">${log.user_name || 'System'}</b><br>
          <span style="font-size: 12px; color: var(--ink);">${log.action}</span><br>
          <span style="font-size: 11px; color: var(--muted);">${log.details || ''}</span>
        </div>
        <span style="font-size: 11px; color: var(--muted); white-space: nowrap;">${tgl}</span>
      </li>
    `;
  }).join('');
}

window.catatLog = async function(user, action, details) {
  try {
    await supabaseClient.from('activity_logs').insert([{
      user_name: user,
      action: action,
      details: details
    }]);
    if (typeof renderLogs === 'function') renderLogs();
  } catch(e) {
    console.log("Gagal nyatet log:", e);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const tabs = document.querySelectorAll('.nav-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      if (tab.getAttribute('data-target') === 'tab-super-admin') {
        renderPins();
        renderLogs();
        renderWASettings(); // Panggil fungsi render WA
      }
    });
  });
});