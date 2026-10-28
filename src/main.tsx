import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import './styles.css'
import './app/app.css'
import { router } from './app/router.tsx'
import { listenForStaleAssets } from './app/lib/staleAssets'
import { startTelemetry } from './app/lib/telemetry'

startTelemetry()
listenForStaleAssets()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
