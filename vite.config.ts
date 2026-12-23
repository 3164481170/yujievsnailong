import { defineConfig } from 'vite'
import { cpSync } from 'node:fs'

// 只发布仍使用的素材，旧角色图和制作说明保留在源码中。
export default defineConfig({
  build: { copyPublicDir: false },
  plugins: [
    {
      name: 'game-assets',
      apply: 'build',
      writeBundle({ dir }) {
        const folders = [
          'licenses',
          'assets/audio',
          'assets/stage',
          'assets/ui',
          'assets/fighters-v2',
        ]
        for (const folder of folders) {
          cpSync('public/' + folder, dir + '/' + folder, { recursive: true })
        }
      },
    },
  ],
})
