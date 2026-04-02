import { createBrowserRouter, Navigate } from 'react-router-dom';

import { AdsListPage } from '@/features/ads/pages/AdsListPage';
import { AdDetailsPage } from '@/features/ads/pages/AdDetailsPage';
import { AdEditPage } from '@/features/ads/pages/AdEditPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/ads" replace />,
  },
  {
    path: '/ads',
    element: <AdsListPage />,
  },
  {
    path: '/ads/:id',
    element: <AdDetailsPage />,
  },
  {
    path: '/ads/:id/edit',
    element: <AdEditPage />,
  },
]);

