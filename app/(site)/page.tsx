import {
  HomeFeaturedProducts,
  HomeFeaturedTutorial,
  HomeHero,
  HomeLatestSocial,
  HomeMeetAamy,
  HomeTeaching,
} from '@/components/home/home-sections'
import { getPage } from '@/lib/content/get'
import { getProducts, getSocialPosts, getTutorials } from '@/lib/data/catalog'
import { isPreviewRequested } from '@/lib/preview'

export default async function HomePage() {
  const [content, products, tutorials, posts] = await Promise.all([
    isPreviewRequested().then((p) => getPage('home', p)),
    getProducts({ featured: true }),
    getTutorials(),
    getSocialPosts({ homepage: true, limit: 4 }),
  ])
  const tutorial = tutorials.find((t) => t.featured) ?? tutorials[0]

  return (
    <>
      {content.order().map((key) => {
        const s = content.section(key)
        if (!s) return null
        switch (key) {
          case 'hero':
            return <HomeHero key={key} s={s} />
          case 'featured_tutorial':
            return <HomeFeaturedTutorial key={key} s={s} tutorial={tutorial} />
          case 'featured_products':
            return <HomeFeaturedProducts key={key} s={s} products={products} />
          case 'teaching':
            return <HomeTeaching key={key} s={s} />
          case 'meet_aamy':
            return <HomeMeetAamy key={key} s={s} />
          case 'latest_social':
            return <HomeLatestSocial key={key} s={s} posts={posts} />
          default:
            return null
        }
      })}
    </>
  )
}
