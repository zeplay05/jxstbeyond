import React, { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import JoinRequestModal from './components/JoinRequestModal'
import LandingView from './components/LandingView'
import MusicPlayer from './components/MusicPlayer'
import RosterView from './components/RosterView'
import AdminDashboardPage from './pages/AdminDashboardPage'

function getRouteFromPath() {
  const path = window.location.pathname.toLowerCase()
  if (path.startsWith('/adminlogin')) return 'admin'
  if (path.startsWith('/members') || path.startsWith('/roster')) return 'roster'
  return 'home'
}

export default function App() {
  const [view, setView] = useState(getRouteFromPath)
  const [ui, setUi] = useState({
    
    footerText: 'SYSTEM DESIGN BY MEWIE CONQUERS',
    theme: 'Obsidian Silver',
    bgOpacity: 25,
    requestEnabled: true,
    hasRequestPassword: true,
  })
  const [music, setMusic] = useState(null)
  const [roles, setRoles] = useState([])
  const [alliance, setAlliance] = useState({ partners: [], subGangs: [], partnerLayout: 'GRID CLASSIC' })
  const [members, setMembers] = useState([])
  const [requestOpen, setRequestOpen] = useState(false)

  const navigate = useCallback((nextView) => {
    const targetPath =
      nextView === 'admin' ? '/adminlogin' : nextView === 'roster' ? '/members' : '/'
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath)
    }
    setView(nextView)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const loadPublicData = useCallback(async () => {
    try {
      const [siteRes, rosterRes] = await Promise.all([api.getSite(), api.getRoster()])
      if (siteRes?.ui) {
        setUi(siteRes.ui)
        document.title = `${siteRes.ui.gangName || 'JXSTBEYOND'} — Roster & Hall of Fame`
        if (siteRes.ui.showLandingPage === false && window.location.pathname === '/') {
          setView('roster')
        }
      }
      if (siteRes?.music) setMusic(siteRes.music)
      if (siteRes?.roles) setRoles(siteRes.roles)
      if (siteRes?.alliance) setAlliance(siteRes.alliance)
      if (rosterRes?.members) setMembers(rosterRes.members)
    } catch {
      // Backend might be starting up
    }
  }, [])

  useEffect(() => {
    loadPublicData()
    const onPop = () => setView(getRouteFromPath())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [loadPublicData])

  return (
    <>
      {view === 'home' && (
        <LandingView
          ui={ui}
          members={members}
          partners={alliance?.partners || []}
          partnerLayout={alliance?.partnerLayout || 'GRID CLASSIC'}
          onEnterRoster={() => navigate('roster')}
          onOpenRequest={() => setRequestOpen(true)}
          onOpenAdmin={() => navigate('admin')}
        />
      )}

      {view === 'roster' && (
        <RosterView
          ui={ui}
          members={members}
          roles={roles}
          onGoHome={() => navigate('home')}
          onOpenRequest={() => setRequestOpen(true)}
          onOpenAdmin={() => navigate('admin')}
        />
      )}

      {view === 'admin' && (
        <AdminDashboardPage
          uiSettings={ui}
          alliance={alliance}
          onNavigateToPublic={() => navigate('home')}
          onRefreshData={loadPublicData}
        />
      )}

      {view !== 'admin' && <MusicPlayer music={music} />}

      <JoinRequestModal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        hasPassword={Boolean(ui.hasRequestPassword)}
        roles={roles}
      />
    </>
  )
}
