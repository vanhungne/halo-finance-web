import { useEffect, useState } from "react";
import Header from "../components/header/headerComp.jsx";
import Footer from "../components/footer/Footer.jsx";
import EpicHero from "../components/home/EpicHero.jsx";
import BeforeAfterSection from "../components/home/BeforeAfterSection.jsx";
import CoreSolutionsShowcase from "../components/home/CoreSolutionsShowcase.jsx";
import CashbackShoppingSection from "../components/home/CashbackShoppingSection.jsx";
import RealAppFeatureGrid from "../components/home/RealAppFeatureGrid.jsx";
import CompetitorComparison from "../components/home/CompetitorComparison.jsx";
import ZeroFeeCommitment from "../components/home/ZeroFeeCommitment.jsx";
import SecurityCompliance from "../components/home/SecurityCompliance.jsx";
import WallOfLove from "../components/home/WallOfLove.jsx";
import FinancialHealthCheck from "../components/home/FinancialHealthCheck.jsx";
import FaqSection from "../components/home/FaqSection.jsx";
import ReadyToControlSection from "../components/home/ReadyToControlSection.jsx";
import StickyDownloadBar from "../components/home/StickyDownloadBar.jsx";
import QrDownloadModal from "../components/home/QrDownloadModal.jsx";
import HomePromoPopup from "../components/home/HomePromoPopup.jsx";
import "../styles/landingTheme.css";

export default function HomePage() {
  const [qrModalOpen, setQrModalOpen] = useState(false);

  useEffect(() => {
    // A full navigation from the tools or split-bills entry can resolve the
    // fragment before React has mounted the homepage. Align it once ready.
    const scrollToHash = () => {
      const id = window.location.hash.slice(1);
      if (!/^[a-z][a-z0-9-]{0,48}$/.test(id)) return;
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "instant" }));
    };
    scrollToHash();
    window.addEventListener("hashchange", scrollToHash);
    return () => window.removeEventListener("hashchange", scrollToHash);
  }, []);

  return (
    <div className="landing-page overflow-x-clip bg-white text-slate-900">
      <Header onOpenQr={() => setQrModalOpen(true)} />

      <main>
        <EpicHero onOpenQr={() => setQrModalOpen(true)} />
        <CoreSolutionsShowcase />
        <CashbackShoppingSection />
        <BeforeAfterSection />
        <RealAppFeatureGrid onOpenQr={() => setQrModalOpen(true)} />
        <CompetitorComparison />
        <ZeroFeeCommitment onOpenQr={() => setQrModalOpen(true)} />
        <SecurityCompliance />
        <WallOfLove />
        <FinancialHealthCheck />
        <FaqSection />
        <ReadyToControlSection onOpenQr={() => setQrModalOpen(true)} />
      </main>

      <Footer onOpenQr={() => setQrModalOpen(true)} />
      <StickyDownloadBar onOpenQr={() => setQrModalOpen(true)} />
      <QrDownloadModal isOpen={qrModalOpen} onClose={() => setQrModalOpen(false)} />
      <HomePromoPopup suppressed={qrModalOpen} />
    </div>
  );
}
