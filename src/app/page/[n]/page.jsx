import Header from '../../../components/Header.jsx';
import Footer from '../../../components/Footer.jsx';
import Pagination from '../../../components/Pagination.jsx';
import MovieCard from '../../../components/MovieCard.jsx';
import { catalogEntries, totalPages, pageSlice } from '../../../lib/catalog.js';
import { PER_PAGE, pageHref } from '../../../lib/paging.js';
import { SITE } from '../../sitemap.js';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
    return Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) => ({ n: String(i + 2) }));
}

export async function generateMetadata({ params }) {
    const n = Number((await params).n);
    const title = `ໜ້າ ${n}/${totalPages} ລວມໜັງໃໝ່ ເບິ່ງໜັງອອນໄລນ໌ຟຣີ | BOENGNANG`;
    const description = `ລວມໜັງໃໝ່ ໜ້າ ${n} ເບິ່ງໜັງອອນໄລນ໌ຟຣີ ຄົມຊັດ HD ພາກໄທ ເຕັມເລື່ອງ ທີ່ BOENGNANG`;
    return {
        title,
        description,
        alternates: { canonical: `${SITE}/page/${n}/` },
        openGraph: { title, description, type: 'website' },
    };
}

export default async function CatalogPage({ params }) {
    const n = Number((await params).n);
    const list = pageSlice(n);

    return (
        <>
            {/* prev/next tell crawlers how the catalog is paginated */}
            <link rel="prev" href={pageHref(n - 1)} />
            {n < totalPages && <link rel="next" href={pageHref(n + 1)} />}
            <Header total={catalogEntries.length} />

            <div className="wrap">
                <div className="layout">
                    <div className="content">
                        <div className="seo-box page-head">
                            <h1>
                                ລວມໜັງໃໝ່ ໜ້າ {n}/{totalPages} (รวมหนังใหม่ หน้า {n})
                            </h1>
                            <p>
                                ໜັງອອນໄລນ໌ ອັບເດດໃໝ່ ລຽງຈາກໃໝ່ໄປເກົ່າ ໜ້າລະ {PER_PAGE} ເລື່ອງ —{' '}
                                <a href="/">ກັບໜ້າທຳອິດ (กลับหน้าแรก)</a>
                            </p>
                        </div>

                        <div className="movie-grid">
                            {list.map((m) => (
                                <MovieCard key={m.id} m={m} />
                            ))}
                        </div>

                        <Pagination current={n} total={totalPages} />
                    </div>
                </div>
            </div>

            <Footer />
        </>
    );
}
