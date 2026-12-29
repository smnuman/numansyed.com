import { readFileSync } from 'node:fs';
import path from 'node:path';
import { absoluteAssetUrl, normalizeSiteConfig, SITE_CONFIG_PATH } from '../src/config/siteConfigSchema.js';

const escapeHtml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const ICON_TYPES = { svg: 'image/svg+xml', png: 'image/png', ico: 'image/x-icon', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };

function iconType(href) {
  const ext = (href.split(/[?#]/)[0].split('.').pop() || '').toLowerCase();
  return ICON_TYPES[ext] || '';
}

export function readSiteConfig(root = process.cwd()) {
  try {
    return normalizeSiteConfig(JSON.parse(readFileSync(path.join(root, SITE_CONFIG_PATH), 'utf8')));
  } catch {
    return normalizeSiteConfig({});
  }
}

export function applySiteHead(html, config) {
  const info = normalizeSiteConfig(config).siteInfo;
  const title = escapeHtml(info.title);
  const description = escapeHtml(info.description);
  let out = html.replace(/<html\b[^>]*>/i, (tag) => (
    /\slang="[^"]*"/i.test(tag)
      ? tag.replace(/\slang="[^"]*"/i, ' lang="' + escapeHtml(info.language) + '"')
      : tag.replace(/<html/i, '<html lang="' + escapeHtml(info.language) + '"')
  ));
  out = out.replace(/<title>[\s\S]*?<\/title>/i, '<title>' + title + '</title>');
  const type = iconType(info.favicon);
  out = out.replace(/<link\s+rel="icon"[^>]*>/i, '<link rel="icon"' + (type ? ' type="' + type + '"' : '') + ' href="' + escapeHtml(info.favicon) + '" />');

  const tags = [];
  if (info.description) tags.push('<meta name="description" content="' + description + '" />');
  tags.push('<meta property="og:type" content="website" />');
  tags.push('<meta property="og:site_name" content="' + title + '" />');
  tags.push('<meta property="og:title" content="' + title + '" />');
  if (info.description) tags.push('<meta property="og:description" content="' + description + '" />');
  if (info.shareImage) tags.push('<meta property="og:image" content="' + escapeHtml(absoluteAssetUrl(info.shareImage)) + '" />');
  tags.push('<meta name="twitter:card" content="' + (info.shareImage ? 'summary_large_image' : 'summary') + '" />');
  tags.push('<meta name="twitter:title" content="' + title + '" />');
  if (info.description) tags.push('<meta name="twitter:description" content="' + description + '" />');
  if (info.shareImage) tags.push('<meta name="twitter:image" content="' + escapeHtml(absoluteAssetUrl(info.shareImage)) + '" />');
  const block = '<!-- site-info -->\n    ' + tags.join('\n    ') + '\n    <!-- /site-info -->\n  ';
  if (out.includes('<!-- site-info -->')) {
    out = out.replace(/<!-- site-info -->[\s\S]*?<!-- \/site-info -->/, block);
  } else {
    out = out.replace(/<\/head>/i, '    ' + block + '\n  </head>');
  }
  return out;
}

export function siteHeadPlugin() {
  return {
    name: 'site-head',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return applySiteHead(html, readSiteConfig());
      },
    },
  };
}
