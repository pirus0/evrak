import { addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore'
import { useMemo, useState } from 'react'
import { kAbonelik } from '../firebase'
import { IAbonelik, IArti } from '../ikon'
import { aylikKarsilik, sonrakiYenileme } from '../lib/hesap'
import { sayiOku, sayiYaz, tl } from '../lib/para'
import { bugun, gunFarki, kisa } from '../lib/tarih'
import { useAbonelikler } from '../lib/veri'
import { Alan, Bos, Pencere, Sabit } from '../ortak'
import { useKapanis } from '../lib/hareket'
import type { Abonelik } from '../tipler'

export default function Abonelikler() {
  const { liste, hata } = useAbonelikler()
  const [form, setForm] = useState<Abonelik | 'yeni' | null>(null)
  const sirali = useMemo(
    () => (liste ?? []).map((a) => ({ a, sonraki: sonrakiYenileme(a) })).sort((x, y) => (x.sonraki || '9').localeCompare(y.sonraki || '9')),
    [liste],
  )
  const aylik = (liste ?? []).reduce((t, a) => t + aylikKarsilik(a), 0)

  return (
    <section>
      <div className="kart">
        <div className="kart-ust">
          <div>
            <h2>Yenilemeler</h2>
            {sirali.length > 0 && <p>{sirali.length} abonelik</p>}
          </div>
        </div>
        {hata && <p className="hata">{hata}</p>}
        {liste && liste.length === 0 && <Bos ikon={<IAbonelik boyut={28} />}>Abonelik yok</Bos>}
        {sirali.length > 0 && (
          <>
            <div className="toplam">
              <div><small>Aylık</small><strong>{tl(Math.round(aylik * 100) / 100)}</strong></div>
              <div><small>Yıllık</small><strong>{tl(Math.round(aylik * 12 * 100) / 100)}</strong></div>
            </div>
            <ul className="liste">
              {sirali.map(({ a, sonraki }) => {
                const g = sonraki ? gunFarki(sonraki) : null
                return (
                  <li key={a.id}>
                    <button className="satir" onClick={() => setForm(a)}>
                      <span className="ad"><span className="baslik">{a.ad || 'Abonelik'}</span><span className="etiket-hap">{a.donem === 'yillik' ? 'Yıllık' : 'Aylık'}</span></span>
                      <span className="yan">
                        {a.tutar != null && <b>{tl(a.tutar)}</b>}
                        {g != null && <small className={g <= 3 ? 'yakin' : ''}>{g === 0 ? 'Bugün' : g === 1 ? 'Yarın' : kisa(sonraki)}</small>}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
      <Sabit><button className="fab" onClick={() => setForm('yeni')} aria-label="Ekle"><IArti /></button></Sabit>
      {form && <AbonelikForm a={form === 'yeni' ? null : form} kapat={() => setForm(null)} />}
    </section>
  )
}

function AbonelikForm({ a, kapat }: { a: Abonelik | null; kapat: () => void }) {
  const { cikiyor, kapan } = useKapanis(kapat)
  const [ad, setAd] = useState(a?.ad ?? '')
  const [tutar, setTutar] = useState(sayiYaz(a?.tutar ?? null))
  const [donem, setDonem] = useState<Abonelik['donem']>(a?.donem ?? 'aylik')
  const [baslangic, setBaslangic] = useState(a?.baslangic ?? bugun())
  const [silOnay, setSilOnay] = useState(false)
  const t = sayiOku(tutar)

  async function kaydet() {
    const veri = { ad: ad.trim(), tutar: t, donem, baslangic }
    if (a) await updateDoc(doc(kAbonelik, a.id), veri)
    else await addDoc(kAbonelik, { ...veri, at: Date.now() })
    kapan()
  }
  async function sil() {
    if (a) await deleteDoc(doc(kAbonelik, a.id))
    kapan()
  }

  return (
    <Pencere baslik="Abonelik" kapat={kapan} cikiyor={cikiyor}>
      <Alan etiket="Ad"><input value={ad} onChange={(e) => setAd(e.target.value)} autoFocus={!a} /></Alan>
      <Alan etiket="Tutar"><input inputMode="decimal" value={tutar} onChange={(e) => setTutar(e.target.value)} /></Alan>
      <div className="alan">
        <span>Dönem</span>
        <div className="secenek">
          <button className={donem === 'aylik' ? 'secili' : ''} onClick={() => setDonem('aylik')}>Aylık</button>
          <button className={donem === 'yillik' ? 'secili' : ''} onClick={() => setDonem('yillik')}>Yıllık</button>
        </div>
      </div>
      <Alan etiket="Yenileme"><input type="date" value={baslangic} onChange={(e) => setBaslangic(e.target.value)} /></Alan>
      <div className="pencere-alt">
        {silOnay ? (
          <>
            <button className="dugme sade" onClick={() => setSilOnay(false)}>Vazgeç</button>
            <button className="dugme tehlike" onClick={sil}>Kalıcı sil</button>
          </>
        ) : (
          <>
            {a && <button className="dugme sade yazi-tehlike" onClick={() => setSilOnay(true)}>Sil</button>}
            <button className="dugme" onClick={kaydet}>Kaydet</button>
          </>
        )}
      </div>
    </Pencere>
  )
}
