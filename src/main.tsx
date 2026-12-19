import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import '@fontsource-variable/geist'
import '@fontsource/bricolage-grotesque/latin-600.css'
import '@fontsource/bricolage-grotesque/latin-ext-600.css'
import '@fontsource/bricolage-grotesque/latin-700.css'
import '@fontsource/bricolage-grotesque/latin-ext-700.css'
import './index.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

// Yeni sürüm yayınlanınca uygulama kendini yeniler. Telefonda ana ekrandan açılan uygulama
// çoğu zaman sayfayı yeniden yüklemez, bu yüzden uygulamaya her dönüşte ve saatte bir sürüm kontrol edilir.
registerSW({
  immediate: true,
  onRegisteredSW(_url, kayit) {
    if (!kayit) return
    const kontrol = () => { if (navigator.onLine) kayit.update().catch(() => {}) }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kontrol() })
    setInterval(kontrol, 60 * 60 * 1000)
  },
})
