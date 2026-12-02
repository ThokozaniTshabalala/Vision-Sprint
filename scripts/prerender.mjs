import fs from 'node:fs/promises';
import path from 'node:path';

const distDir = path.resolve('dist');
const baseTemplate = await fs.readFile(path.join(distDir, 'index.html'), 'utf8');

const routes = {
  '/': {
    title: 'Vision Sprint | Web, Mobile App & Digital Product Development',
    description: 'Vision Sprint designs and builds high-performance web and mobile applications, UI/UX experiences, and digital products for growing businesses.',
  },
  '/discuss-project': {
    title: 'Discuss Your Project | Vision Sprint',
    description: 'Tell Vision Sprint about your web, mobile app, UI/UX, or business analysis project and request a consultation.',
  },
  '/contact': {
    title: 'Contact Vision Sprint',
    description: 'Contact Vision Sprint to discuss web development, mobile apps, UI/UX design, and business analysis for your organisation.',
  },
};

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

for (const [route, seo] of Object.entries(routes)) {
  const canonical = route === '/contact'
    ? 'https://www.visionsprint.co.za/discuss-project'
    : `https://www.visionsprint.co.za${route === '/' ? '/' : route}`;
  let html = baseTemplate;
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(seo.title)}</title>`);
  html = html.replace(/\s*<meta name="description"[^>]*>/gi, '');
  html = html.replace(/\s*<link rel="canonical"[^>]*>/gi, '');
  html = html.replace(/\s*<meta property="og:(?:type|site_name|title|description|url|image|image:width|image:height)"[^>]*>/gi, '');
  html = html.replace(/\s*<meta name="twitter:[^"]+"[^>]*>/gi, '');

  const routeTags = `
    <meta name="description" content="${escapeHtml(seo.description)}" />
    <link rel="canonical" href="${canonical}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Vision Sprint" />
    <meta property="og:title" content="${escapeHtml(seo.title)}" />
    <meta property="og:description" content="${escapeHtml(seo.description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="https://www.visionsprint.co.za/og-cover.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(seo.title)}" />
    <meta name="twitter:description" content="${escapeHtml(seo.description)}" />
    <meta name="twitter:image" content="https://www.visionsprint.co.za/og-cover.png" />`;

  html = html.replace('<meta name="keywords"', `${routeTags}\n    <meta name="keywords"`);

  if (route === '/') {
    const schema = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': 'https://www.visionsprint.co.za/#organization',
          name: 'Vision Sprint',
          url: 'https://www.visionsprint.co.za/',
          logo: 'https://www.visionsprint.co.za/vision_sprint_logo123.png',
        },
        {
          '@type': 'ProfessionalService',
          '@id': 'https://www.visionsprint.co.za/#business',
          name: 'Vision Sprint',
          url: 'https://www.visionsprint.co.za/',
          description: seo.description,
          areaServed: 'South Africa',
        },
        {
          '@type': 'WebSite',
          '@id': 'https://www.visionsprint.co.za/#website',
          url: 'https://www.visionsprint.co.za/',
          name: 'Vision Sprint',
          publisher: { '@id': 'https://www.visionsprint.co.za/#organization' },
        },
      ],
    };
    html = html.replace('</head>', `    <script type="application/ld+json">${JSON.stringify(schema)}</script>\n  </head>`);
  }

  if (route === '/') {
    await fs.writeFile(path.join(distDir, 'index.html'), html);
  } else {
    const outDir = path.join(distDir, route.slice(1));
    await fs.mkdir(outDir, { recursive: true });
    await fs.writeFile(path.join(outDir, 'index.html'), html);
  }
}
