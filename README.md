# FSM Simulator — Clone Aplikasi Web "FSM Simulator"

Aplikasi web interaktif berbasis browser yang meniru fungsionalitas utama dari
[FSM Simulator](https://ivanzuzak.info/noam/webapps/fsm_simulator/), yaitu **simulator visual
langkah demi langkah untuk DFA dan NFA** (termasuk &epsilon;-NFA).

> Tugas Project — Mata Kuliah **Teori Bahasa dan Otomata**

---

## Fitur

### 1. Panel Input Definisi Mesin
* Pengguna mendefinisikan tupel mesin secara manual sebagai **teks formal**
  (himpunan state, state awal, state akhir, alfabet, dan transisi).
* Parser memvalidasi definisi dan menampilkan pesan error / peringatan per baris.
* Mesin otomatis dikenali sebagai **DFA**, **NFA**, atau **&epsilon;-NFA**.

### 2. Visualisasi Diagram Grafis Interaktif
* **Node state**: lingkaran biasa untuk state, **lingkaran ganda** untuk state akhir,
  dan **panah masuk** bertanda `start` untuk state awal.
* **Panah transisi** berlabel simbol input (label digabung bila ada beberapa simbol
  pada pasangan state yang sama).
* Transisi dua arah dirender sebagai lengkungan, transisi ke diri sendiri sebagai *self-loop*.
* **Node dapat digeser (drag)** untuk merapikan diagram, dan layout dapat dihitung ulang
  dengan tombol **Tata Ulang Layout** (algoritma *force-directed*).

### 3. Simulator Pengujian String
* Kolom input untuk mengetikkan string uji (misal `aabb`), ditambah **visualisasi tape**.
* Tombol kontrol: **Start / Reset**, **Step Forward**, **Step Backward**, dan **Run All**.
* **Sorotan visual (highlighting)**: state aktif berwarna kuning, state aktif yang sekaligus
  state akhir berwarna hijau, dan transisi yang sedang terpakai berwarna oranye.
* Pada akhir string ditampilkan status **ACCEPTED** atau **REJECTED**.
* Panel pendukung: daftar state aktif, daftar transisi terpakai, dan riwayat langkah
  (dapat diklik untuk melompat ke langkah tertentu).

---

## Struktur Proyek

```
fsm-simulator/
├── index.html          # Struktur halaman
├── css/
│   └── style.css       # Tampilan aplikasi & gaya SVG diagram
├── js/
│   ├── examples.js     # Contoh mesin siap pakai (DFA, NFA, ε-NFA)
│   ├── parser.js       # Parser teks definisi FSM
│   ├── layout.js       # Perhitungan posisi node (force-directed layout)
│   ├── diagram.js      # Rendering diagram ke SVG + interaksi drag
│   ├── simulator.js    # Mesin simulasi DFA/NFA/ε-NFA
│   └── app.js          # Penghubung panel input, diagram, dan simulator
└── README.md
```

Aplikasi murni **HTML + CSS + JavaScript** tanpa *build step* dan tanpa dependensi eksternal,
sehingga dapat langsung dibuka di browser maupun di-deploy sebagai situs statis.

---

## Cara Menjalankan

**Cara 1 — langsung:** buka file `index.html` di browser.

**Cara 2 — server lokal (disarankan):**

```bash
cd fsm-simulator
python -m http.server 8000
# lalu buka http://localhost:8000
```

---

## Format Penulisan Definisi FSM

Definisi ditulis sebagai teks dengan bagian (*section*) yang diawali tanda `#`:

```
#states
q0
q1
q2
#initial
q0
#accepting
q2
#alphabet
a
b
#transitions
q0:a>q1
q0:b>q0
q1:a>q1
q1:b>q2
q2:a>q1
q2:b>q0
```

Keterangan:

| Section           | Isi                                        | Wajib |
|-------------------|--------------------------------------------|-------|
| `#states`         | daftar nama state                          | ya    |
| `#initial`        | satu state awal                            | tidak |
| `#accepting`      | daftar state akhir (`#final` juga dikenali)| tidak |
| `#alphabet`       | daftar simbol input                        | tidak |
| `#epsilon`        | simbol epsilon yang dipakai (mis. `ε`)     | tidak |
| `#transitions`    | daftar transisi                            | ya    |

Aturan transisi:

* Bentuk umum: `asal:symbol>tujuan` — juga menerima `asal:symbol->tujuan` dan `asal:symbol=>tujuan`.
* Satu baris = satu transisi. Beberapa simbol boleh ditulis pada beberapa baris terpisah.
* **Transisi &epsilon;** ditulis dengan simbol kosong, misalnya `q0:>q1`
  (token `eps`, `epsilon`, `ε`, `λ`, atau `&` juga dikenali sebagai &epsilon;).
* Bila `#alphabet` tidak ditulis, alfabet akan diturunkan otomatis dari transisi.
* Nama state yang hanya muncul di transisi akan ditambahkan otomatis (disertai peringatan).

Singkatan keyboard: `→` / `←` untuk maju/mundur satu langkah, `Enter` pada kolom string uji
untuk me-reset simulasi.

---

## Contoh Mesin Siap Pakai

Tersedia di menu **Contoh mesin siap pakai** pada aplikasi, atau bisa disalin dari bawah ini.

### DFA — string berakhiran `ab` (alfabet `{a, b}`)
```
#states
q0
q1
q2
#initial
q0
#accepting
q2
#alphabet
a
b
#transitions
q0:a>q1
q0:b>q0
q1:a>q1
q1:b>q2
q2:a>q1
q2:b>q0
```
String uji: `aab` → **ACCEPTED**

### DFA — jumlah simbol `a` genap
```
#states
genap
ganjil
#initial
genap
#accepting
genap
#alphabet
a
b
#transitions
genap:a>ganjil
genap:b>genap
ganjil:a>genap
ganjil:b>ganjil
```
String uji: `aba` → **ACCEPTED**

### DFA — bilangan biner habis dibagi 3
```
#states
r0
r1
r2
#initial
r0
#accepting
r0
#alphabet
0
1
#transitions
r0:0>r0
r0:1>r1
r1:0>r2
r1:1>r0
r2:0>r1
r2:1>r2
```
String uji: `110` → **ACCEPTED**

### NFA — string berakhiran `ab`
```
#states
s0
s1
s2
#initial
s0
#accepting
s2
#alphabet
a
b
#transitions
s0:a>s0
s0:b>s0
s0:a>s1
s1:b>s2
```
String uji: `ab` → **ACCEPTED**

### NFA — mengandung substring `aa`
```
#states
p0
p1
p2
#initial
p0
#accepting
p2
#alphabet
a
b
#transitions
p0:a>p0
p0:b>p0
p0:a>p1
p1:a>p2
p2:a>p2
p2:b>p2
```
String uji: `baab` → **ACCEPTED**

### ε-NFA — pola `a*b*`
```
#states
s0
s1
s2
#initial
s0
#accepting
s2
#epsilon
ε
#alphabet
a
b
#transitions
s0:a>s0
s0:>s1
s1:b>s1
s1:>s2
```
String uji: `aabb` → **ACCEPTED** &nbsp;|&nbsp; `ba` → **REJECTED**

---

## Deployment

### GitHub Pages
1. Push seluruh isi folder ini ke repositori GitHub (misal branch `main`).
2. Buka **Settings → Pages**.
3. Pada **Source** pilih `Deploy from a branch`, branch `main`, folder `/ (root)`, lalu **Save**.
4. Situs akan tersedia di `https://<username>.github.io/<nama-repo>/`.

> Karena `index.html` berada di root repositori, pastikan seluruh isi folder
> `fsm-simulator/` (bukan foldernya) yang berada di root repo GitHub.

### Vercel
1. Import repositori di [vercel.com/new](https://vercel.com/new).
2. **Framework Preset**: `Other`. **Build Command**: kosongkan. **Output Directory**: `.`
3. **Deploy**.

### Netlify
1. Buka [app.netlify.com/drop](https://app.netlify.com/drop) lalu tarik-lepas folder ini, **atau**
2. Hubungkan repositori dengan *Build command* kosong dan *Publish directory* `.`.

---

## Catatan Implementasi

* **Penerimaan string**: mesin menerima bila himpunan state aktif setelah seluruh simbol
  habis memuat minimal satu state akhir (untuk NFA/&epsilon;-NFA dilakukan *epsilon-closure*
  pada setiap langkah, termasuk sebelum simbol pertama).
* **Step Backward** bekerja dengan menyimpan riwayat (*snapshot*) setiap langkah, sehingga
  mundur satu simbol bersifat eksak.
* **Run All** menjalankan simulasi langsung hingga seluruh string habis (sesuai spesifikasi tugas).
* Bila seluruh state aktif habis (jalan buntu), simulasi berhenti dan hasilnya **REJECTED**.
