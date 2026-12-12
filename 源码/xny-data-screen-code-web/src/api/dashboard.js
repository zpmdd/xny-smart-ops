import { apiBase } from '../utils/apiBase'

export async function readDashboard(path, token, signal, options) {
  const response = await fetch(apiBase + path, {
    credentials: 'same-origin', cache: 'no-store', signal,
    headers: { 'xny-token': token, ctype: 'pc', 'Content-Type': 'application/json' }, ...options,
  })
  if (response.status === 401) throw new Error('请登录后查看')
  if (response.status === 403) throw new Error('暂无场站查看权限')
  if (!response.ok) throw new Error('生产数据暂不可用')
  const body = await response.json()
  if (body.code === 2) throw new Error('登录已过期，请重新登录')
  if (body.code !== 0 || !body.data) throw new Error('生产数据暂不可用')
  return body.data
}
