// Site header: notice bar (optional), logo + white pill search, social icons, horizontal nav.
// Filter links are plain <a> so landing on the homepage always does a full load
// and the grid reads ?cat= / ?year= from the URL on mount. Search is the only
// interactive control, extracted into the small client component below.
import Link from 'next/link';
import SearchBox from './SearchBox.jsx';

export default function Header({ total = null }) {
    const navItems = [
        { label: 'ໜ້າທຳອິດ', href: '/' },
        { label: '♡ ຄັງຂອງຂ້ອຍ', href: '/#library' },
        { label: 'ອັບເດດລ່າສຸດ', href: '/updates/' },
        { label: 'ໜັງປີ 2025', href: '/?year=2025' },
        { label: 'ໜັງປີ 2024', href: '/?year=2024' },
        { label: 'ຊີຣີອອນໄລນ໌', href: '/category/series/' },
        { label: 'ໜັງແອັກຊັນ', href: '/category/action/' },
        { label: 'ໜັງຜີ', href: '/category/horror/' },
        { label: 'ກາຕູນ', href: '/category/anime/' },
        { label: 'ດຣາມ່າ (Drama)', href: '/category/drama/' },
    ];

    return (
        <>
            {total !== null && (
                <div className="notice">
                    BOENGNANG ລວມໜັງ ແລະ ຊີຣີ {total} ເລື່ອງ
                </div>
            )}

            <header className="header">
                <Link href="/" className="logo">
                    <img src="/favicon.png" alt="BOENGNANG" loading="eager" />
                </Link>
                <SearchBox />
                <div className="social-icons">
                    <a href="#" aria-label="Facebook"><i className="fab fa-facebook" style={{ color: '#1877f2' }}></i></a>
                    <a href="#" aria-label="Twitter / X"><i className="fab fa-twitter" style={{ color: '#fff' }}></i></a>
                    <a href="#" aria-label="RSS"><i className="fas fa-rss" style={{ color: '#ff8c00' }}></i></a>
                </div>
            </header>

            <nav className="mainnav">
                {navItems.map((item) => (
                    <a key={item.label} href={item.href}>{item.label}</a>
                ))}
            </nav>
        </>
    );
}
