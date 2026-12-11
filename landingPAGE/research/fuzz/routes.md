# Peta halaman Fuzz dan model kandungan FNDR

Semakan pada 11 Disember 2026 (Malaysia) meliputi semua 11 URL dalam sitemap. Setiap URL diperiksa melalui permintaan GET, termasuk pautan, seksyen, medan borang dan metadata imej dalam HTML awam. Sepuluh URL memberi HTTP 200. Laluan ralat yang disenaraikan memberi HTTP 404. [Sitemap Fuzz](https://fuzz.framer.website/sitemap.xml)

## Laluan dan tugas pelawat

| Laluan | Kandungan mengikut turutan dalam HTML | Tindakan pelawat |
| --- | --- | --- |
| [Home](https://fuzz.framer.website/) | Hero → penerangan studio → empat projek pilihan → empat servis → tiga angka → satu testimoni → lima soalan lazim → footer | CTA utama membuka Contact. CTA kedua membuka Studio. Setiap kad projek menuju halaman butiran dan pautan koleksi membuka Work. |
| [Work](https://fuzz.framer.website/work) | Tajuk dan pengenalan → enam kad projek. Setiap kad memaparkan imej, nama, kategori, tahun dan ringkasan | Pilih kad untuk membaca kajian kes. |
| [Studio](https://fuzz.framer.website/studio) | Pengenalan bersama ilustrasi → tiga prinsip kerja → empat servis bernombor → empat peringkat proses | Kenali orang dan proses sebelum menghubungi studio melalui navigasi atau CTA footer. |
| [Contact](https://fuzz.framer.website/contact) | Pengenalan, e-mel dan waktu operasi → borang dengan nama, e-mel, syarikat, bajet dan mesej | Nama dan e-mel mempunyai atribut wajib. Bajet menawarkan tiga julat dalam dolar. Semakan ini tidak menghantar borang. |
| [404](https://fuzz.framer.website/404) | Tajuk ralat, penerangan ringkas, pautan pulang → navigasi dan footer | Kembali ke Home. |

Semua halaman mempunyai markup navigasi desktop, tablet dan telefon, serta footer dengan pautan halaman, CTA ke Contact, e-mel dan pautan sosial. Ketiga-tiga pautan sosial menghala ke laman utama platform. E-mel ialah alamat templat. Untuk FNDR, gunakan hanya saluran dan destinasi yang memang tersedia.

## Enam halaman projek

Semua halaman projek mengandungi navigasi kembali ke Work, kategori, tahun, tajuk, ringkasan, visual, klien, servis dan naratif tiga bahagian (masalah, hasil kerja, kesan). Lima halaman pertama memaut projek seterusnya. Halaman terakhir menawarkan pautan pulang ke Work. Empat projek pertama dipaparkan pada Home.

| Projek | Kategori dan tahun | Kandungan visual berdasarkan teks alternatif imej | Seterusnya |
| --- | --- | --- | --- |
| [Moonbake](https://fuzz.framer.website/work/moonbake) | Packaging · 2026 | Beg dan kotak pastri dengan logo bulan sabit | Pebble |
| [Pebble](https://fuzz.framer.website/work/pebble) | Digital · 2026 | Aplikasi mudah alih dan kad bank hijau pudina | Fizzwell |
| [Fizzwell](https://fuzz.framer.website/work/fizzwell) | Packaging · 2025 | Tiga tin minuman dengan variasi perisa | Loop Cycles |
| [Loop Cycles](https://fuzz.framer.website/work/loop-cycles) | Identity · 2025 | Beg, pelekat dan poster biru-jingga | Kiko |
| [Kiko](https://fuzz.framer.website/work/kiko) | Characters · 2025 | Maskot mainan, kotak hadiah dan beg | Saltwater Radio |
| [Saltwater Radio](https://fuzz.framer.website/work/saltwater-radio) | Editorial · 2024 | Ilustrasi kulit podcast, piring hitam dan fon kepala | Indeks Work |

## Aset dan pemetaan kepada FNDR

Keenam-enam imej projek pada indeks mempunyai atribut lebar 1200 dan tinggi 896, nisbah 75:56. Ilustrasi studio menggunakan dimensi yang sama. Dua imej bersama mempunyai atribut 1998 × 893 dan teks alternatif kosong. Dimensi atribut memberi nisbah sumber. Saiz kad pada skrin bergantung pada viewport. [Indeks projek](https://fuzz.framer.website/work) · [Studio](https://fuzz.framer.website/studio)

Untuk landing FNDR, model kad yang boleh dipakai semula terdiri daripada tajuk, kategori, ringkasan, imej dengan teks alternatif dan destinasi sebenar. Tambah tahun hanya apabila ia menjelaskan konteks. Struktur tiga bahagian pada halaman projek juga sesuai untuk demo FNDR yang mempunyai masalah, langkah penggunaan dan hasil yang boleh ditunjukkan. Angka prestasi, testimoni, lokasi dan janji masa respons Fuzz ialah kandungan rujukan dan memerlukan bukti tersendiri untuk FNDR.

Sitemap dan HTML menerangkan laluan yang diterbitkan. Kejayaan penghantaran borang, penerima sebenar mesej, destinasi selepas penghantaran dan kandungan CMS yang belum diterbitkan berada di luar bukti ini.
