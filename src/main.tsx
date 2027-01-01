import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { wake } from './store/app.ts'
import { App } from './ui/App.tsx'
import './ui/app.css'

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root')
void wake().finally(() =>
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)
