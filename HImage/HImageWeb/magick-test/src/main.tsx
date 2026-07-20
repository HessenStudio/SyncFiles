import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { enrichStylesWithPreview } from './styles/registry'
import { I18nProvider } from './i18n/index'

function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
      navigator.serviceWorker.register('/service-worker.js').catch(console.error)
    }
  }, [])
  return null
}

async function bootstrap() {
  await enrichStylesWithPreview()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ServiceWorkerRegister />
      <BrowserRouter><I18nProvider><App /></I18nProvider></BrowserRouter>
    </StrictMode>,
  )
}

bootstrap()
