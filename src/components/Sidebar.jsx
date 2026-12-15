import { microPosterFor } from '../lib/posters.js';

export default function Sidebar({ movies, title, promoUrl, categoriesFirst = false }) {
    const categories = (
        <div className="side-box">
            <div className="side-title">ໝວດໝູ່ (หมวดหมู่)</div>
            <ul className="side-list">
                <li><a href="/">ທັງໝົດ (ทั้งหมด)</a></li>
                <li><a href="/category/action/">ແອັກຊັນ (Action)</a></li>
                <li><a href="/category/horror/">ໜັງຜີ (Horror)</a></li>
                <li><a href="/category/anime/">ອະນິເມະ (Anime)</a></li>
                <li><a href="/category/series/">ຊີລີ້ (Series)</a></li>
                <li><a href="/category/drama/">ດຣາມ່າ (Drama)</a></li>
            </ul>
        </div>
    );
    return (
        <aside className={categoriesFirst ? 'movie-side' : 'sidebar'}>
            {categoriesFirst && categories}
            <div className="side-box">
                <div className="side-title">{title}</div>
                <ul className="side-list">
                    {movies.map((m) => (
                        <li key={m.id}>
                            <a href={`/movie/${m.slug}/`}>
                                <img src={microPosterFor(m)} alt={m.title} width={36} height={54} loading="lazy" /> <span>{m.title}</span>
                            </a>
                        </li>
                    ))}
                </ul>
            </div>
            {!categoriesFirst && categories}
            <a className="side-promo" href={promoUrl} target="_blank" rel="noreferrer">
                ສະໝັກສະມາຊິກ (สมัครสมาชิก)
                <span>ຮັບໜັງຄົມຊັດ HD ພາກໄທ ເຕັມເລື່ອງ ທຸກຮູບແບບ</span>
            </a>
        </aside>
    );
}
