import { createBrowserRouter } from 'react-router-dom'
import { appChildren, page } from './appRoutes'
import { NotFoundPage } from './NotFoundPage'
import { AppLoading, RouteError } from './RouteError'

export const router = createBrowserRouter([
  {
    path: '/',
    lazy: () => import('../App').then((module) => ({ Component: module.default })),
    HydrateFallback: AppLoading,
    ErrorBoundary: RouteError,
  },
  {
    lazy: page('AppRoot'),
    HydrateFallback: AppLoading,
    ErrorBoundary: RouteError,
    children: appChildren,
  },
  {
    path: '*',
    Component: NotFoundPage,
  },
])
