import type { Abonelik, Garanti } from '../tipler'
import { ayEkle, bugun } from './tarih'

// Alış ya da süre girilmemişse bitiş bilinmez: boş döner.
export const garantiBitis = (g: Garanti) => (g.alis && g.sure ? ayEkle(g.alis, g.birim === 'yil' ? g.sure * 12 : g.sure) : '')

// Bugün ya da sonrasındaki ilk yenileme günü.
export function sonrakiYenileme(a: Abonelik, bas = bugun()) {
  if (!a.baslangic) return ''
  const adim = a.donem === 'yillik' ? 12 : 1
  let n = 0
  let t = a.baslangic
  while (t < bas) {
    n += adim
    t = ayEkle(a.baslangic, n)
  }
  return t
}

export const aylikKarsilik = (a: Abonelik) => (a.donem === 'yillik' ? (a.tutar ?? 0) / 12 : (a.tutar ?? 0))
