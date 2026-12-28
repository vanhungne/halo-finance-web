import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useLanguage } from "../../contexts/LanguageContext.jsx";
import { getWebPopupAdsApi, trackAdvertiseClickApi } from "../../services/advertise/index.js";
import {
  dismissHomePopupForToday,
  filterEligibleWebPopupAds,
  isHomePopupDismissedToday,
} from "../../utils/homePopupDismissal.mjs";
import "./homePromoPopup.css";

const Motion = motion;
const AUTO_ADVANCE_MS = 4500;
const SWIPE_THRESHOLD_PX = 42;

const slideVariants = {
  enter: (dir) => ({
    opacity: 0,
    x: dir > 0 ? 36 : dir < 0 ? -36 : 0,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (dir) => ({
    opacity: 0,
    x: dir > 0 ? -36 : dir < 0 ? 36 : 0,
  }),
};

export default function HomePromoPopup({ suppressed = false }) {
  const { lang, isEnglish } = useLanguage();
  const reduceMotion = useReducedMotion();
  const [slides, setSlides] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState(0);
  const [naturalSizes, setNaturalSizes] = useState({});
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);

  const touchStartRef = useRef(null);
  const swipedRef = useRef(false);

  const safeStorage = typeof window !== "undefined" ? window.localStorage : null;
  const slideCount = slides.length;
  const safeIndex = slideCount > 0 ? ((activeIndex % slideCount) + slideCount) % slideCount : 0;
  const activeAd = slideCount > 0 ? slides[safeIndex] : null;
  const isCarousel = slideCount > 1;

  const recordNaturalSize = useCallback((adKey, width, height) => {
    if (!adKey || !(width > 0) || !(height > 0)) return;
    setNaturalSizes((prev) => {
      const existing = prev[adKey];
      if (existing && existing.width === width && existing.height === height) {
        return prev;
      }
      return { ...prev, [adKey]: { width, height } };
    });
  }, []);

  const handleDismissToday = useCallback(() => {
    dismissHomePopupForToday(safeStorage, activeAd?.id ?? null);
    setVisible(false);
  }, [activeAd?.id, safeStorage]);

  const handleOpenOffer = useCallback(
    (event) => {
      if (swipedRef.current) {
        event.preventDefault();
        swipedRef.current = false;
        return;
      }
      if (activeAd?.id) {
        void trackAdvertiseClickApi(activeAd.id);
      }
      dismissHomePopupForToday(safeStorage, activeAd?.id ?? null);
      setVisible(false);
    },
    [activeAd?.id, safeStorage]
  );

  const goToSlide = useCallback(
    (nextIndex, directionHint = 0) => {
      if (slideCount <= 1) return;
      const normalized = ((nextIndex % slideCount) + slideCount) % slideCount;
      setSlideDirection(directionHint);
      setActiveIndex(normalized);
    },
    [slideCount]
  );

  const goPrev = useCallback(() => {
    if (slideCount <= 1) return;
    setSlideDirection(-1);
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  const goNext = useCallback(() => {
    if (slideCount <= 1) return;
    setSlideDirection(1);
    setActiveIndex((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  useEffect(() => {
    if (isHomePopupDismissedToday(safeStorage)) {
      setSlides([]);
      setActiveIndex(0);
      setVisible(false);
      return undefined;
    }

    const controller = new AbortController();
    let revealTimer = null;
    let cancelled = false;

    getWebPopupAdsApi({
      locale: isEnglish ? "en-US" : "vi-VN",
      signal: controller.signal,
    })
      .then((items) => {
        if (cancelled || controller.signal.aborted || isHomePopupDismissedToday(safeStorage)) {
          return;
        }
        const eligibleList = filterEligibleWebPopupAds(items, lang);
        if (eligibleList.length === 0) {
          setSlides([]);
          setActiveIndex(0);
          setVisible(false);
          return;
        }

        // Preload slides; reveal popup as soon as the first valid image loads
        let revealed = false;
        const brokenKeys = new Set();

        const tryRevealFirstValid = (validSlides) => {
          if (revealed || cancelled || controller.signal.aborted || isHomePopupDismissedToday(safeStorage)) {
            return;
          }
          if (validSlides.length === 0) {
            setSlides([]);
            setVisible(false);
            return;
          }
          revealed = true;
          setSlides(validSlides);
          setActiveIndex(0);
          setSlideDirection(0);
          revealTimer = window.setTimeout(() => {
            if (!cancelled && !isHomePopupDismissedToday(safeStorage)) {
              setVisible(true);
            }
          }, 220);
        };

        eligibleList.forEach((ad, idx) => {
          const probe = new window.Image();
          probe.onload = () => {
            if (cancelled) return;
            recordNaturalSize(ad.key, probe.naturalWidth, probe.naturalHeight);
            if (!revealed && idx === 0) {
              tryRevealFirstValid(eligibleList.filter((item) => !brokenKeys.has(item.key)));
            } else if (!revealed && brokenKeys.size > 0) {
              const firstRemaining = eligibleList.find((item) => !brokenKeys.has(item.key));
              if (firstRemaining?.key === ad.key) {
                tryRevealFirstValid(eligibleList.filter((item) => !brokenKeys.has(item.key)));
              }
            }
          };
          probe.onerror = () => {
            if (cancelled) return;
            brokenKeys.add(ad.key);
            setSlides((prev) => prev.filter((item) => item.key !== ad.key));
            if (!revealed && brokenKeys.size === eligibleList.length) {
              setSlides([]);
              setVisible(false);
            }
          };
          probe.src = ad.imageUrl;
        });
      })
      .catch(() => {
        // Silent no-op when offline or no active popup exists.
      });

    return () => {
      cancelled = true;
      controller.abort();
      if (revealTimer) window.clearTimeout(revealTimer);
    };
  }, [isEnglish, lang, recordNaturalSize, safeStorage]);

  const showModal = Boolean(visible && activeAd && !suppressed);

  // Auto-advance slides when 2+ ads exist (paused on hover/focus/touch or reduced-motion)
  useEffect(() => {
    if (!showModal || !isCarousel || paused || reduceMotion) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      goNext();
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [goNext, isCarousel, paused, reduceMotion, showModal]);

  // Keyboard navigation (Escape to dismiss for today, Left/Right arrows to switch slides)
  useEffect(() => {
    if (!showModal) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleDismissToday();
      } else if (isCarousel && event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (isCarousel && event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [goNext, goPrev, handleDismissToday, isCarousel, showModal]);

  const activeNaturalSize = activeAd ? naturalSizes[activeAd.key] : null;
  const hasRatio = Boolean(activeNaturalSize?.width > 0 && activeNaturalSize?.height > 0);

  const aspectVars = useMemo(() => {
    if (!hasRatio || !activeNaturalSize) return undefined;
    const ratio = Number((activeNaturalSize.width / activeNaturalSize.height).toFixed(5));
    return {
      "--popup-ratio": String(ratio),
      "--popup-aspect": `${activeNaturalSize.width} / ${activeNaturalSize.height}`,
    };
  }, [activeNaturalSize, hasRatio]);

  const handleTouchStart = (event) => {
    if (!isCarousel) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    swipedRef.current = false;
    setPaused(true);
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event) => {
    if (!isCarousel || !touchStartRef.current) {
      setPaused(false);
      return;
    }
    const touch = event.changedTouches?.[0];
    const start = touchStartRef.current;
    touchStartRef.current = null;
    setPaused(false);
    if (!touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy) * 1.2) {
      swipedRef.current = true;
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
      window.setTimeout(() => {
        swipedRef.current = false;
      }, 250);
    }
  };

  return (
    <AnimatePresence>
      {showModal && (
        <Motion.div
          key="home-promo-popup-backdrop"
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={handleDismissToday}
          className="home-promo-popup-backdrop"
          role="dialog"
          aria-modal="true"
          aria-roledescription={isCarousel ? "carousel" : undefined}
          aria-label={
            activeAd.title ||
            (isEnglish ? "Promotional banner" : "Quảng cáo nổi bật")
          }
        >
          <Motion.div
            key="home-promo-popup-shell"
            initial={
              reduceMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.94, y: 12 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 6 }
            }
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(event) => event.stopPropagation()}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            className="home-promo-popup-shell"
          >
            {/* Responsive Close Button: dismisses the entire popup for the rest of today */}
            <button
              type="button"
              onClick={handleDismissToday}
              aria-label={
                isEnglish
                  ? "Close popup for today"
                  : "Đóng quảng cáo trong ngày hôm nay"
              }
              className="home-promo-popup-close"
            >
              <X className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
            </button>

            {/* Pure CSS Aspect-Ratio Responsive Image Frame */}
            <div
              className="home-promo-popup-frame"
              data-has-ratio={hasRatio ? "true" : "false"}
              style={aspectVars}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={() => {
                touchStartRef.current = null;
                setPaused(false);
              }}
            >
              <AnimatePresence initial={false} mode="wait" custom={slideDirection}>
                <Motion.div
                  key={activeAd.key}
                  custom={slideDirection}
                  variants={reduceMotion ? undefined : slideVariants}
                  initial={reduceMotion ? false : "enter"}
                  animate="center"
                  exit={reduceMotion ? undefined : "exit"}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="home-promo-popup-slide"
                >
                  <a
                    href={activeAd.redirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleOpenOffer}
                    className="home-promo-popup-link focus-visible:outline-none"
                  >
                    <img
                      src={activeAd.imageUrl}
                      alt={
                        activeAd.title ||
                        (isEnglish
                          ? `Promotional banner ${safeIndex + 1} of ${slideCount}`
                          : `Hình ảnh chương trình nổi bật ${safeIndex + 1}/${slideCount}`)
                      }
                      onLoad={(event) => {
                        const { naturalWidth: w, naturalHeight: h } = event.currentTarget;
                        recordNaturalSize(activeAd.key, w, h);
                      }}
                      className="home-promo-popup-img"
                      draggable={false}
                    />
                  </a>
                </Motion.div>
              </AnimatePresence>

              {/* Multi-Ad Carousel Controls (automatically hidden when only 1 ad exists) */}
              {isCarousel && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label={isEnglish ? "Previous banner" : "Ảnh trước"}
                    className="home-promo-popup-nav home-promo-popup-nav--prev"
                  >
                    <ChevronLeft className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={goNext}
                    aria-label={isEnglish ? "Next banner" : "Ảnh tiếp theo"}
                    className="home-promo-popup-nav home-promo-popup-nav--next"
                  >
                    <ChevronRight className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
                  </button>

                  <div
                    className="home-promo-popup-dots"
                    role="tablist"
                    aria-label={isEnglish ? "Popup slides" : "Danh sách ảnh quảng cáo"}
                  >
                    {slides.map((slide, idx) => {
                      const isCurrent = idx === safeIndex;
                      return (
                        <button
                          key={slide.key}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          aria-current={isCurrent ? "true" : undefined}
                          aria-label={
                            isEnglish
                              ? `Go to banner ${idx + 1} of ${slideCount}`
                              : `Xem quảng cáo ${idx + 1}/${slideCount}`
                          }
                          onClick={() =>
                            goToSlide(idx, idx > safeIndex ? 1 : idx < safeIndex ? -1 : 0)
                          }
                          className="home-promo-popup-dot"
                        />
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}
