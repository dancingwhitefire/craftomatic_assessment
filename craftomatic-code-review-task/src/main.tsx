import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AssignmentPlannerPage from './components/AssignmentPlannerPage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AssignmentPlannerPage />
  </StrictMode>,
)