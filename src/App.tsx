import { Route, Routes } from 'react-router-dom'
import { RequireAuth } from './context/auth'
import Shell from './components/Shell'
import AuthPage from './pages/AuthPage'
import ResetPage from './pages/ResetPage'
import DashboardPage from './pages/DashboardPage'
import StudentPage from './pages/StudentPage'
import LessonFormPage from './pages/LessonFormPage'
import SettingsPage from './pages/SettingsPage'
import { SharedCardPage, SharedProgressPage } from './pages/SharedPages'
import PrivacyPage from './pages/PrivacyPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AuthPage />} />
      <Route path="/reset" element={<ResetPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/c/:token" element={<SharedCardPage />} />
      <Route path="/p/:token" element={<SharedProgressPage />} />
      <Route
        path="/app"
        element={
          <RequireAuth>
            <Shell />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="students/:studentId" element={<StudentPage />} />
        <Route path="students/:studentId/cards/new" element={<LessonFormPage />} />
        <Route path="students/:studentId/cards/:lessonId/edit" element={<LessonFormPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
