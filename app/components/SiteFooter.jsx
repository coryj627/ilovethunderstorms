import Link from "next/link";

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <div className="site-footer">
      <div className="site-footer-inner">
        <p>© {year} Starting Blind</p>
        <ul>
          <li>
            <Link href="/" style={{ fontSize: '10px', padding: '1px 2px', display: 'inline-block' }}>Home</Link>
          </li>
          <li>
            <Link href="/stats" style={{ fontSize: '10px', padding: '1px 2px', display: 'inline-block' }}>Data</Link>
          </li>
          <li>
            <Link href="/shop" style={{ fontSize: '10px', padding: '1px 2px', display: 'inline-block' }}>Shop</Link>
          </li>
          <li>
            <Link href="/cart" style={{ fontSize: '10px', padding: '1px 2px', display: 'inline-block' }}>Cart</Link>
          </li>
          <li>
            <Link href="/outreach" style={{ fontSize: '10px', padding: '1px 2px', display: 'inline-block' }}>Outreach</Link>
          </li>
        </ul>
      </div>
    </div>
  );
}
