const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
}

const GITHUB_TARGETS = {
  '/device/code': 'https://github.com/login/device/code',
  '/access_token': 'https://github.com/login/oauth/access_token',
}

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS })
    }

    const path = new URL(request.url).pathname
    const target = GITHUB_TARGETS[path]
    if (!target) {
      return new Response('Not found', { status: 404, headers: CORS })
    }

    const body = await request.text()
    const upstream = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body,
    })

    const data = await upstream.text()
    return new Response(data, {
      status: upstream.status,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    })
  },
}
