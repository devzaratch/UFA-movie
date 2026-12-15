// Only catalog fields cross the HomeGrid client boundary. Playback data stays on title pages.
import { movieDatabase } from '../data/movies.js';
import { DEAD_IDS } from '../data/dead-links.js';
import { DUPLICATE_TO_CANONICAL } from '../data/duplicates.js';
import { posterFor, microPosterFor } from './posters.js';
import { categoryOf } from './category.js';
import { slugify, yearOf } from './slug.js';
import { PER_PAGE } from './paging.js';

export const liveMovies = movieDatabase.filter(m => !DEAD_IDS.has(m.id) && !DUPLICATE_TO_CANONICAL[m.id]);

export const catalogEntries = liveMovies
    .map((m) => ({
        id: m.id,
        title: m.title,
        quality: m.quality,
        rating: m.rating,
        type: m.type,
        slug: slugify(m.id, m.title),
        year: yearOf(m.title),
        category: categoryOf(m),
        poster: posterFor(m),
        micro: microPosterFor(m),
    }))
    .reverse();

export const totalPages = Math.max(1, Math.ceil(catalogEntries.length / PER_PAGE));

// 1-based page slice (page 1 = newest titles).
export const pageSlice = (n) => catalogEntries.slice((n - 1) * PER_PAGE, n * PER_PAGE);
