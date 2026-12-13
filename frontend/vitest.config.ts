import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

// 单元测试只跑纯算法，不加载 uni 插件
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // Windows 上多文件并行会争用 vite ssr 缓存文件（EPERM），导致个别测试文件被静默跳过
    fileParallelism: false,
    setupFiles: ['tests/setup.ts'],
  },
})
