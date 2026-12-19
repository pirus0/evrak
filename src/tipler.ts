export interface DosyaBilgi {
  id: string
  mime: string // image/jpeg ya da application/pdf
  boyut: number
  parca: number // Firestore'da kaç parçaya bölündü
}

export interface Fatura {
  id: string
  ad: string
  tarih: string // YYYY-MM-DD
  tutar: number | null
  dosya: DosyaBilgi
  at: number
}

export interface Garanti {
  id: string
  ad: string
  alis: string // YYYY-MM-DD, boş olabilir
  sure: number | null
  birim: 'ay' | 'yil'
  dosya: DosyaBilgi | null
  at: number
}

export interface Abonelik {
  id: string
  ad: string
  tutar: number | null
  donem: 'aylik' | 'yillik'
  baslangic: string // YYYY-MM-DD, yenileme günü buradan; boş olabilir
  at: number
}

export interface Kartvizit {
  id: string
  ad: string
  firma: string
  telefon: string
  eposta: string
  not: string
  on: DosyaBilgi | null
  arka: DosyaBilgi | null
  at: number
}

export type IzTur = 'kitap' | 'dizi' | 'film'
export interface Iz {
  id: string
  ad: string
  tur: IzTur
  not: string
  bitti: boolean
  at: number
}
