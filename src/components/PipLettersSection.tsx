import React, { useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  AppSettings,
  PipKeteranganData,
  PipKeteranganTemplate,
  PipKuasaData,
  PipKuasaTemplate,
} from '../types';
import { BULAN_INDONESIA } from '../utils/dateUtils';
import { FormattedNomorSurat, toggleBoldSelection } from '../utils/letterTextFormat';

function formatIndoDatePreview(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const monthName = BULAN_INDONESIA[Number(parts[1]) - 1] || '';
  const cap = monthName.charAt(0).toUpperCase() + monthName.slice(1).toLowerCase();
  return `${Number(parts[2])} ${cap} ${parts[0]}`;
}

export const PipKeteranganForm: React.FC<{
  data: PipKeteranganData;
  onChange: (next: PipKeteranganData) => void;
}> = ({ data, onChange }) => {
  const nomorInputRef = useRef<HTMLInputElement>(null);
  const selectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });
  const [nomorHint, setNomorHint] = useState<string | null>(null);

  const captureSelection = () => {
    const el = nomorInputRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (start !== end) {
      selectionRef.current = { start, end };
      setNomorHint(null);
    }
  };

  const handleBoldNomor = () => {
    const el = nomorInputRef.current;
    const liveStart = el?.selectionStart ?? 0;
    const liveEnd = el?.selectionEnd ?? 0;
    const start = liveStart !== liveEnd ? liveStart : selectionRef.current.start;
    const end = liveStart !== liveEnd ? liveEnd : selectionRef.current.end;
    if (start === end) {
      setNomorHint('Blok/pilih sebagian teks nomor surat terlebih dahulu.');
      return;
    }
    setNomorHint(null);
    onChange({ ...data, nomorSurat: toggleBoldSelection(data.nomorSurat, start, end) });
    selectionRef.current = { start: 0, end: 0 };
    requestAnimationFrame(() => el?.focus());
  };

  return (
  <>
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1">
        Pilih Jenis Surat Keterangan PIP
      </label>
      <select
        value={data.template}
        onChange={(e) => onChange({ ...data, template: e.target.value as PipKeteranganTemplate })}
        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-600"
      >
        <option value="aktivasi">1. SK Aktivasi Rekening PIP (Tahap / Kolektif)</option>
        <option value="pembuatan-atm">2. Surat Keterangan Pembuatan ATM / Rekening PIP</option>
        <option value="daftar-sma">3. Surat Keterangan PIP untuk Daftar SMA/SMK</option>
        <option value="perwakilan">4. Surat Keterangan Perwakilan Pengambilan PIP</option>
      </select>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-xs font-semibold text-slate-600">Nomor Surat</label>
          <button
            type="button"
            onMouseDown={(e) => {
              captureSelection();
              e.preventDefault();
            }}
            onClick={handleBoldNomor}
            className={`px-2 py-0.5 rounded text-[11px] font-bold border transition cursor-pointer ${
              data.nomorSurat.includes('**')
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
            title="Blok sebagian teks lalu klik B untuk menebalkan bagian yang dipilih"
          >
            B
          </button>
        </div>
        <input
          ref={nomorInputRef}
          type="text"
          value={data.nomorSurat}
          onChange={(e) => onChange({ ...data, nomorSurat: e.target.value })}
          onSelect={captureSelection}
          onMouseUp={captureSelection}
          onKeyUp={captureSelection}
          onTouchEnd={captureSelection}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        <p className={`text-[10px] mt-0.5 ${nomorHint ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>
          {nomorHint || (
            <>
              Blok teks yang ingin ditebalkan lalu klik <strong>B</strong>.
            </>
          )}
        </p>
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Surat</label>
        <input
          type="date"
          value={data.tanggalSurat}
          onChange={(e) => onChange({ ...data, tanggalSurat: e.target.value })}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
      </div>
    </div>

    {data.template === 'aktivasi' ? (
      <>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Tahun PIP</label>
            <input
              type="text"
              value={data.tahunPip}
              onChange={(e) => onChange({ ...data, tahunPip: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Satuan Pendidikan
            </label>
            <input
              type="text"
              value={data.satuanPendidikan}
              onChange={(e) => onChange({ ...data, satuanPendidikan: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="space-y-2 border-t border-slate-100 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              Daftar Penerima Aktivasi PIP ({data.aktivasiRows.length})
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...data,
                  aktivasiRows: [
                    ...data.aktivasiRows,
                    {
                      id: `pip-${Date.now()}`,
                      nama: '',
                      kelas: '',
                      nisn: '',
                      nominal: '750000',
                      noRekening: '',
                      virtualAccount: '',
                    },
                  ],
                })
              }
              className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Siswa
            </button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {data.aktivasiRows.map((r, idx) => (
              <div
                key={r.id}
                className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5"
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-600">Siswa #{idx + 1}</span>
                  {data.aktivasiRows.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          aktivasiRows: data.aktivasiRows.filter((x) => x.id !== r.id),
                        })
                      }
                      className="p-1 text-rose-600 hover:bg-rose-100 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="text"
                    placeholder="Nama Siswa"
                    value={r.nama}
                    onChange={(e) => {
                      const next = [...data.aktivasiRows];
                      next[idx] = { ...r, nama: e.target.value };
                      onChange({ ...data, aktivasiRows: next });
                    }}
                    className="col-span-2 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Kelas"
                    value={r.kelas}
                    onChange={(e) => {
                      const next = [...data.aktivasiRows];
                      next[idx] = { ...r, kelas: e.target.value };
                      onChange({ ...data, aktivasiRows: next });
                    }}
                    className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    placeholder="NISN"
                    value={r.nisn}
                    onChange={(e) => {
                      const next = [...data.aktivasiRows];
                      next[idx] = { ...r, nisn: e.target.value };
                      onChange({ ...data, aktivasiRows: next });
                    }}
                    className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Nominal"
                    value={r.nominal}
                    onChange={(e) => {
                      const next = [...data.aktivasiRows];
                      next[idx] = { ...r, nominal: e.target.value };
                      onChange({ ...data, aktivasiRows: next });
                    }}
                    className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    placeholder="No. Rekening"
                    value={r.noRekening}
                    onChange={(e) => {
                      const next = [...data.aktivasiRows];
                      next[idx] = { ...r, noRekening: e.target.value };
                      onChange({ ...data, aktivasiRows: next });
                    }}
                    className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    placeholder="PIP ID / Virtual Account"
                    value={r.virtualAccount}
                    onChange={(e) => {
                      const next = [...data.aktivasiRows];
                      next[idx] = { ...r, virtualAccount: e.target.value };
                      onChange({ ...data, aktivasiRows: next });
                    }}
                    className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </>
    ) : (
      <>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Siswa</label>
            <input
              type="text"
              value={data.nama}
              onChange={(e) => onChange({ ...data, nama: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">NISN</label>
            <input
              type="text"
              value={data.nisn}
              onChange={(e) => onChange({ ...data, nisn: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Tempat, Tanggal Lahir
            </label>
            <input
              type="text"
              value={data.ttl}
              onChange={(e) => onChange({ ...data, ttl: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nama Orang Tua
            </label>
            <input
              type="text"
              value={data.namaOrangTua}
              onChange={(e) => onChange({ ...data, namaOrangTua: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Alamat</label>
          <input
            type="text"
            value={data.alamat}
            onChange={(e) => onChange({ ...data, alamat: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        {data.template !== 'perwakilan' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Kelas</label>
              <input
                type="text"
                value={data.kelas}
                onChange={(e) => onChange({ ...data, kelas: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nomor KIP / PIP
              </label>
              <input
                type="text"
                value={data.noKip}
                onChange={(e) => onChange({ ...data, noKip: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
        )}
        {data.template === 'pembuatan-atm' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Bank</label>
              <input
                type="text"
                value={data.namaBank}
                onChange={(e) => onChange({ ...data, namaBank: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nomor Rekening
              </label>
              <input
                type="text"
                value={data.noRekening}
                onChange={(e) => onChange({ ...data, noRekening: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
        )}
        {data.template === 'perwakilan' && (
          <div className="space-y-2 border-t border-slate-100 pt-2">
            <p className="text-xs font-bold text-emerald-700">Data Perwakilan Pengambilan PIP</p>
            <input
              type="text"
              placeholder="Tahun Ajaran Lulus (mis: 2025/2026)"
              value={data.tahunLulusAjaran}
              onChange={(e) => onChange({ ...data, tahunLulusAjaran: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Nama Wakil"
                value={data.wakilNama}
                onChange={(e) => onChange({ ...data, wakilNama: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="Hubungan dengan Siswa"
                value={data.wakilHubungan}
                onChange={(e) => onChange({ ...data, wakilHubungan: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Alamat Wakil"
              value={data.wakilAlamat}
              onChange={(e) => onChange({ ...data, wakilAlamat: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              type="text"
              placeholder="No. KTP Wakil"
              value={data.wakilNoKtp}
              onChange={(e) => onChange({ ...data, wakilNoKtp: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        )}
      </>
    )}
  </>
  );
};

export const PipKuasaForm: React.FC<{
  data: PipKuasaData;
  onChange: (next: PipKuasaData) => void;
}> = ({ data, onChange }) => (
  <>
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1">
        Pilih Jenis Surat Kuasa PIP
      </label>
      <select
        value={data.template}
        onChange={(e) => onChange({ ...data, template: e.target.value as PipKuasaTemplate })}
        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-600"
      >
        <option value="penerimaan-bantuan">1. Surat Kuasa Penerimaan Bantuan PIP (Sekolah)</option>
        <option value="orangtua">2. Surat Kuasa Orangtua / Wali PIP</option>
        <option value="kolektif">3. Surat Kuasa Kolektif PIP (Daftar Siswa)</option>
        <option value="perorangan">4. Surat Kuasa Perorangan PIP</option>
      </select>
    </div>

    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Surat</label>
      <input
        type="date"
        value={data.tanggalSurat}
        onChange={(e) => onChange({ ...data, tanggalSurat: e.target.value })}
        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
      />
    </div>

    {data.template === 'kolektif' && (
      <div className="space-y-2 border-t border-slate-100 pt-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700">
            Siswa Pemberi Kuasa ({data.kolektifRows.length})
          </span>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                kolektifRows: [
                  ...data.kolektifRows,
                  { id: `kol-${Date.now()}`, nama: '', sekolah: data.sekolahNama, kelas: '' },
                ],
              })
            }
            className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah
          </button>
        </div>
        {data.kolektifRows.map((r, idx) => (
          <div key={r.id} className="grid grid-cols-12 gap-1.5 items-center">
            <input
              type="text"
              placeholder={`Siswa ${idx + 1}`}
              value={r.nama}
              onChange={(e) => {
                const next = [...data.kolektifRows];
                next[idx] = { ...r, nama: e.target.value };
                onChange({ ...data, kolektifRows: next });
              }}
              className="col-span-6 px-2 py-1 text-xs border border-slate-300 rounded"
            />
            <input
              type="text"
              placeholder="Kelas"
              value={r.kelas}
              onChange={(e) => {
                const next = [...data.kolektifRows];
                next[idx] = { ...r, kelas: e.target.value };
                onChange({ ...data, kolektifRows: next });
              }}
              className="col-span-4 px-2 py-1 text-xs border border-slate-300 rounded"
            />
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...data,
                  kolektifRows: data.kolektifRows.filter((x) => x.id !== r.id),
                })
              }
              className="col-span-2 p-1 text-rose-600 hover:bg-rose-50 rounded flex justify-center cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    )}

    {(data.template === 'orangtua' || data.template === 'perorangan') && (
      <div className="space-y-2 border-t border-slate-100 pt-2">
        <p className="text-xs font-bold text-emerald-700">Data Pemberi Kuasa</p>
        <input
          type="text"
          placeholder="Nama Pemberi Kuasa"
          value={data.pemberiNama}
          onChange={(e) => onChange({ ...data, pemberiNama: e.target.value.toUpperCase() })}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
        {data.template === 'perorangan' && (
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="TTL"
              value={data.pemberiTtl}
              onChange={(e) => onChange({ ...data, pemberiTtl: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              type="text"
              placeholder="No. KTP"
              value={data.pemberiNoKtp}
              onChange={(e) => onChange({ ...data, pemberiNoKtp: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        )}
        <input
          type="text"
          placeholder="Alamat"
          value={data.pemberiAlamat}
          onChange={(e) => onChange({ ...data, pemberiAlamat: e.target.value })}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
      </div>
    )}

    {(data.template === 'orangtua' || data.template === 'penerimaan-bantuan') && (
      <div className="space-y-2 border-t border-slate-100 pt-2">
        <p className="text-xs font-bold text-sky-700">Data Siswa</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Nama Siswa"
            value={data.siswaNama}
            onChange={(e) => onChange({ ...data, siswaNama: e.target.value.toUpperCase() })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder={data.template === 'orangtua' ? 'Kelas' : 'NISN'}
            value={data.template === 'orangtua' ? data.siswaKelas : data.siswaNisn}
            onChange={(e) =>
              onChange(
                data.template === 'orangtua'
                  ? { ...data, siswaKelas: e.target.value }
                  : { ...data, siswaNisn: e.target.value },
              )
            }
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        {data.template === 'penerimaan-bantuan' && (
          <>
            <input
              type="text"
              placeholder="TTL Siswa"
              value={data.siswaTtl}
              onChange={(e) => onChange({ ...data, siswaTtl: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              type="text"
              placeholder="Alamat Siswa"
              value={data.siswaAlamat}
              onChange={(e) => onChange({ ...data, siswaAlamat: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </>
        )}
      </div>
    )}

    {data.template !== 'orangtua' && (
      <div className="space-y-2 border-t border-slate-100 pt-2">
        <p className="text-xs font-bold text-indigo-700">Data Penerima Kuasa / Wali</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Nama Penerima Kuasa"
            value={data.penerimaNama}
            onChange={(e) => onChange({ ...data, penerimaNama: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="No. KTP"
            value={data.penerimaNoKtp}
            onChange={(e) => onChange({ ...data, penerimaNoKtp: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="No. Telepon"
            value={data.penerimaNoTelp}
            onChange={(e) => onChange({ ...data, penerimaNoTelp: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Jabatan / Alamat"
            value={data.penerimaJabatan}
            onChange={(e) => onChange({ ...data, penerimaJabatan: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
      </div>
    )}

    {(data.template === 'perorangan' || data.template === 'penerimaan-bantuan') && (
      <div className="space-y-2 border-t border-slate-100 pt-2">
        <p className="text-xs font-bold text-slate-700">Data Rekening Bank</p>
        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            placeholder="No. Rekening"
            value={data.noRekening}
            onChange={(e) => onChange({ ...data, noRekening: e.target.value })}
            className="px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Atas Nama"
            value={data.atasNamaRekening}
            onChange={(e) => onChange({ ...data, atasNamaRekening: e.target.value })}
            className="px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            type="text"
            placeholder="Nama Bank"
            value={data.namaBank}
            onChange={(e) => onChange({ ...data, namaBank: e.target.value })}
            className="px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
          />
        </div>
      </div>
    )}
  </>
);

const Rows: React.FC<{ rows: Array<[string, string]> }> = ({ rows }) => (
  <table className="w-full text-[12pt]">
    <tbody>
      {rows.map(([label, val]) => (
        <tr key={label}>
          <td className="w-60 min-w-[235px] whitespace-nowrap align-top py-0.5 pl-4 pr-2">
            {label}
          </td>
          <td className="whitespace-nowrap align-top py-0.5 pr-1.5">:</td>
          <td className="w-full align-top py-0.5 font-medium">{val || '-'}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

export const PipKeteranganPreview: React.FC<{
  data: PipKeteranganData;
  settings: AppSettings;
}> = ({ data, settings }) => (
  <>
    <div className="text-center mb-5">
      <h3 className="font-bold text-[14pt] underline uppercase">SURAT KETERANGAN</h3>
      <p className="text-[12pt]">
        Nomor : <FormattedNomorSurat text={data.nomorSurat} />
      </p>
    </div>

    {data.template === 'aktivasi' && (
      <>
        <p className="mb-2">Yang bertandatangan di bawah ini:</p>
        <Rows
          rows={[
            ['Nama', settings.principalName],
            ['NIP', settings.principalNip.replace(/^NIP\.?\s*/i, '')],
            ['Jabatan', settings.principalTitle],
            ['Satuan Pendidikan', data.satuanPendidikan],
          ]}
        />
        <p className="mt-3 mb-3">
          Dengan ini menerangkan bahwa nama di bawah ini adalah benar siswa {settings.schoolName}{' '}
          dan yang bersangkutan sebagai penerima PIP Tahun {data.tahunPip} :
        </p>
        <table className="w-full border-collapse border border-slate-900 text-xs mb-4">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-900 px-2 py-1 text-center">No</th>
              <th className="border border-slate-900 px-2 py-1 text-left">
                Nama Siswa Tertera di SK
              </th>
              <th className="border border-slate-900 px-2 py-1 text-center">Kls</th>
              <th className="border border-slate-900 px-2 py-1 text-center">NISN</th>
              <th className="border border-slate-900 px-2 py-1 text-right">Nominal</th>
              <th className="border border-slate-900 px-2 py-1 text-center">No. Rekening</th>
              <th className="border border-slate-900 px-2 py-1 text-center">
                PIP ID/Virtual Account
              </th>
            </tr>
          </thead>
          <tbody>
            {data.aktivasiRows.map((r, idx) => (
              <tr key={r.id}>
                <td className="border border-slate-900 px-2 py-1 text-center">{idx + 1}</td>
                <td className="border border-slate-900 px-2 py-1">{r.nama || '-'}</td>
                <td className="border border-slate-900 px-2 py-1 text-center">{r.kelas || '-'}</td>
                <td className="border border-slate-900 px-2 py-1 text-center">{r.nisn || '-'}</td>
                <td className="border border-slate-900 px-2 py-1 text-right">
                  {r.nominal || '-'}
                </td>
                <td className="border border-slate-900 px-2 py-1 text-center">
                  {r.noRekening || '-'}
                </td>
                <td className="border border-slate-900 px-2 py-1 text-center">
                  {r.virtualAccount || '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Demikian surat keterangan ini dibuat untuk digunakan sebagai salah satu persyaratan
          melakukan aktivasi rekening/pembuatan Buku Tabungan PIP di Bank Penyalur (BRI).
        </p>
      </>
    )}

    {data.template === 'pembuatan-atm' && (
      <>
        <p className="mb-2">Yang bertanda tangan dibawah ini :</p>
        <Rows
          rows={[
            ['Nama', settings.principalName],
            ['N I P', settings.principalNip.replace(/^NIP\.?\s*/i, '')],
            ['Pangkat Gol. Ruang', settings.principalRank || 'Pembina, IV/a'],
            ['Jabatan', settings.principalTitle],
            ['Unit Kerja', settings.schoolName],
          ]}
        />
        <p className="mt-3 mb-2">Menerangkan dengan sesungguhnya kepada :</p>
        <Rows
          rows={[
            ['Nama', data.nama],
            ['Tempat, tanggal lahir', data.ttl],
            ['Nomor Induk Sekolah Nasional', data.nisn],
            ['Nama Orang Tua', data.namaOrangTua],
            ['Alamat', data.alamat],
            ['Kelas', data.kelas],
          ]}
        />
        <p className="mt-3 mb-2">
          Adalah benar siswa aktif pada sekolah kami serta tercatat sebagai penerima bantuan Program
          Indonesia Pintar (PIP) dengan data sebagai berikut:
        </p>
        <Rows
          rows={[
            ['Nomor KIP', data.noKip],
            ['Nama Bank Penyalur', data.namaBank],
            ['Nomor Rekening', data.noRekening],
            ['Nama Pemilik Rekening', data.namaPemilikRekening || data.nama],
          ]}
        />
        <p className="mt-3">
          Surat keterangan ini dibuat untuk keperluan pembuatan buku rekening PIP pada bank
          penyalur. Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan
          sebagaimana mestinya.
        </p>
      </>
    )}

    {data.template === 'daftar-sma' && (
      <>
        <p className="mb-2">Yang bertanda tangan dibawah ini :</p>
        <Rows
          rows={[
            ['N a m a', settings.principalName],
            ['N I P', settings.principalNip.replace(/^NIP\.?\s*/i, '')],
            ['Pangkat Gol.Ruang', settings.principalRank || 'Pembina, IV/a'],
            ['Jabatan', settings.principalTitle],
            ['Unit Kerja', settings.schoolName],
            ['NPSN', '20511931'],
            ['Kabupaten', 'Kediri'],
            ['Provinsi', 'Jawa Timur'],
          ]}
        />
        <p className="mt-3 mb-2">Menerangkan dengan sesungguhnya kepada :</p>
        <Rows
          rows={[
            ['N a m a', data.nama],
            ['Nomor Induk Sekolah Nasional', data.nisn],
            ['Tempat dan Tanggal Lahir', data.ttl],
            ['Nama Orangtua', data.namaOrangTua],
            ['Alamat', data.alamat],
            ['Kelas', data.kelas],
            ['No. PIP', data.noKip],
            ['Asal Sekolah', settings.schoolName],
          ]}
        />
        <p className="mt-3">
          Adalah benar peserta didik pada {settings.schoolName} dan tercatat sebagai Penerima
          Program Indonesia Pintar (PIP) selama menempuh pendidikan di {settings.schoolName}.
        </p>
        <p className="mt-2">
          Surat keterangan ini dibuat sebagai bukti bahwa yang bersangkutan merupakan penerima
          bantuan Program Indonesia Pintar (PIP) dan untuk digunakan sebagai salah satu persyaratan
          pendaftaran Peserta Didik Baru pada jenjang SMA/SMK.
        </p>
        <p className="mt-2">
          Demikian surat keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana
          mestinya.
        </p>
      </>
    )}

    {data.template === 'perwakilan' && (
      <>
        <p className="mb-2">Yang bertanda tangan dibawah ini :</p>
        <Rows
          rows={[
            ['Nama', settings.principalName],
            ['N I P', settings.principalNip.replace(/^NIP\.?\s*/i, '')],
            ['Pangkat Gol. Ruang', settings.principalRank || 'Pembina, IV/a'],
            ['Jabatan', settings.principalTitle],
            ['Unit Kerja', settings.schoolName],
          ]}
        />
        <p className="mt-3 mb-2">Menerangkan dengan sesungguhnya kepada :</p>
        <Rows
          rows={[
            ['Nama', data.nama],
            ['Tempat, tanggal lahir', data.ttl],
            ['Nomor Induk Sekolah Nasional', data.nisn],
            ['Nama Orang Tua', data.namaOrangTua],
            ['Alamat', data.alamat],
          ]}
        />
        <p className="mt-3">
          Adalah benar pernah menjadi peserta didik di {settings.schoolName} dan telah dinyatakan
          lulus pada Tahun Ajaran {data.tahunLulusAjaran}. Sehubungan dengan pencairan dana Program
          Indonesia Pintar (PIP), orang tua/wali siswa tersebut berhalangan hadir untuk melakukan
          pengambilan secara langsung karena berada di luar kota.
        </p>
        <p className="mt-2 mb-2">Oleh karena itu, pengambilan dana PIP dikuasakan/diwakilkan kepada:</p>
        <Rows
          rows={[
            ['Nama', data.wakilNama],
            ['Hubungan dengan Siswa', data.wakilHubungan],
            ['Alamat', data.wakilAlamat],
            ['No. KTP', data.wakilNoKtp],
          ]}
        />
        <p className="mt-3">
          Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.
        </p>
      </>
    )}

    <div className="mt-8 flex justify-end pr-6">
      <div className="w-64 text-[12pt]">
        <p>
          {settings.city}, {formatIndoDatePreview(data.tanggalSurat)}
        </p>
        <p>{settings.principalTitle}</p>
        <div className="h-16" />
        <p className="font-bold">{settings.principalName}</p>
        {settings.principalRank && <p>{settings.principalRank}</p>}
        <p>{settings.principalNip}</p>
      </div>
    </div>
  </>
);

export const PipKuasaPreview: React.FC<{
  data: PipKuasaData;
  settings: AppSettings;
}> = ({ data, settings }) => (
  <>
    {data.template === 'penerimaan-bantuan' && (
      <>
        <h3 className="text-center font-bold text-base underline uppercase mb-5">
          SURAT KUASA PENERIMAAN BANTUAN PIP
        </h3>
        <p className="mb-2">Yang bertanda tangan dibawah ini :</p>
        <Rows
          rows={[
            ['Nama', settings.principalName],
            ['N I P', settings.principalNip.replace(/^NIP\.?\s*/i, '')],
            ['Pangkat Gol. Ruang', settings.principalRank || 'Pembina, IV/a'],
            ['Jabatan', settings.principalTitle],
            ['Unit Kerja', settings.schoolName],
            ['Alamat Sekolah', data.sekolahAlamat],
          ]}
        />
        <p className="mt-3 mb-2">Memberikan kuasa kepada :</p>
        <Rows
          rows={[
            ['Nama', data.siswaNama],
            ['Tempat, tanggal lahir', data.siswaTtl],
            ['Nomor Induk Sekolah Nasional', data.siswaNisn],
            ['Alamat', data.siswaAlamat],
            ['Asal Sekolah', settings.schoolName],
            ['Nama Wali Penerima', data.penerimaNama],
            ['No. KTP', data.penerimaNoKtp],
            ['No. Telp.', data.penerimaNoTelp],
          ]}
        />
        <p className="mt-3 mb-2">
          Melakukan pencairan dana secara kolektif Bantuan Sosial Program Indonesia Pintar dari
          Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi dan juga Kementerian Agama Tahun{' '}
          {data.tahunAjaran}, dengan data rekening sebagai berikut:
        </p>
        <Rows
          rows={[
            ['No. Rekening', data.noRekening],
            ['Atas Nama', data.atasNamaRekening],
            ['Nama Bank', data.namaBank],
          ]}
        />
        <p className="mt-3">
          Demikian Surat Kuasa ini dibuat dengan sesungguhnya untuk dapat dipergunakan seperlunya.
        </p>
        <div className="mt-8 grid grid-cols-2 gap-8 text-[12pt]">
          <div>
            <p className="mt-10">Penerima Kuasa</p>
            <div className="h-16" />
            <p className="font-bold">{data.penerimaNama}</p>
          </div>
          <div>
            <p>
              {settings.city}, {formatIndoDatePreview(data.tanggalSurat)}
            </p>
            <p>{settings.principalTitle}</p>
            <p>Pemberi Kuasa</p>
            <div className="h-16" />
            <p className="font-bold">{settings.principalName}</p>
            {settings.principalRank && <p>{settings.principalRank}</p>}
            <p>{settings.principalNip}</p>
          </div>
        </div>
      </>
    )}

    {data.template === 'orangtua' && (
      <>
        <h3 className="text-center font-bold text-[14pt] underline uppercase mb-5">
          SURAT KUASA ORANGTUA/WALI
        </h3>
        <p className="mb-2">Yang bertandatangan di bawah ini :</p>
        <Rows
          rows={[
            ['Nama', data.pemberiNama],
            ['Alamat', data.pemberiAlamat],
          ]}
        />
        <p className="mt-3 mb-2">Adalah orangtua/wali dari :</p>
        <Rows
          rows={[
            ['Nama siswa', data.siswaNama],
            ['Kelas', data.siswaKelas],
            ['Nama Sekolah', data.sekolahNama || settings.schoolName],
            ['Alamat sekolah', data.sekolahAlamat],
          ]}
        />
        <p className="mt-3">
          Menguasakan kepada {settings.principalTitle} / bendahara{' '}
          {data.sekolahNama || settings.schoolName} untuk mengambil/mencairkan dana PIP secara
          kolektif di lembaga penyalur.
        </p>
        <p className="mt-3">Demikian surat kuasa ini dibuat untuk digunakan sebagaimana mestinya.</p>
        <div className="mt-8 flex justify-end pr-6">
          <div className="w-60 text-[12pt]">
            <p>
              {settings.city}, {formatIndoDatePreview(data.tanggalSurat)}
            </p>
            <p>Orangtua / Wali,</p>
            <div className="h-16" />
            <p className="font-bold">{data.pemberiNama}</p>
          </div>
        </div>
      </>
    )}

    {data.template === 'kolektif' && (
      <>
        <h3 className="text-center font-bold text-[14pt] underline uppercase mb-5">SURAT KUASA</h3>
        <p className="mb-2">Yang bertanda tangan dibawah ini:</p>
        <table className="w-full border-collapse border border-slate-900 text-xs mb-3">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-900 px-2 py-1 text-center w-10">NO</th>
              <th className="border border-slate-900 px-2 py-1 text-left">Nama Siswa Penerima</th>
              <th className="border border-slate-900 px-2 py-1 text-left">Nama Sekolah</th>
              <th className="border border-slate-900 px-2 py-1 text-center w-16">Kelas</th>
              <th className="border border-slate-900 px-2 py-1 text-center w-28">Tanda Tangan</th>
            </tr>
          </thead>
          <tbody>
            {data.kolektifRows.map((r, idx) => (
              <tr key={r.id}>
                <td className="border border-slate-900 px-2 py-1 text-center">{idx + 1}</td>
                <td className="border border-slate-900 px-2 py-1">{r.nama || '-'}</td>
                <td className="border border-slate-900 px-2 py-1">
                  {r.sekolah || settings.schoolName}
                </td>
                <td className="border border-slate-900 px-2 py-1 text-center">{r.kelas || '-'}</td>
                <td className="border border-slate-900 px-2 py-1">{idx + 1}.</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="italic mb-2">Selanjutnya disebut Pemberi Kuasa</p>
        <p className="mb-2">Dengan ini memberi kuasa kepada :</p>
        <Rows
          rows={[
            ['Nama', data.penerimaNama],
            ['Nama Sekolah', data.sekolahNama || settings.schoolName],
            ['Jabatan', data.penerimaJabatan],
            ['Alamat', data.penerimaAlamat],
            ['No. KTP', data.penerimaNoKtp],
          ]}
        />
        <p className="italic my-2">Selanjutnya disebut Penerima Kuasa</p>
        <p className="mt-2">
          Dengan surat ini, saya sebagai pihak Pemberi Kuasa, memberikan Kuasa kepada Penerima Kuasa
          untuk melakukan pengambilan uang secara tunai pada rekening pemanfaatan dana PIP atas nama
          saya. Hal-hal dan segala akibat yang disebabkan Surat Kuasa ini adalah tanggungjawab
          sepenuhnya Pemberi Kuasa.
        </p>
        <p className="mt-2">
          Demikian Surat Kuasa ini saya buat dengan kesadaran penuh dan tanpa ada paksaan dari pihak
          manapun dan semoga dapat digunakan sebagaimana mestinya.
        </p>
        <div className="mt-8 flex justify-end pr-6">
          <div className="w-60 text-[12pt]">
            <p>
              {settings.city}, {formatIndoDatePreview(data.tanggalSurat)}
            </p>
            <p>Penerima Kuasa,</p>
            <div className="h-16" />
            <p className="font-bold">{data.penerimaNama}</p>
          </div>
        </div>
      </>
    )}

    {data.template === 'perorangan' && (
      <>
        <h3 className="text-center font-bold text-[14pt] underline uppercase mb-5">SURAT KUASA</h3>
        <p className="mb-2">Yang bertanda tangan dibawah ini :</p>
        <Rows
          rows={[
            ['Nama', data.pemberiNama],
            ['Tempat Tgl Lahir', data.pemberiTtl],
            ['Alamat', data.pemberiAlamat],
            ['No. KTP', data.pemberiNoKtp],
            ['No. Telepon', data.pemberiNoTelp],
          ]}
        />
        <p className="italic my-2">Selanjutnya disebut Pemberi Kuasa</p>
        <p className="mb-2">Dengan ini memberi kuasa kepada :</p>
        <Rows
          rows={[
            ['Nama', data.penerimaNama],
            ['Tempat Tgl Lahir', data.penerimaTtl],
            ['Alamat', data.penerimaAlamat],
            ['No. KTP', data.penerimaNoKtp],
            ['No. Telepon', data.penerimaNoTelp],
          ]}
        />
        <p className="italic my-2">Selanjutnya disebut Penerima Kuasa</p>
        <p className="mt-2 mb-2">
          Dengan surat ini, saya sebagai pihak Pemberi Kuasa, memberikan Kuasa kepada Penerima Kuasa
          untuk melakukan pengambilan uang secara tunai pada rekening PIP milik saya, dengan
          data-data sebagai berikut:
        </p>
        <Rows
          rows={[
            ['No. Rekening', data.noRekening],
            ['Atas Nama', data.atasNamaRekening],
            ['Nama Bank', data.namaBank],
          ]}
        />
        <p className="mt-3">
          Hal-hal dan segala akibat yang disebabkan Surat Kuasa ini adalah tanggungjawab sepenuhnya
          Pemberi Kuasa. Demikian Surat Kuasa ini saya buat dengan kesadaran penuh dan tanpa ada
          paksaan dari pihak manapun dan semoga dapat digunakan sebagaimana mestinya.
        </p>
        <div className="mt-8 grid grid-cols-2 gap-8 text-[12pt]">
          <div>
            <p className="mt-5">Penerima Kuasa</p>
            <div className="h-16" />
            <p className="font-bold">{data.penerimaNama}</p>
          </div>
          <div>
            <p>
              {settings.city}, {formatIndoDatePreview(data.tanggalSurat)}
            </p>
            <p>Pemberi Kuasa</p>
            <div className="h-16" />
            <p className="font-bold">{data.pemberiNama}</p>
          </div>
        </div>
      </>
    )}
  </>
);
