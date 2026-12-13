/**
 * node 测试环境垫片：服务层会引用 uni / location，这里给最小实现（只读写内存，不发网络请求）
 */
const mem = new Map<string, unknown>()
const g = globalThis as any
g.uni = g.uni || {
  getStorageSync: (k: string) => mem.get(k) ?? '',
  setStorageSync: (k: string, v: unknown) => mem.set(k, v),
  removeStorageSync: (k: string) => mem.delete(k),
  getSystemInfoSync: () => ({ windowWidth: 375, platform: 'node' }),
  request: (o: any) => o?.fail?.({ errMsg: 'request:fail 测试环境不联网' }),
  showToast: () => {},
  showModal: () => {},
  showLoading: () => {},
  hideLoading: () => {},
}
g.location = g.location || { href: 'http://localhost/', origin: 'http://localhost', hostname: 'localhost', protocol: 'http:', search: '', hash: '' }
