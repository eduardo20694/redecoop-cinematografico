import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { Seo, seoDefaults } from '@/components/Seo'
import { CinematicFilm } from '@/components/film/CinematicFilm'
import { CooperativesMapSection } from '@/components/map/CooperativesMapSection'
import { HomeGovernanceSection } from '@/components/home/HomeGovernanceSection'
import { HomeJoinSection } from '@/components/home/HomeJoinSection'
import { HomeBlogSection } from '@/components/home/HomeBlogSection'
import { useModal } from '@/contexts/ModalContext'
import { environment } from '@/config/environment'
import { ghostService } from '@/services/ghost.service'
import type { GhostPost } from '@/types'

export function HomePage() {
  const { openModal } = useModal()
  const location = useLocation()
  const navigate = useNavigate()
  const [posts, setPosts] = useState<GhostPost[]>([])
  const [loadingPosts, setLoadingPosts] = useState(true)
  const [blogError, setBlogError] = useState(false)

  useEffect(() => {
    const from = (location.state as { from?: string } | null)?.from
    if (!from) return
    openModal('login', {
      typeUser: 'customer',
      redirectToCooperatives: from.startsWith('/cooperativas'),
    })
    navigate('.', { replace: true, state: {} })
  }, [location.state, openModal, navigate])

  useEffect(() => {
    ghostService
      .getRecentPosts(2)
      .then((data) => {
        setPosts(data)
        setBlogError(false)
      })
      .catch(() => {
        setPosts([])
        setBlogError(true)
      })
      .finally(() => setLoadingPosts(false))
  }, [])

  const siteUrl = environment.siteUrl.replace(/\/$/, '')

  return (
    <>
      <Seo
        path="/"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: seoDefaults.siteName,
            url: siteUrl,
            description: seoDefaults.description,
            publisher: {
              '@type': 'Organization',
              name: seoDefaults.siteName,
              url: siteUrl,
            },
            inLanguage: 'pt-BR',
          },
        ]}
      />
      <Navbar />

      <main>
      <CinematicFilm />

      <CooperativesMapSection />

      <HomeGovernanceSection />
      <HomeJoinSection />
      <HomeBlogSection posts={posts} loading={loadingPosts} error={blogError} />
      </main>

      <Footer withMarginTop={false} />
    </>
  )
}
