// js/pages/export.page.js

// ==========================================
// 1. EXPORT JOB ORDER (FULL & SELESAI)
// ==========================================
async function exportJobOrders(filterStatus = 'all') {
  if (!window.isSuperAdmin) return alert('Akses ditolak. Hanya Super Admin yang bisa export.');
  if (!window.XLSX) return alert('Library Excel belum termuat. Cek koneksi internet.');

  let query = supabaseClient.from('job_orders').select('*').order('created_at', { ascending: false });
  if (filterStatus === 'selesai') query = query.eq('status', 'selesai');

  const { data, error } = await query;
  if (error) return alert('Gagal mengambil data: ' + error.message);
  if (data.length === 0) return alert('Belum ada data tiket untuk di-export.');

  const excelData = [
    ['No', 'No Tiket', 'Tanggal Laporan', 'Outlet', 'Divisi', 'Nama Pelapor', 'Permasalahan', 'Deskripsi', 'Urgensi', 'Status', 'Nama Teknisi', 'Laporan Pengerjaan', 'Catatan Perbaikan']
  ];

  data.forEach((item, index) => {
    const tglLapor = item.tanggal_laporan ? new Date(item.tanggal_laporan).toLocaleDateString('id-ID') : '-';
    let statusTeks = item.status.replace(/_/g, ' ').toUpperCase();
    
    excelData.push([
      index + 1,
      item.nomor_tiket,
      tglLapor,
      item.outlet,
      item.divisi,
      item.nama_pelapor,
      item.permasalahan,
      item.deskripsi || '-',
      item.urgensi.toUpperCase(),
      statusTeks,
      item.nama_teknisi || '-',
      item.laporan_pengerjaan || '-',
      item.note_perbaikan || '-'
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(excelData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Job Order');

  ws['!cols'] = [
    { wch: 5 }, { wch: 20 }, { wch: 15 }, { wch: 20 }, { wch: 15 }, { wch: 20 }, 
    { wch: 30 }, { wch: 40 }, { wch: 10 }, { wch: 15 }, { wch: 20 }, { wch: 40 }, { wch: 25 }
  ];

  const suffix = filterStatus === 'selesai' ? 'Selesai' : 'Full';
  XLSX.writeFile(wb, `JobOrder_${suffix}_${new Date().toISOString().split('T')[0]}.xlsx`);
}

// ==========================================
// 2. EXPORT PENGAJUAN (BELUM SELESAI)
// ==========================================
async function exportPengajuanBelum() {
  if (!window.isSuperAdmin) return alert('Akses ditolak. Hanya Super Admin yang bisa export.');
  if (!window.XLSX) return alert('Library Excel belum termuat.');

  const { data, error } = await supabaseClient
    .from('pengajuan_barang')
    .select('*')
    .eq('status_beli', 'belum')
    .order('created_at', { ascending: false });

  if (error) return alert('Gagal mengambil data: ' + error.message);
  if (data.length === 0) return alert('Tidak ada pengajuan yang belum selesai.');

  const excelData = [
    ['No', 'Tanggal Pengajuan', 'Outlet', 'Divisi', 'Nama Barang', 'Merk', 'Deskripsi', 'Keperluan', 'QTY', 'Urgensi']
  ];

  data.forEach((item, index) => {
    const tgl = new Date(item.created_at).toLocaleDateString('id-ID');
    excelData.push([
      index + 1,
      tgl,
      item.outlet,
      item.divisi || '-',
      item.nama_barang,
      item.merk_barang || '-',
      item.deskripsi_barang || '-',
      item.deskripsi_keperluan || '-',
      item.qty,
      item.urgensi ? item.urgensi.toUpperCase() : 'NORMAL'
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(excelData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Pengajuan Belum Selesai');

  ws['!cols'] = [
    { wch: 5 }, { wch: 18 }, { wch: 20 }, { wch: 15 }, { wch: 30 }, { wch: 15 }, 
    { wch: 30 }, { wch: 40 }, { wch: 8 }, { wch: 10 }
  ];

  XLSX.writeFile(wb, `Pengajuan_BelumSelesai_${new Date().toISOString().split('T')[0]}.xlsx`);
}

// ==========================================
// 3. EXPORT PENGAJUAN (PER PERIODE)
// ==========================================
async function exportPengajuanPeriode() {
  if (!window.isSuperAdmin) return alert('Akses ditolak. Hanya Super Admin yang bisa export.');
  if (!window.XLSX) return alert('Library Excel belum termuat.');

  const startStr = prompt("Masukkan Tanggal Mulai (YYYY-MM-DD):\nContoh: 2026-12-01");
  if (!startStr) return;

  const endStr = prompt("Masukkan Tanggal Akhir (YYYY-MM-DD):\nContoh: 2026-12-31");
  if (!endStr) return;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(startStr) || !/^\d{4}-\d{2}-\d{2}$/.test(endStr)) {
    return alert("Format tanggal salah! Harus YYYY-MM-DD (Contoh: 2026-12-01).");
  }

  const startDate = `${startStr}T00:00:00.000Z`;
  const endDate = `${endStr}T23:59:59.999Z`;

  const { data, error } = await supabaseClient
    .from('pengajuan_barang')
    .select('*')
    .gte('created_at', startDate)
    .lte('created_at', endDate)
    .order('created_at', { ascending: true });

  if (error) return alert('Gagal mengambil data: ' + error.message);
  if (data.length === 0) return alert(`Tidak ada data di periode ${startStr} s/d ${endStr}`);

  const excelData = [
    ['No', 'Tanggal Pengajuan', 'Outlet', 'Divisi', 'Nama Barang', 'Merk', 'QTY', 'Urgensi', 'Status', 'QTY Aktual Dibeli']
  ];

  data.forEach((item, index) => {
    const tgl = new Date(item.created_at).toLocaleDateString('id-ID');
    excelData.push([
      index + 1,
      tgl,
      item.outlet,
      item.divisi || '-',
      item.nama_barang,
      item.merk_barang || '-',
      item.qty,
      item.urgensi ? item.urgensi.toUpperCase() : 'NORMAL',
      item.status_beli === 'sudah' ? 'SELESAI' : 'BELUM',
      item.qty_beli || '-'
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(excelData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Pengajuan Periode');

  ws['!cols'] = [
    { wch: 5 }, { wch: 18 }, { wch: 20 }, { wch: 15 }, { wch: 30 }, { wch: 15 }, 
    { wch: 8 }, { wch: 10 }, { wch: 15 }, { wch: 18 }
  ];

  XLSX.writeFile(wb, `Pengajuan_Periode_${startStr}_sd_${endStr}.xlsx`);
}

// ==========================================
// 4. EXPORT FORM SERAH TERIMA BARANG
// ==========================================
async function exportFormSerahTerima() {
  if (!window.isSuperAdmin) return alert('Akses ditolak. Hanya Super Admin yang bisa export.');
  if (!window.XLSX) return alert('Library Excel belum termuat.');

  const idPengajuan = window.currentPengajuanId;
  if (!idPengajuan) return alert('Pilih barang dulu sebelum export serah terima.');

  const { data, error } = await supabaseClient
    .from('pengajuan_barang')
    .select('*')
    .eq('id', idPengajuan)
    .single();

  if (error || !data) return alert('Gagal mengambil data barang.');

  const tglNow = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const qtyBeli = document.getElementById('input-qty-beli').value;

  const wsData = [
    ['FORM SERAH TERIMA BARANG'],
    ['Bagian Maintenance - ' + tglNow],
    [],
    ['Outlet Penerima:', data.outlet],
    ['Divisi:', data.divisi || '-'],
    [],
    ['DETAIL BARANG'],
    ['Nama Barang', 'Merk', 'QTY Diajukan', 'QTY Diterima'],
    [data.nama_barang, data.merk_barang || '-', data.qty, qtyBeli],
    [],
    ['Deskripsi/Keperluan:', data.deskripsi_keperluan || '-'],
    [],
    [],
    ['Diserahkan Oleh,', '', '', 'Diterima Oleh,'],
    [],
    [],
    [],
    ['(_________________)', '', '', '(_________________)'],
    ['Bagian GA / Maintenance', '', '', 'Pihak Outlet']
  ];

  const ws = XLSX.utils.aoa_to_sheet(wsData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Serah Terima');

  ws['!cols'] = [{ wch: 25 }, { wch: 15 }, { wch: 20 }, { wch: 25 }];

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } }, 
    { s: { r: 1, c: 0 }, e: { r: 1, c: 3 } }, 
    { s: { r: 10, c: 0 }, e: { r: 10, c: 3 } }, 
    { s: { r: 18, c: 0 }, e: { r: 18, c: 0 } }, 
    { s: { r: 18, c: 3 }, e: { r: 18, c: 3 } }, 
  ];

  XLSX.writeFile(wb, `SerahTerima_${data.nama_barang.replace(/\s+/g, '_')}_${data.outlet}.xlsx`);
}