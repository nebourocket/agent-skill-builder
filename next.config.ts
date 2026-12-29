import type { NextConfig } from 'next'

const config: NextConfig = {
  // 追加ファイルを含む skill 全体を Server Action で送る。上限は lib/skill.ts と合わせる
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    }]
  },
}
export default config
