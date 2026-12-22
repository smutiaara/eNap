import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import HeroCarousel from "../components/home/heroCarousel";
import PopularStaysSection from "../components/home/popularStaysSection";
import SearchForm from "../components/home/searchForm";
import TenantInvitation from "../components/home/tenantInvitation";
import Footer from "../components/menubar/footer";
import Navbar from "../components/menubar/navbar";
import styles from "./home.module.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });

export default function Home() {
  return (
    <div lang="en" className={`${styles.home} ${jakarta.variable} ${dmSans.variable}`}>
      <Navbar />
      <main className={styles.main}>
        <HeroCarousel />
        <SearchForm />
        <PopularStaysSection />
        <TenantInvitation />
      </main>
      <Footer />
    </div>
  );
}
