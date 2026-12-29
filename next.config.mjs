// Build info baked in at build time, so every page can show which branch/commit it runs.
// On Vercel these system variables are always set during the build; locally they fall back to "lokaal".
/** @type {import('next').NextConfig} */
const nextConfig = {
  // v180: pages and tabs that were there twice; old links and bookmarks open the page that is left
  async redirects() {
    const tab = (value, destination) => ({source: '/mijn-profiel', has: [{type: 'query', key: 'tab', value}], destination, permanent: false});
    return [tab('voortgang', '/voortgang'), tab('doelen', '/voortgang?tab=leerlijn'), tab('oefenen', '/oefenen'), {source: '/tools', destination: '/leerlijnen', permanent: false}];
  },
  // v201: the iPhone app has the pages itself and calls the server routes from its own address (signed in with a token, no cookies)
  async headers() {
    return [{source: '/api/:path*', headers: [{key: 'Access-Control-Allow-Origin', value: 'capacitor://localhost'}, {key: 'Access-Control-Allow-Headers', value: 'authorization, content-type'}, {key: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS'}, {key: 'Access-Control-Max-Age', value: '86400'}]}];
  },
  env: {
    NEXT_PUBLIC_BUILD_SHA: (process.env.VERCEL_GIT_COMMIT_SHA || 'lokaal').slice(0, 7),
    NEXT_PUBLIC_BUILD_REF: process.env.VERCEL_GIT_COMMIT_REF || 'lokaal',
    NEXT_PUBLIC_BUILD_ENV: process.env.VERCEL_ENV || 'development',
  },
};
export default nextConfig;
