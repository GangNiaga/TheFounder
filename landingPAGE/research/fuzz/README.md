# Fuzz → FNDR · Spesifikasi landing page

Kajian pada 11 Disember 2026 untuk studio reka bentuk FNDR dalam [landing page sedia ada](../../index.html). Struktur yang paling berkesan untuk dipinjam ialah hero berasaskan maskot, ritma seksyen dan kad projek yang mendahulukan visual. FNDR sudah mempunyai bahan untuk ketiga-tiganya. [Rujukan Fuzz](https://fuzz.framer.website/)

## Layout yang diukur dalam Chrome

| Ukuran CSS px | Desktop 1440 × 900 | Tablet 1024 × 768 | Telefon 390 × 844 |
|---|---:|---:|---:|
| Tinggi hero | 900 | 972 | 844 |
| Tinggi navigasi | 100 | 100 | 84 |
| Gutter kiri/kanan | 44 | 32 | 20 |
| Padding atas/bawah seksyen biasa | 128 | 96 | 72 |
| Saiz H1 / H2 / H3 | 108 / 88 / 36 | 96 / 68 / 30 | 74 / 52 / 26 |
| Imej kad pertama | 649 × 484 | 461 × 344 | 350 × 261 |
| Lajur portfolio | 2 | 2 | 1 |

CSS halaman menunjukkan pertukaran varian pada 810px dan 1200px. Hero desktop mempunyai headline di bawah kiri, maskot di tengah dan pengenalan bersama CTA di bawah kanan. Pada telefon, media berada sebelum headline. Kotak media selebar 752px pada viewport 390px menghasilkan crop berpusat, manakala teks kekal dalam gutter 20px. Pada tablet, kandungan hero melebihi satu skrin. Benarkan tinggi kandungan berkembang dalam implementasi FNDR. [Desktop](desktop.json) · [Tablet](tablet.json) · [Telefon](phone390.json) · [Semakan tambahan 500px](mobile.json)

## Sistem visual

Fuzz menggunakan merah utama #CF090D untuk navigasi dan blok angka, merah gelap #A80408 untuk pernyataan studio dan testimoni, dakwat #1C0707 untuk portfolio dan footer, serta krim #FFF3EA untuk servis dan FAQ. Headline menggunakan TG - Neighbor Regular, huruf besar dan leading yang rapat. Pada desktop, H1 108px mempunyai line-height 97.2px. Inter digunakan untuk teks sokongan dan label. Pada tablet, antara gaya yang direkod ialah body 16px/23.2px dan label uppercase 13px dengan tracking 0.78px. [Ukuran desktop](desktop.json) · [Font dan sumber dimuatkan](resources.json)

## Pemetaan komponen

| Turutan Fuzz | Fungsi visual | Keputusan reka bentuk untuk FNDR |
|---|---|---|
| Navigasi dan hero | Wordmark kiri, navigasi tengah, CTA kanan. Maskot memenuhi ruang antara dua blok teks. | Gunakan wordmark dan maskot clay FNDR. Letakkan headline pada kiri dan CTA brief pada kanan untuk desktop. Suluh bentuk maskot dengan kontras ink/paper/lime sedia ada. |
| Statement | Headline studio besar memberi jeda selepas hero. | Gunakan positioning studio untuk founder-led brands dan anchor Studio. |
| Selected work | Empat kad dengan imej landskap, nama, kategori dan ringkasan. | Papar Rill, Fieldwork, Odd Hours dan Ember di bawah label “Studio concepts”. Kekalkan butiran yang boleh dibuka pada kad. |
| Services dan jalur tipografi | Empat baris bernombor, diikuti jalur label servis. | Gunakan Brand identity, Packaging, Websites dan Characters & motion. Jika jalur bergerak digunakan, beri versi statik untuk reduced motion. |
| Stats dan testimonial | Blok skala besar memberi penekanan selepas servis. | Langkau kedua-duanya sehingga FNDR mempunyai angka atau petikan yang boleh diterbitkan. Teruskan ke FAQ. |
| FAQ | Lima baris soalan dengan jawapan tersembunyi. | Gunakan tiga soalan sebenar FNDR dan disclosure native yang boleh dikendalikan dengan papan kekunci. |
| Footer dan CTA | Ulangan tindakan utama bersama pautan destinasi. | Halakan CTA ke #contact. Nyatakan hasil sebenar tindakan, iaitu memuat turun brief .txt pada peranti pengguna. |

## Interaksi dan media

- Menu telefon pada 390px bertukar daripada “Open menu” kepada “Close menu” selepas ditekan. Panel memaparkan Work, Studio dan Contact. Tekanan kedua mengembalikan keadaan tertutup.
- Klik pada soalan FAQ pertama mendedahkan jawapan di bawah tajuk. Tinggi keseluruhan halaman bergantung pada keadaan disclosure.
- Sound bermula dalam keadaan off. Klik menukar butang kepada pressed dan keterangannya kepada “Turn sound off”. Keadaan dikembalikan selepas ujian. Ini mengesahkan kawalan UI sahaja.
- Hero merender canvas, imej dan video pada koordinat yang sama. MP4 dan tiga fail WOFF2 muncul dalam rekod sumber. Hubungan tepat antara gerakan pointer dan bingkai video belum diukur. FNDR sudah mempunyai interaksi pointer pada imej maskotnya sendiri.
- Kad Fuzz membuka halaman projek khusus. Portfolio FNDR kini membuka butiran secara inline. Gunakan tindakan sebenar setiap kad untuk menentukan label dan focus state.

## Bukti dan liputan

| Bahan | Liputan |
|---|---|
| [Peta laluan dan kandungan](routes.md) | Semua 11 URL sitemap, enam kajian kes, medan borang, pautan dan dimensi aset |
| [Rekod REA CLI](rea.json) | Capture bebas homepage pada 1440 × 900, ID bukti dan hash snapshot |
| [Hero desktop](desktop.webp) · [Hero telefon](phone390.webp) | Komposisi awal seperti dirender oleh Chrome |
| [Halaman penuh desktop](desktop-full.webp) · [Halaman penuh telefon](phone390-full.webp) | Rujukan urutan, jarak dan pertukaran warna |
| [Sumber runtime](resources.json) | Font, aset dan animasi yang kelihatan kepada browser ketika sampel diambil |

Ukuran terperinci dan ujian interaksi tertumpu pada homepage. Halaman sekunder diperiksa melalui HTML awam. Rekod ini tidak mengesahkan penerima borang, kandungan CMS peribadi, hak penggunaan aset atau prestasi pada peranti fizikal. Screenshot dan URL media ialah bahan rujukan reka bentuk.
