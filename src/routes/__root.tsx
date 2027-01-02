import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
} from '@tanstack/react-router'

import { CartProvider } from '#/context/CartContext'
import { Banner } from '#/components/ui/banner'
import { isOnSale } from '#/components/ui/sale'

import { useLocation } from '@tanstack/react-router'

import {Navbar, DashboardNavbar} from '../components/ui/navbar'

import appCss from '../styles.css?url'

import type { QueryClient } from '@tanstack/react-query'
import { Footer } from '#/components/ui/footer'

interface MyRouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'Dominic Bloomfield',
      },
      {
        
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      
      },
      {
        rel: 'icon',
        href: '/favicon.png',       
      },
      {
        rel: 'apple-touch-icon',
        href: '/favicon.png',
      
      },
    ],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation()
  const isAdmin = pathname.startsWith('/admin')

  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
            <CartProvider>

      <body>
         {!isAdmin ?( <Navbar />) :(<DashboardNavbar/>)}
        {isOnSale &&<Banner/>}
        {children}
        {!isAdmin && <Footer />}
        <Scripts />
      </body>
      </CartProvider>
    </html>
  )
}
