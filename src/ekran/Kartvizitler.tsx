import { addDoc, deleteDoc, doc, updateDoc, writeBatch } from 'firebase/firestore'
import { useMemo, useRef, useState } from 'react'
import { db, kKartvizit } from '../firebase'
import { IArti, IKartvizit, IPosta, ITelefon } from '../ikon'
import { dosyaKaydet, dosyaSilBatch } from '../lib/dosya'
import { useKapanis } from '../lib/hareket'
import { useKartvizitler } from '../lib/veri'
import { Alan, Bos, Goruntule, Pencere, Sabit } from '../ortak'
import type { DosyaBilgi, Kartvizit } from '../tipler'

const kucuk = (s: string) => s.toLocaleLowerCase('tr')

export default function Kartvizitler() {
  const { liste, hata } = useKartvizitler()
  const [form, setForm] = useState<Kartvizit | 'yeni' | null>(null)
  const [ara, setAra] = useState('')
  const sirali = useMemo(() => {
    const q = kucuk(ara.trim())
    return (liste ?? [])
      .filter((k) => !q || kucuk([k.ad, k.firma, k.telefon, k.eposta, k.not].join(' ')).includes(q))
      .sort((a, b) => (a.ad || a.firma).localeCompare(b.ad || b.firma, 'tr'))
  }, [liste, ara])

  return (
    <section>
      <div className="kart">
        <div className="kart-ust">
          <div>
            <h2>Kartvizit</h2>
            {liste && liste.length > 0 && <p>{liste.length} kişi</p>}
          </div>
        </div>
        {hata && <p className="hata">{hata}</p>}
        {liste && liste.length > 0 && (
          <div className="arama"><input type="search" placeholder="Ara" value={ara} onChange={(e) => setAra(e.target.value)} /></div>
        )}
        {liste && liste.length === 0 && <Bos ikon={<IKartvizit boyut={28} />}>Kartvizit yok</Bos>}
        {sirali.length > 0 && (
          <ul className="liste">
            {sirali.map((k) => (
              <li key={k.id}>
                <button className="satir" onClick={() => setForm(k)}>
                  <span className="ad">
                    <span className="baslik">{k.ad || k.firma}</span>
                    {k.ad && k.firma && <small className="alt-yazi">{k.firma}</small>}
                  </span>
                  {k.telefon && <span className="yan"><small>{k.telefon}</small></span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Sabit><button className="fab" onClick={() => setForm('yeni')} aria-label="Ekle"><IArti /></button></Sabit>
      {form && <KartvizitForm k={form === 'yeni' ? null : form} kapat={() => setForm(null)} />}
    </section>
  )
}

type Yuz = { mevcut: DosyaBilgi | null; yeni: File | null; sil: boolean }

function YuzAlan({ etiket, yuz, setYuz, goster }: { etiket: string; yuz: Yuz; setYuz: (y: Yuz) => void; goster: () => void }) {
  const sec = useRef<HTMLInputElement>(null)
  const var_ = yuz.mevcut && !yuz.sil
  return (
    <div className="alan">
      <span>{etiket}</span>
      <div className="sira">
        {yuz.yeni ? (
          <span className="dosya-ad">{yuz.yeni.name}</span>
        ) : var_ ? (
          <>
            <button className="dugme ince ikincil" onClick={goster}>Görüntüle</button>
            <button className="dugme ince sade yazi-tehlike" onClick={() => setYuz({ ...yuz, sil: true })}>Kaldır</button>
          </>
        ) : null}
        <button className="dugme ince ikincil" onClick={() => sec.current?.click()}>{var_ || yuz.yeni ? 'Değiştir' : 'Fotoğraf'}</button>
      </div>
      <input ref={sec} type="file" accept="image/*" hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) setYuz({ ...yuz, yeni: f })
        }} />
    </div>
  )
}

function KartvizitForm({ k, kapat }: { k: Kartvizit | null; kapat: () => void }) {
  const { cikiyor, kapan } = useKapanis(kapat)
  const [ad, setAd] = useState(k?.ad ?? '')
  const [firma, setFirma] = useState(k?.firma ?? '')
  const [telefon, setTelefon] = useState(k?.telefon ?? '')
  const [eposta, setEposta] = useState(k?.eposta ?? '')
  const [not, setNot] = useState(k?.not ?? '')
  const [on, setOn] = useState<Yuz>({ mevcut: k?.on ?? null, yeni: null, sil: false })
  const [arka, setArka] = useState<Yuz>({ mevcut: k?.arka ?? null, yeni: null, sil: false })
  const [goster, setGoster] = useState<DosyaBilgi | null>(null)
  const [silOnay, setSilOnay] = useState(false)
  const [is, setIs] = useState(false)
  const [hata, setHata] = useState<string | null>(null)
  const gecerli = ad.trim() || firma.trim() || on.yeni || (on.mevcut && !on.sil)

  async function yuzKaydet(y: Yuz, b: ReturnType<typeof writeBatch>) {
    if (y.mevcut && (y.sil || y.yeni)) dosyaSilBatch(b, y.mevcut)
    if (y.yeni) return dosyaKaydet(y.yeni)
    return y.sil ? null : y.mevcut
  }

  async function kaydet() {
    setIs(true)
    setHata(null)
    try {
      const b = writeBatch(db)
      const veri = {
        ad: ad.trim(), firma: firma.trim(), telefon: telefon.trim(), eposta: eposta.trim(), not: not.trim(),
        on: await yuzKaydet(on, b), arka: await yuzKaydet(arka, b),
      }
      if (k) await updateDoc(doc(kKartvizit, k.id), veri)
      else await addDoc(kKartvizit, { ...veri, at: Date.now() })
      await b.commit()
      kapan()
    } catch (e) {
      setHata((e as Error).message)
      setIs(false)
    }
  }
  async function sil() {
    if (!k) return
    const b = writeBatch(db)
    if (k.on) dosyaSilBatch(b, k.on)
    if (k.arka) dosyaSilBatch(b, k.arka)
    await b.commit()
    await deleteDoc(doc(kKartvizit, k.id))
    kapan()
  }

  return (
    <Pencere baslik="Kartvizit" kapat={is ? () => {} : kapan} cikiyor={cikiyor}>
      {k && (k.telefon || k.eposta) && (
        <div className="sira hizli">
          {k.telefon && <a className="dugme ince ikincil" href={`tel:${k.telefon.replace(/[^\d+]/g, '')}`}><ITelefon /> Ara</a>}
          {k.eposta && <a className="dugme ince ikincil" href={`mailto:${k.eposta}`}><IPosta /> Posta</a>}
        </div>
      )}
      <YuzAlan etiket="Ön yüz" yuz={on} setYuz={setOn} goster={() => setGoster(on.mevcut)} />
      <YuzAlan etiket="Arka yüz" yuz={arka} setYuz={setArka} goster={() => setGoster(arka.mevcut)} />
      <Alan etiket="Ad"><input value={ad} onChange={(e) => setAd(e.target.value)} /></Alan>
      <Alan etiket="Firma"><input value={firma} onChange={(e) => setFirma(e.target.value)} /></Alan>
      <Alan etiket="Telefon"><input type="tel" inputMode="tel" value={telefon} onChange={(e) => setTelefon(e.target.value)} /></Alan>
      <Alan etiket="E-posta"><input type="email" inputMode="email" autoCapitalize="off" value={eposta} onChange={(e) => setEposta(e.target.value)} /></Alan>
      <Alan etiket="Not"><input value={not} onChange={(e) => setNot(e.target.value)} /></Alan>
      {hata && <p className="hata">{hata}</p>}
      <div className="pencere-alt">
        {silOnay ? (
          <>
            <button className="dugme sade" onClick={() => setSilOnay(false)}>Vazgeç</button>
            <button className="dugme tehlike" onClick={sil}>Kalıcı sil</button>
          </>
        ) : (
          <>
            {k && <button className="dugme sade yazi-tehlike" onClick={() => setSilOnay(true)}>Sil</button>}
            <button className="dugme" disabled={!gecerli || is} onClick={kaydet}>{is ? 'Kaydediliyor' : 'Kaydet'}</button>
          </>
        )}
      </div>
      {goster && <Goruntule dosya={goster} ad={ad || firma || 'Kartvizit'} kapat={() => setGoster(null)} />}
    </Pencere>
  )
}
