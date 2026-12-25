import { SITE_URL } from '../../src/utils/routeMeta.js';

/** Endereço do próprio site. Em produção é fixo: os cabeçalhos do pedido podem ser forjados. */
export const siteOrigin = (req) =>
  process.env.VERCEL_ENV === 'production' ? SITE_URL : `http://${req?.headers?.host}`;
