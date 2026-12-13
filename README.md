# Peercheck

![Stack](https://img.shields.io/badge/Stack-Vanilla%20JS%20%7C%20HTML5%20%7C%20CSS3-15803d?style=flat-square)
![Mode](https://img.shields.io/badge/Runtime-Client--Side-000000?style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-15803d?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-15803d?style=flat-square)

Peercheck adalah aplikasi web open-source hasil penerapan mata kuliah Big Data Mining untuk mendeteksi kemiripan teks dan melakukan deduplikasi banyak dokumen sekaligus. Seluruh proses berjalan secara client-side langsung di browser tanpa mengirim data ke server eksternal.

## Fitur Utama

- Seluruh pemrosesan data dilakukan secara lokal di browser sehingga keamanan data terjamin.
- Mendukung upload banyak format file sekaligus: `.txt`, `.csv`, `.pdf`, dan `.docx`.
- Pengaturan parameter algoritma langsung dari UI, meliputi ukuran k-Shingle, mode tokenisasi, jumlah hash MinHash, dan threshold kemiripan.
- Tabel hasil perbandingan antardokumen yang menampilkan skor Jaccard Similarity, estimasi MinHash, jumlah kalimat sama, serta jumlah irisan shingle.
- Deteksi kalimat sama dengan filter minimal 4 kata serta fuzzy matching berbasis character 3 gram Jaccard untuk menangkap perbedaan ketik atau typo.
- Panel hasil pencocokan untuk menelusuri daftar kalimat sama, memfilter shingle yang beririsan, serta menampilkan preview potongan konteks dokumen yang disorot pada bagian teks yang mirip.
- Ekspor hasil analisis ke format CSV.

## Cara Kerja Algoritma

Peercheck menjalankan deteksi kemiripan dokumen melalui empat tahap berurutan.

### 1. Text Preprocessing

Teks mentah dari setiap dokumen dinormalisasi melalui case folding ke huruf kecil, penghapusan tanda baca dengan mempertahankan huruf dan angka Unicode, serta penyatuan spasi berlebih menjadi satu spasi tunggal.

### 2. k-Shingling

Teks yang telah dinormalisasi dipecah menjadi himpunan potongan berurutan sepanjang `k` token:

- Pada mode Per Kata, teks dipecah menjadi daftar kata lalu digeser per jendela berukuran `k` kata.
- Pada mode Per Karakter, teks digeser per jendela berukuran `k` karakter.

Penggunaan `Set` memastikan setiap shingle unik hanya dihitung satu kali per dokumen.

### 3. MinHash Signature

Himpunan shingle pada setiap dokumen dipetakan menjadi vektor signature atau fingerprint berdimensi tetap sepanjang `n` sesuai jumlah fungsi hash. Peercheck menggunakan fungsi hash deterministik MurmurHash3 32-bit dengan `n` variasi seed yang dibangkitkan oleh generator SplitMix32. Untuk setiap posisi `i` pada vektor signature, nilai yang disimpan adalah nilai hash minimum dari seluruh shingle dokumen tersebut menggunakan seed ke-`i`.

### 4. Locality-Sensitive Hashing dan Jaccard Similarity

Untuk menghindari perbandingan menyeluruh sebesar O(N²) pada jumlah dokumen yang besar, matriks signature dibagi menjadi `b` bands dengan masing-masing `r` rows sehingga `b × r ≤ n`. Nilai `b` dan `r` dihitung otomatis mendekati titik belok kurva S pada `t ≈ (1 / b)^(1 / r)` sesuai threshold yang dipilih user.

Dokumen yang menghasilkan kunci band identik pada minimal satu band dimasukkan ke dalam bucket yang sama sebagai pasangan kandidat. Pada setiap pasangan kandidat tersebut, Peercheck menghitung nilai Jaccard Similarity eksak:

```
J(A, B) = |A ∩ B| / |A ∪ B|
```

Pasangan dengan nilai Jaccard Similarity di atas atau sama dengan threshold ditampilkan pada tabel hasil beserta daftar shingle yang beririsan.

## Cara Menjalankan Secara Lokal

Karena aplikasi menggunakan ES6 Modules, file `index.html` perlu disajikan melalui server HTTP lokal agar tidak terblokir kebijakan CORS browser.

1. Clone repositori ini atau download kode sumbernya, lalu masuk ke directory project:
   ```bash
   cd peer-check
   ```
2. Jalankan server HTTP static menggunakan salah satu perintah berikut:
   ```bash
   npx serve .
   ```
   atau menggunakan Python:
   ```bash
   python -m http.server 8080
   ```
3. Buka URL yang ditampilkan di browser, misalnya `http://localhost:8080`.
4. Untuk menjalankan unit test algoritma inti, pastikan menggunakan Node.js ver. 20 ke atas, kemudian jalankan:
   ```bash
   npm test
   ```

## Lisensi

Project ini dirilis di bawah lisensi [MIT](LICENSE).
