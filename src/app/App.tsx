import { Navigate, Route, Routes, useLocation } from 'react-router'
import { EditorPage } from '../pages/editor/EditorPage'
import { HomePage } from '../pages/home/HomePage'
import { PublishPage } from '../pages/publish/PublishPage'
import { RespondPage } from '../pages/respond/RespondPage'
import { ResultsPage } from '../pages/results/ResultsPage'
import { CrashBoundary } from './CrashBoundary'
import { redirectFor } from './legacy'
import { NotFound } from './Messages'
import { Shell } from './Shell'

export function App() {
  const { pathname } = useLocation()
  const redirect = redirectFor(pathname)
  if (redirect) return <Navigate to={redirect} replace />

  return (
    <Shell>
      <CrashBoundary key={pathname}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/surveys/:surveyId" element={<ResultsPage />} />
          <Route path="/surveys/:surveyId/edit" element={<EditorPage />} />
          <Route path="/surveys/:surveyId/publish" element={<PublishPage />} />
          <Route path="/survey/:surveyId" element={<RespondPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </CrashBoundary>
    </Shell>
  )
}
