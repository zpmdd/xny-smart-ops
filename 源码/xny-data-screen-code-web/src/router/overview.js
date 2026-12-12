export const overviewRoutes = [
  { path: '/country', name: 'country', component: () => import('@/page/country/index') },
  { path: '/province', name: 'province', component: () => import('@/page/province/index') },
  {
    path: '/weijiazhuang', component: () => import('@/page/jzsgf/index'), props: { weijiazhuang: true },
    children: [
      { path: '', name: 'weijiazhuang', component: () => import('@/page/jzsgf/view/pvGlobalOverview'), props: { weijiazhuang: true } },
      { path: 'inverterMonitoring', name: 'weijiazhuangInverters', component: () => import('@/page/jzsgf/view/inverterMonitoring'), props: { weijiazhuang: true } },
    ],
  },
]
