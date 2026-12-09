import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import Footer from "../../components/menubar/footer";
import Navbar from "../../components/menubar/navbar";
import { categories, categoryLabels } from "../../components/properties/popularProperties";
import home from "../home.module.css";
import { catalogHref, getCatalog, sortLabels } from "./catalog";
import CatalogGrid from "./catalogGrid";
import styles from "./catalog.module.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });
type Catalog = ReturnType<typeof getCatalog>;
type Search = PageProps<"/properties">["searchParams"];

export const metadata = { title: "Find Stays | eNap" };

function CategorySelect({ category }: { category: Catalog["filters"]["category"] }) {
  return (
    <label>Category
      <select name="category" defaultValue={category}>
        <option value="">All categories</option>
        {categories.map((item) => <option key={item} value={item}>{categoryLabels[item]}</option>)}
      </select>
    </label>
  );
}

function CatalogFilters({ filters }: { filters: Catalog["filters"] }) {
  return (
    <form action="/properties" className={styles.filters} aria-label="Filter stays">
      <label>Property name <input name="name" defaultValue={filters.name} maxLength={100} placeholder="e.g. Villa Sawah" /></label>
      <CategorySelect category={filters.category} />
      <label>Sort by
        <select name="sort" defaultValue={filters.sort}>
          {Object.entries(sortLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <button type="submit">Apply</button>
    </form>
  );
}

function Pagination({ catalog }: { catalog: Catalog }) {
  const { page, pages, filters } = catalog;
  if (pages < 2) return null;
  return (
    <nav className={styles.pagination} aria-label="Property results pages">
      {page > 1 && <Link href={catalogHref(filters, page - 1)}>Previous</Link>}
      {Array.from({ length: pages }, (_, i) => (
        <Link key={i} href={catalogHref(filters, i + 1)} aria-current={page === i + 1 ? "page" : undefined}>{i + 1}</Link>
      ))}
      {page < pages && <Link href={catalogHref(filters, page + 1)}>Next</Link>}
    </nav>
  );
}

async function CatalogContent({ searchParams }: { searchParams: Search }) {
  const catalog = getCatalog(await searchParams);
  return (
    <main className={styles.catalog}>
      <h1>{catalog.total} {catalog.total === 1 ? "stay" : "stays"} in Bali</h1>
      <p className={styles.description}>Find stays and compare nightly rates.</p>
      <CatalogFilters key={catalogHref(catalog.filters, 1)} filters={catalog.filters} />
      {catalog.total ? <CatalogGrid properties={catalog.properties} /> : (
        <p className={styles.empty}>No stays found. Try a different name or category.</p>
      )}
      <Pagination catalog={catalog} />
    </main>
  );
}

export default function PropertiesPage({ searchParams }: PageProps<"/properties">) {
  return (
    <div lang="en" className={`${home.home} ${styles.page} ${jakarta.variable} ${dmSans.variable}`}>
      <Navbar active="properties" />
      <Suspense fallback={<main className={styles.catalog}>Loading stays…</main>}>
        <CatalogContent searchParams={searchParams} />
      </Suspense>
      <Footer />
    </div>
  );
}
