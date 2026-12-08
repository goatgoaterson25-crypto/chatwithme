import { Component } from 'react'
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

class Boundary extends Component<any, any> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e: any) { console.error(e) }
  render() {
    if (this.state.bad) {
      return (
        <div className="app" style={{ alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center' }}>
          <span className="logo">chatwithme</span>
          <p className="mut">Something went wrong loading the app.</p>
          <button className="btn" onClick={() => location.reload()}>Reload</button>
        </div>
      )
    }
    return this.props.children
  }
}

createRoot(document.getElementById('root')!).render(<Boundary><App /></Boundary>)

if ('serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
