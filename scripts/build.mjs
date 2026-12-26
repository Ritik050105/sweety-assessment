// A local development .env must never select React development bundles.
process.env.NODE_ENV = 'production';
const { build } = await import('vite');
await build();
