// Build info baked in at build time, so every page can show which branch/commit it runs.
// On Vercel these system variables are always set during the build; locally they fall back to "lokaal".
/** @type {import('next').NextConfig} */
const nextConfig = {
  // v179: pages and tabs that were there twice; old links and bookmarks open the page that is left
  async redirects() {
    const tab = (value, destination) => ({source: '/mijn-profiel', has: [{type: 'query', key: 'tab', value}], destination, permanent: false});
    return [tab('voortgang', '/voortgang'), tab('doelen', '/voortgang?tab=leerlijn'), tab('oefenen', '/oefenen'), {source: '/tools', destination: '/leerlijnen', permanent: false}];
  },
  env: {
    NEXT_PUBLIC_BUILD_SHA: (process.env.VERCEL_GIT_COMMIT_SHA || 'lokaal').slice(0, 7),
    NEXT_PUBLIC_BUILD_REF: process.env.VERCEL_GIT_COMMIT_REF || 'lokaal',
    NEXT_PUBLIC_BUILD_ENV: process.env.VERCEL_ENV || 'development',
  },
};
export default nextConfig;
