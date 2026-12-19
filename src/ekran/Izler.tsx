import { addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore'
import { useMemo, useState } from 'react'
import { kIz } from '../firebase'
import { IArti, IDizi, IFilm, IKitap, IListe, ITik } from '../ikon'
import { useKapanis } from '../lib/hareket'
import { useIzler } from '../lib/veri'
import { Alan, Bos, Pencere, Sabit } from '../ortak'
import type { Iz, IzTur } from '../tipler'

const TURLER: { id: IzTur; ad: string; ikon: (p: { boyut?: number }) => React.JSX.Element }[] = [
  { id: 'kitap', ad: 'Kitap', ikon: IKitap },
  { id: 'dizi', ad: 'Dizi', ikon: IDizi },
  { id: 'film', ad: 'Film', ikon: IFilm },
]
const turIkon = (t: IzTur) => TURLER.find((x) => x.id === t)!.ikon

export default function Izler() {
  const { liste, hata } = useIzler()
  const [form, setForm] = useState<Iz | 'yeni' | null>(null)
  const [filtre, setFiltre] = useState<IzTur | null>(null)
  const [eski, setEski] = useState(false)
  const gorunen = useMemo(() => (liste ?? []).filter((x) => !filtre || x.tur === filtre), [liste, filtre])
  const sirada = gorunen.filter((x) => !x.bitti).sort((a, b) => a.at - b.at)
  const biten = gorunen.filter((x) => x.bitti).sort((a, b) => b.at - a.at)

  const satir = (x: Iz) => {
    const I = turIkon(x.tur)
    return (
      <li key={x.id}>
        <button className="tik-dugme" aria-label="Bitti" onClick={() => updateDoc(doc(kIz, x.id), { bitti: !x.bitti })}><ITik acik={x.bitti} /></button>
        <button className="satir" onClick={() => setForm(x)}>
          <span className="tur"><I boyut={20} /></span>
          <span className="ad">
            <span className="baslik">{x.ad || TURLER.find((t) => t.id === x.tur)!.ad}</span>
            {x.not && <small className="alt-yazi">{x.not}</small>}
          </span>
        </button>
      </li>
    )
  }

  return (
    <section>
      <div className="kart">
        <div className="kart-ust">
          <div>
            <h2>Sırada</h2>
            {sirada.length > 0 && <p>{sirada.length}</p>}
          </div>
          {liste && liste.length > 0 && (
            <div className="secenek ikonlu">
              {TURLER.map(({ id, ad, ikon: I }) => (
                <button key={id} className={filtre === id ? 'secili' : ''} aria-label={ad} onClick={() => setFiltre(filtre === id ? null : id)}><I boyut={20} /></button>
              ))}
            </div>
          )}
        </div>
        {hata && <p className="hata">{hata}</p>}
        {liste && sirada.length === 0 && <Bos ikon={<IListe boyut={28} />}>Liste boş</Bos>}
        {sirada.length > 0 && <ul className="liste">{sirada.map(satir)}</ul>}
      </div>
      {biten.length > 0 && (
        <div className="kart">
          <button className="bolum-dugme" onClick={() => setEski(!eski)}>Bitenler {biten.length}</button>
          {eski && <ul className="liste soluk-liste belir">{biten.map(satir)}</ul>}
        </div>
      )}
      <Sabit><button className="fab" onClick={() => setForm('yeni')} aria-label="Ekle"><IArti /></button></Sabit>
      {form && <IzForm x={form === 'yeni' ? null : form} varsayilan={filtre ?? 'kitap'} kapat={() => setForm(null)} />}
    </section>
  )
}

function IzForm({ x, varsayilan, kapat }: { x: Iz | null; varsayilan: IzTur; kapat: () => void }) {
  const { cikiyor, kapan } = useKapanis(kapat)
  const [tur, setTur] = useState<IzTur>(x?.tur ?? varsayilan)
  const [ad, setAd] = useState(x?.ad ?? '')
  const [not, setNot] = useState(x?.not ?? '')
  const [bitti, setBitti] = useState(x?.bitti ?? false)
  const [silOnay, setSilOnay] = useState(false)

  async function kaydet() {
    const veri = { tur, ad: ad.trim(), not: not.trim(), bitti }
    if (x) await updateDoc(doc(kIz, x.id), veri)
    else await addDoc(kIz, { ...veri, at: Date.now() })
    kapan()
  }
  async function sil() {
    if (x) await deleteDoc(doc(kIz, x.id))
    kapan()
  }

  return (
    <Pencere baslik={TURLER.find((t) => t.id === tur)!.ad} kapat={kapan} cikiyor={cikiyor}>
      <div className="tur-sec">
        {TURLER.map(({ id, ad: a, ikon: I }) => (
          <button key={id} className={tur === id ? 'secili' : ''} onClick={() => setTur(id)}><I boyut={26} /><span>{a}</span></button>
        ))}
      </div>
      <Alan etiket="Ad"><input value={ad} onChange={(e) => setAd(e.target.value)} autoFocus={!x} /></Alan>
      <Alan etiket="Not"><input value={not} onChange={(e) => setNot(e.target.value)} /></Alan>
      <div className="alan">
        <span>Durum</span>
        <div className="secenek">
          <button className={!bitti ? 'secili' : ''} onClick={() => setBitti(false)}>Sırada</button>
          <button className={bitti ? 'secili' : ''} onClick={() => setBitti(true)}>Bitti</button>
        </div>
      </div>
      <div className="pencere-alt">
        {silOnay ? (
          <>
            <button className="dugme sade" onClick={() => setSilOnay(false)}>Vazgeç</button>
            <button className="dugme tehlike" onClick={sil}>Kalıcı sil</button>
          </>
        ) : (
          <>
            {x && <button className="dugme sade yazi-tehlike" onClick={() => setSilOnay(true)}>Sil</button>}
            <button className="dugme" onClick={kaydet}>Kaydet</button>
          </>
        )}
      </div>
    </Pencere>
  )
}
