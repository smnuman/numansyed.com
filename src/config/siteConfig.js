import { createContext, useContext } from 'react';
import raw from '../../content/site-config.json';
import { normalizeSiteConfig } from './siteConfigSchema';

export const siteConfig = normalizeSiteConfig(raw);

export const SiteConfigContext = createContext(siteConfig);

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}
