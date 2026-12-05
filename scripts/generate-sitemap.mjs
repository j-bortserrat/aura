#!/usr/bin/env node
// Genera sitemap.xml (con alternativas hreflang ES/EN) y deja la línea Sitemap en robots.txt.
// La URL pública sale de scripts/site-config.json: al cambiar de dominio, edítala y vuelve a ejecutar.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SITE = JSON.parse(readFileSync(join(ROOT, 'scripts', 'site-config.json'), 'utf8')).url.replace(/\/$/, '');

// [español, inglés, prioridad, frecuencia, ucraniano]
const PAGINAS = [
  ['index.html', 'en.html', '1.0', 'weekly', 'uk.html'],
  ['carta.html', 'en-carta.html', '0.9', 'daily', 'uk-carta.html'],
  ['reservas.html', 'en-reservas.html', '0.8', 'monthly', 'uk-reservas.html'],
  ['eventos.html', 'en-eventos.html', '0.8', 'daily', 'uk-eventos.html'],
  ['visitanos.html', 'en-visitanos.html', '0.7', 'monthly', 'uk-visitanos.html'],
  ['galeria.html', 'en-galeria.html', '0.5', 'monthly', 'uk-galeria.html'],
  ['legal.html', 'en-legal.html', '0.2', 'yearly', 'uk-legal.html'],
  ['privacidad.html', 'en-privacidad.html', '0.2', 'yearly', 'uk-privacidad.html'],
  ['cookies.html', 'en-cookies.html', '0.2', 'yearly', 'uk-cookies.html'],
  ['acoso.html', 'en-acoso.html', '0.3', 'yearly', 'uk-acoso.html'],
  ['amigos.html', 'en-amigos.html', '0.5', 'monthly', 'uk-amigos.html'],
];

const url = (f) => `${SITE}/${f === 'index.html' ? '' : f}`;
const entrada = (f, es, en, prio, freq, uk) => `  <url>
    <loc>${url(f)}</loc>
    <xhtml:link rel="alternate" hreflang="es" href="${url(es)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${url(en)}" />${uk ? `
    <xhtml:link rel="alternate" hreflang="uk" href="${url(uk)}" />` : ''}
    <xhtml:link rel="alternate" hreflang="x-default" href="${url(es)}" />
    <changefreq>${freq}</changefreq>
    <priority>${prio}</priority>
  </url>`;

const urls = PAGINAS.flatMap(([es, en, prio, freq, uk]) => [entrada(es, es, en, prio, freq, uk), entrada(en, es, en, prio, freq, uk), ...(uk ? [entrada(uk, es, en, prio, freq, uk)] : [])]);
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`, 'utf8');

let robots = readFileSync(join(ROOT, 'robots.txt'), 'utf8')
  .replace(/\n*# Sitemap: pendiente[^\n]*\n(# [^\n]*\n)*/g, '\n')
  .replace(/\n*Sitemap:[^\n]*\n*/g, '\n')
  .trimEnd();
writeFileSync(join(ROOT, 'robots.txt'), `${robots}\n\nSitemap: ${SITE}/sitemap.xml\n`, 'utf8');
console.log(`sitemap.xml generado (${urls.length} URLs) para ${SITE}`);
