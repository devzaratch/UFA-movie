import { catalogEntries, totalPages } from '../lib/catalog.js';
import { categoryPages } from '../lib/category-pages.js';

export const SITE = 'https://boengnang.vercel.app';

// Required for `output: 'export'`
export const dynamic = 'force-static';

export default function sitemap() {
    return [
        { url: `${SITE}/`, changeFrequency: 'daily', priority: 1 },
        { url: `${SITE}/updates/`, changeFrequency: 'daily' },
        { url: `${SITE}/privacy/`, changeFrequency: 'yearly', priority: 0.3 },
        { url: `${SITE}/contact/`, changeFrequency: 'yearly', priority: 0.3 },
        ...Object.keys(categoryPages).map((slug) => ({
            url: `${SITE}/category/${slug}/`,
            changeFrequency: 'weekly',
            priority: 0.7,
        })),
        ...Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) => ({
            url: `${SITE}/page/${i + 2}/`,
            changeFrequency: 'daily',
            priority: 0.4,
        })),
        ...catalogEntries.slice().reverse().map(({ slug, type }) => ({
            url: `${SITE}/movie/${slug}/`,
            changeFrequency: type === 'series' ? 'weekly' : 'monthly',
            priority: type === 'series' ? 0.9 : 0.8,
        })),
    ];
}
