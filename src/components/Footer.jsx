// Footer: gold border + category keyword links (plain <a> full navigation,
// same as the header — no client routing) + copyright.
import BottomNav from './BottomNav.jsx';

export default function Footer({ showNav = true }) {
    const links = [
        { label: 'ເບິ່ງໜັງອອນໄລນ໌', href: '/' },
        { label: 'ໜັງປີ 2025', href: '/?year=2025' },
        { label: 'ຊີຣີອອນໄລນ໌', href: '/category/series/' },
        { label: 'ໜັງແອັກຊັນ', href: '/category/action/' },
        { label: 'ໜັງຜີ', href: '/category/horror/' },
        { label: 'ກາຕູນ', href: '/category/anime/' },
        { label: 'ໜັງດຣາມ່າ', href: '/category/drama/' },
        { label: 'ນະໂຍບາຍຄວາມສ່ວນຕົວ (Privacy)', href: '/privacy/' },
        { label: 'ຕິດຕໍ່ເຮົາ (Contact)', href: '/contact/' },
        { label: 'ສະຖານະລະບົບ (Ops)', href: '/ops/' },
    ];

    return (
        <>
            <div id="footborder"></div>
            <footer className="footer-seo">
                <p style={{ marginBottom: 8 }}>
                    {links.map((l) => (
                        <a key={l.label} href={l.href}>{l.label}</a>
                    ))}
                </p>
                <p>
                    BOENGNANG ລວມໜັງອອນໄລນ໌ ແລະ ຊີຣີໃຫ້ເລືອກຕາມແນວທີ່ມັກ. ຄົ້ນຫາຊື່ເລື່ອງໄດ້ທັງພາສາລາວ ແລະ ພາສາໄທ.
                </p>
                <p className="copy">Copyright © 2025-2026 BOENGNANG. All Rights Reserved. | ເບິ່ງໜັງອອນໄລນ໌ຟຣີ</p>
            </footer>
            {showNav && <BottomNav />}
        </>
    );
}
