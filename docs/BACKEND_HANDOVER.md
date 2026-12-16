# Handover frontend Pickarya — setelah Revisi 14

## Status

Frontend buyer/artist telah diuji manual oleh frontend developer dalam preview. Jalur bypass admin dihapus. Admin asli tetap menggunakan `/admin`, `/admin/dashboard`, `POST /api/admin/login`, `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/confirm-payment`. Backend **belum** dianggap siap produksi. Tidak ada file backend yang diubah pada cleanup ini.

## Prioritas integrasi

| Prioritas | Fitur | Hal yang perlu diselesaikan / diverifikasi |
|---|---|---|
| P0 | Admin dan pembayaran | Ganti token admin statis dan kredensial fallback hardcoded pada `routes/admin.js` dengan autentikasi server yang aman, token berumur, dan authorization role. Batasi CORS pada origin yang diperlukan, hilangkan log data pribadi. Validasi bukti pembayaran, versi bukti, status dan kepemilikan di server. Pastikan upload proof menghasilkan `buyer_confirmed_payment`, hanya admin dapat mengubah menjadi `paid_confirmed`. Uji GET setelah konfirmasi untuk buyer/artist. |
| P0 | Penyimpanan dan API | Isi env privat, MongoDB, server URL; jangan deploy tanpa URL API (frontend masih punya fallback lokal). Pisahkan data dummy browser dari akun nyata. Review seluruh endpoint untuk otorisasi dan state transition; jangan percaya nominal/ID/status dari client. |
| P0 | Perubahan backend lokal | Snapshot ZIP menunjukkan perubahan substantif belum di-commit pada `models/Artist.js`, `models/Order.js`, `routes/admin.js`, `routes/auth.js`, `routes/orders.js`, `server.js`, serta empat file baru `routes/cart.js`, `routes/projectProgress.js`, `routes/proofFile.js`, `routes/reviews.js`. Frontend bergantung pada beberapa endpoint tersebut. Jangan buang; review dan integrasikan dalam commit backend terpisah. Perbandingan berdasarkan ref origin/main lokal, bukan remote live. |
| P1 | Username/WhatsApp | Unik case-insensitive antar akun dan validasi server; update tampilan akun dengan ID stabil. `VITE_ENABLE_USERNAME_EDIT=true` hanya setelah API siap. Normalisasi nomor WA +62; email read-only. |
| P1 | Cart & brief | Satu pesanan = satu produk dari satu artist, kuantitas dapat >1. Keranjang per buyer, CRUD, lampiran dan validasi jenis/ukuran/akses. Deadline `requestedDeadline` tersimpan dari brief hingga order. |
| P1 | Penawaran dan penolakan | `offeredDeadline`, `artistNote` opsional, `rejectionReason` wajib; buyer setuju melalui pembayaran atau membatalkan. Field saat ini preview-only. Simpan deadline sebagai tanggal kalender, bukan timestamp ambigu. |
| P1 | Ketersediaan artist | `acceptingOrders` per artist; persist DB, default yang disepakati, blok order baru saat off (termasuk cart), jangan blok pesanan yang sudah diajukan. `publishedAt` untuk urutan katalog. |
| P1 | Review publik | Rating wajib 1–5, komentar/foto opsional, satu ulasan per order completed, satu balasan artist. API privat saat ini ada pada snapshot backend lokal; publik summary/list belum tersedia. Implementasikan endpoint publik tanpa email/WA/bank; gunakan agregat yang sama untuk katalog, detail, dashboard, sorting rating. |
| P1 | Revisi | Satu kali revisi, deskripsi wajib; lampiran opsional maksimal 3 file, 5 MB per file, JPG/JPEG/PNG/PDF/DOC/DOCX/PPT/PPTX. File terkunci setelah dikirim. API asli masih menggunakan link; perlu storage, download authorized, validasi. |
| P1 | Timestamp | `createdAt`, `acceptedAt`, `paymentConfirmedAt`, `processedAt`, `resultUploadedAt`, `revisionRequestedAt`, `revisionUploadedAt`, `completedAt`, `cancelledAt`, `rejectedAt` dari waktu server. Format ISO, data lama tanpa tanggal jangan direkayasa. |
| P1 | Level artist | Verifikasi bukti pengalaman pendaftaran, hitung progres pesanan selesai tanpa duplikat; audit mekanisme level dan akses admin. |
| P2 | Portofolio | Durasi tidak ditampilkan lagi di UI; payload lama masih bisa dipertahankan untuk kompatibilitas sampai backend disesuaikan. Kategori, produk, harga dan cover tetap. |
| P2 | Customer service | Konfirmasi link WA dan tutorial pada `src/shared/constants/support.js`. Lupa password saat ini kontak admin, bukan reset otomatis. |

## Catatan teknis

- `src/shared/utils/orderTerms.js`: `previewTerms` sengaja hanya aktif dalam preview. Jangan sekadar ubah flag menjadi true di production: wiring payload, validasi server, dan persistensi harus siap dulu.
- `src/features/reviews/reviewStore.js`: menggunakan IndexedDB di preview; jalur API terpisah. Jangan kirim data ulasan lokal sebagai transaksi asli.
- `src/features/orders/utils/paymentProof.js`: endpoint proof-file digunakan oleh frontend API. Uji POST/PUT/download dengan otorisasi dan pergantian versi bukti.
- `App.jsx` memuat orders saat role/halaman berubah, bukan realtime. Uji perpindahan halaman/refresh setelah verifikasi admin; sinkronisasi realtime opsional.
- Aset QR yang dirender `OrderDetailPage.jsx` saat ini bernama `qris-urchoco.jpg`; ada juga `qris-pickarya.jpeg`. Konfirmasi merchant/QRIS yang benar sebelum produksi. Tidak mengganti atau menghapus aset pembayaran pada cleanup ini.
- Preview tidak bisa menyelesaikan transaksi baru setelah bukti dikirim; itu disengaja setelah bypass dihapus. Review yang sudah tersimpan lokal tetap bisa dicek. Gunakan backend testing/staging untuk end-to-end.

## Acceptance test bersama

1. Buat akun, update profil, upload portofolio, cari/filter artist, pilih produk dan deadline; tes artist off/on.
2. Buyer ajukan brief; artist tolak dengan alasan atau terima dan ajukan harga/deadline. Buyer setuju atau batal.
3. Upload bukti dummy di staging; admin buka bukti, konfirmasi versi terbaru; buyer/artist melihat status diproses. Pastikan buyer tidak bisa mengonfirmasi admin sendiri.
4. Artist unggah hasil, buyer revisi (lampiran) atau selesai, artist kirim revisi, buyer selesai.
5. Rating tanpa komentar, balasan artist, review publik dan agregat rating konsisten; cek mobile dan desktop.
6. Uji akses negatif: akun lain, status tidak sah, review ganda, revisi ganda, file tidak valid, transaksi artist off, token admin invalid.

Tidak ada klaim build atau integrasi backend lulus hanya berdasarkan audit statis. Jalankan build dan pengujian aktual sebelum merge/deploy.
