import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

const legacy = location.hash.match(/^#\/join\/(.+)$/)
if (legacy) history.replaceState(null, '', '/' + legacy[1])

addEventListener('beforeinstallprompt', (e: any) => {
  e.preventDefault()
  ;(window as any).__bip = e
  dispatchEvent(new Event('bipready'))
})

createRoot(document.getElementById('root')!).render(<App />)
if ('serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {})
  })
}
