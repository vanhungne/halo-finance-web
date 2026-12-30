import test from "node:test";
import assert from "node:assert/strict";
import {
  HOME_POPUP_DISMISS_STORAGE_KEY,
  dismissHomePopupForToday,
  filterEligibleWebPopupAds,
  getLocalDayKey,
  isHomePopupDismissedToday,
  pickEligibleWebPopupAd,
  resetHomePopupMemoryFallback,
} from "../src/utils/homePopupDismissal.mjs";

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => {
      map.set(key, String(val));
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

test("dismissHomePopupForToday suppresses popup for the rest of the same local calendar day and resets next day", () => {
  resetHomePopupMemoryFallback();
  const storage = createMockStorage();
  const todayMorning = new Date(2026, 11, 26, 9, 15, 0);
  const todayNight = new Date(2026, 11, 26, 23, 59, 59);
  const tomorrowMorning = new Date(2026, 11, 27, 0, 0, 1);

  assert.equal(getLocalDayKey(todayMorning), "2026-12-26");
  assert.equal(isHomePopupDismissedToday(storage, todayMorning), false);

  dismissHomePopupForToday(storage, "ad-popup-01", todayMorning);
  assert.ok(storage.getItem(HOME_POPUP_DISMISS_STORAGE_KEY));

  // Same day -> stays dismissed
  assert.equal(isHomePopupDismissedToday(storage, todayMorning), true);
  assert.equal(isHomePopupDismissedToday(storage, todayNight), true);

  // Next calendar day -> eligible to show again
  assert.equal(isHomePopupDismissedToday(storage, tomorrowMorning), false);
});

test("dismissHomePopupForToday falls back safely when localStorage throws in private browsing", () => {
  resetHomePopupMemoryFallback();
  const throwingStorage = {
    getItem: () => {
      throw new Error("QuotaExceededError");
    },
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
  };
  const now = new Date(2026, 11, 26, 14, 0, 0);

  assert.equal(isHomePopupDismissedToday(throwingStorage, now), false);
  dismissHomePopupForToday(throwingStorage, "ad-private", now);
  assert.equal(isHomePopupDismissedToday(throwingStorage, now), true);
  resetHomePopupMemoryFallback();
});

test("pickEligibleWebPopupAd selects WebPopup matching language and ignores AppSlide or unsafe URLs", () => {
  const ads = [
    {
      id: "slide-1",
      placement: "AppSlide",
      title: "App Slide Only",
      imageUrl: "https://cdn.example.com/slide.png",
      redirectUrl: "app://camera",
      locale: "all",
    },
    {
      id: "unsafe-popup",
      placement: "WebPopup",
      title: "Unsafe image",
      imageUrl: "http://insecure.example.com/popup.png",
      redirectUrl: "https://trolymuasam.vn/",
      locale: "vi-VN",
    },
    {
      id: "en-popup",
      placement: "WebPopup",
      title: "Cashback Deal",
      imageUrl: "https://cdn.example.com/en-popup.png",
      redirectUrl: "https://trolymuasam.vn/",
      locale: "en-US",
    },
    {
      id: "vi-popup",
      placement: "WebPopup",
      title: "Ưu đãi hoàn tiền",
      imageUrl: "https://cdn.example.com/vi-popup.png",
      redirectUrl: "https://trolymuasam.vn/",
      locale: "vi-VN",
    },
  ];

  const pickedVi = pickEligibleWebPopupAd(ads, "vi");
  assert.equal(pickedVi?.id, "vi-popup");

  const pickedEn = pickEligibleWebPopupAd(ads, "en");
  assert.equal(pickedEn?.id, "en-popup");
});

test("filterEligibleWebPopupAds returns all eligible WebPopup ads in order for multi-slide carousel and deduplicates", () => {
  const ads = [
    {
      id: "popup-1",
      placement: "WebPopup",
      imageUrl: "https://cdn.example.com/p1.png",
      redirectUrl: "https://trolymuasam.vn/",
      locale: "vi-VN",
    },
    {
      id: "popup-all",
      placement: "WebPopup",
      imageUrl: "https://cdn.example.com/p-all.png",
      redirectUrl: "https://trolytaichinh.vn/#features",
      locale: "all",
    },
    {
      id: "popup-1", // duplicate id should be skipped
      placement: "WebPopup",
      imageUrl: "https://cdn.example.com/p1.png",
      redirectUrl: "https://trolymuasam.vn/",
      locale: "vi-VN",
    },
    {
      id: "slide-ignored",
      placement: "AppSlide",
      imageUrl: "https://cdn.example.com/slide.png",
      redirectUrl: "https://trolytaichinh.vn/",
      locale: "all",
    },
    {
      id: "popup-en-only",
      placement: "WebPopup",
      imageUrl: "https://cdn.example.com/p-en.png",
      redirectUrl: "https://trolymuasam.vn/",
      locale: "en-US",
    },
  ];

  const viSlides = filterEligibleWebPopupAds(ads, "vi");
  assert.deepEqual(
    viSlides.map((s) => s.id),
    ["popup-1", "popup-all"]
  );

  const enSlides = filterEligibleWebPopupAds(ads, "en");
  assert.deepEqual(
    enSlides.map((s) => s.id),
    ["popup-all", "popup-en-only"]
  );
});
