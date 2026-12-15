import Header from '../../../components/Header.jsx';
import Footer from '../../../components/Footer.jsx';
import MovieCard from '../../../components/MovieCard.jsx';
import { catalogEntries } from '../../../lib/catalog.js';
import { categoryPages } from '../../../lib/category-pages.js';

export const dynamicParams = false;

export function generateStaticParams() {
    return Object.keys(categoryPages).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const { heading, description } = categoryPages[slug];
    const title = `${heading} | BOENGNANG`;
    const url = `/category/${slug}/`;
    return {
        title, description,
        alternates: { canonical: url },
        openGraph: { title, description, url, locale: 'lo_LA', images: ['/og/default.jpg'] },
    };
}

export default async function CategoryPage({ params }) {
    const { slug } = await params;
    const { heading, description, category, guide, picks } = categoryPages[slug];
    const entries = catalogEntries.filter((movie) => movie.category === category);
    const featured = picks.map(id => entries.find(m => m.id === id)).filter(Boolean);
    return (
        <>
            <Header total={catalogEntries.length} />
            <main className="wrap">
                <div className="seo-box">
                    <h1>{heading}</h1>
                    <p>{description}</p>
                    {featured.length === picks.length && (
                        <>
                            <p>{guide}</p>
                            <ul>{featured.map(m => <li key={m.id}><a href={`/movie/${m.slug}/`}>{m.title}</a></li>)}</ul>
                        </>
                    )}
                </div>
                <div className="movie-grid">
                    {entries.map((movie) => <MovieCard key={movie.id} m={movie} />)}
                </div>
            </main>
            <Footer />
        </>
    );
}
