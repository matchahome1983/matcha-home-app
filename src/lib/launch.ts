// One switch for search engines. The app stays closed (noindex) until you set ALLOW_INDEXING=true in Vercel and redeploy.
export const indexingAllowed = () => process.env.ALLOW_INDEXING === 'true'
