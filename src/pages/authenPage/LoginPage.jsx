import { useContext, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import images from "../../assets/image";
import BrandLogo from "../../components/common/BrandLogo";
import LanguageSwitcher from "../../components/common/LanguageSwitcher";
import { AuthContext } from "../../contexts/AuthSessionContext.js";
import { useLanguage } from "../../contexts/LanguageContext.jsx";
import { authSessionMessage } from "../../services/auth/sessionMessages";
import { createPkcePair, oauthLoginUrl, readOAuthReturn, savePendingVerifier, takePendingVerifier } from "../../services/auth/oauthPkce";
import "../../styles/landingTheme.css";

const Motion = motion;

function GoogleIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.09A6.9 6.9 0 0 1 5.49 12c0-.73.13-1.43.35-2.09V7.06H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.94l2.85-2.22.81-.63Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52Z" />
    </svg>
  );
}

function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "", rememberMe: true });
  const [loading, setLoading] = useState(false);
  const [errorCode, setErrorCode] = useState("");
  const [twoFactor, setTwoFactor] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const { auth, login, verifyTwoFactor, acceptOAuthCode, sessionError } = useContext(AuthContext);
  const { lang, isEnglish } = useLanguage();
  const activeErrorCode = errorCode || sessionError || "";
  const visibleError = activeErrorCode ? authSessionMessage(activeErrorCode, lang) : "";
  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    document.title = isEnglish ? "Admin Sign In | Trợ Lý Tài Chính" : "Đăng nhập quản trị | Trợ Lý Tài Chính";
  }, [isEnglish]);

  const handleChange = (event) => {
    const { name, type, checked, value } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setErrorCode("");

    try {
      if (twoFactor) await verifyTwoFactor({ challenge: twoFactor.challenge, otpCode: form.otpCode });
      else await login(form);
    } catch (err) {
      if (err.code === "AUTH_TWO_FACTOR_REQUIRED" && err.details?.challenge) {
        setTwoFactor(err.details);
        setForm((current) => ({ ...current, otpCode: "" }));
      }
      setErrorCode(err?.code || "AUTH_EXCHANGE_UNCERTAIN");
    } finally {
      setForm((current) => ({ ...current, password: "" }));
      setLoading(false);
    }
  };

  // The Google return carries a one-time code; only this tab's PKCE verifier can redeem it. Tokens in the address are never accepted.
  useEffect(() => {
    const { code, error: oauthError, present } = readOAuthReturn(window.location.search);
    if (present) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    if (oauthError) {
      const normalized = String(oauthError).trim().toLowerCase();
      setErrorCode(
        normalized === "access_denied" || normalized === "cancelled" || normalized === "oauth_failed"
          ? "AUTH_OAUTH_CANCELLED"
          : "AUTH_ACCOUNT_UNAVAILABLE",
      );
      return;
    }
    if (!code || typeof acceptOAuthCode !== "function") return;
    const codeVerifier = takePendingVerifier(window.sessionStorage);
    if (!codeVerifier) {
      setErrorCode("AUTH_EXCHANGE_UNCERTAIN");
      return;
    }
    setLoading(true);
    setErrorCode("");
    void acceptOAuthCode({ code, codeVerifier })
      .catch((err) => {
        setErrorCode(err?.code || "AUTH_EXCHANGE_UNCERTAIN");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [acceptOAuthCode]);

  useEffect(() => {
    const roles = auth?.roleName;
    const isAdmin = (Array.isArray(roles) ? roles : [roles]).includes("Admin");
    if (isAdmin) {
      const requested = typeof location.state?.from === "string" ? location.state.from : "";
      const destination = /^\/admin(?:-v2)?(?:\/|\?|$)/.test(requested) ? requested : "/admin";
      navigate(destination, { replace: true });
    }
  }, [auth, location.state, navigate]);

  const twoFactorMethod = twoFactor?.method || twoFactor?.twoFactorMethod;

  return (
    <div className="landing-page flex min-h-[100svh] flex-col bg-[#EBF4FE] text-slate-900">
      {/* Top Sticky Header matching Home Page (#A4E5FD) */}
      <header className="sticky top-0 z-40 w-full border-b border-[#087C9C]/20 bg-[#A4E5FD]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-16 lg:h-[68px] w-full max-w-screen-2xl items-center justify-between px-4 sm:px-8 lg:px-12">
          <Link
            to="/"
            className="group flex items-center shrink-0"
            aria-label={isEnglish ? "Trợ Lý Tài Chính - Home" : "Trợ Lý Tài Chính - Trang chủ"}
          >
            <BrandLogo variant="header" coinSrc={images.logo} />
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-[#087C9C]/25 bg-white/75 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[#087C9C] sm:inline-flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-65" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
              </span>
              {isEnglish ? "Encrypted Session" : "Phiên bảo mật AES-256"}
            </div>

            <LanguageSwitcher variant="header" />

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#087C9C]/30 bg-white/75 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 transition hover:border-[#087C9C]/60 hover:bg-white hover:text-[#087C9C]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{isEnglish ? "Back to Home" : "Trang chủ"}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Canvas matching EpicHero (#EBF4FE + subtle dot grid + editorial typography) */}
      <main className="relative flex flex-1 items-center overflow-hidden py-8 sm:py-12 lg:py-14">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(#0068ff12_1px,transparent_1px)] [background-size:28px_28px] opacity-70" />
          <div className="absolute -top-32 right-[10%] h-96 w-96 rounded-full bg-sky-200/45 blur-3xl" />
          <div className="absolute -bottom-32 left-[8%] h-96 w-96 rounded-full bg-blue-200/40 blur-3xl" />
        </div>

        <div className="relative z-10 mx-auto grid w-full max-w-screen-2xl grid-cols-1 items-center gap-10 px-4 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-12">
          {/* Left Editorial Column (Matches EpicHero Dual-Tone Navy & Gold Headline) */}
          <Motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5 lg:col-span-7 lg:pl-4 xl:pl-8"
          >
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#0065C9]/20 bg-white/90 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#0065C9]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {isEnglish ? "SYSTEM ADMINISTRATION • ADMIN PORTAL" : "CỔNG QUẢN TRỊ HỆ THỐNG • ADMIN PORTAL"}
            </span>

            <h1 className="text-[2rem] sm:text-[2.6rem] xl:text-[3.15rem] leading-[1.16] tracking-[-0.035em] flex flex-col gap-1">
              {isEnglish ? (
                <>
                  <span>
                    <span className="font-extrabold text-[#C97E10]">Manage</span>{" "}
                    <span className="font-semibold text-[#0A1F44]">your platform</span>
                  </span>
                  <span className="font-semibold text-[#0A1F44]">securely & transparently,</span>
                  <span>
                    <span className="font-semibold text-[#0A1F44]">with</span>{" "}
                    <span className="font-extrabold text-[#C97E10]">Trợ Lý Tài Chính.</span>
                  </span>
                </>
              ) : (
                <>
                  <span>
                    <span className="font-extrabold text-[#C97E10]">Điều hành</span>{" "}
                    <span className="font-semibold text-[#0A1F44]">hệ thống</span>
                  </span>
                  <span className="font-semibold text-[#0A1F44]">minh bạch & an toàn,</span>
                  <span>
                    <span className="font-semibold text-[#0A1F44]">cùng</span>{" "}
                    <span className="font-extrabold text-[#C97E10]">Trợ Lý Tài Chính.</span>
                  </span>
                </>
              )}
            </h1>

            <p className="max-w-xl text-[15.5px] sm:text-[16.5px] leading-relaxed text-[#475467]">
              {isEnglish
                ? "Control user accounts, customize Mobile Home Slide Carousel campaigns, publish financial articles, manage service packages, and review system audit logs in one unified workspace."
                : "Quản lý tài khoản người dùng, tùy chỉnh Slide Carousel trên Trang chủ ứng dụng, xuất bản bài viết, cấu hình gói dịch vụ và theo dõi nhật ký vận hành tập trung."}
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-1 text-xs sm:text-[13.5px] font-medium text-[#475467]">
              <span className="inline-flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
                <span>
                  {isEnglish ? "Custom Slide Carousel & CMS" : "Tùy chỉnh Slide Carousel & CMS"}
                </span>
              </span>

              <span className="inline-flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-blue-100 text-blue-700 shrink-0">
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
                <span>
                  {isEnglish ? "2FA & Role-based access" : "Xác thực 2 lớp & Phân quyền Admin"}
                </span>
              </span>

              <span className="inline-flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-indigo-100 text-indigo-700 shrink-0">
                  <ShieldCheck className="h-3 w-3 stroke-[2.5]" />
                </span>
                <span>
                  {isEnglish ? "Immutable operation audit" : "Nhật ký kiểm toán minh bạch"}
                </span>
              </span>
            </div>
          </Motion.div>

          {/* Right Sign-In Form Card (Clean White Editorial Surface) */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <Motion.section
              initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[460px] rounded-2xl border border-[#dfe5ef] bg-white p-6 sm:p-8 shadow-[0_20px_55px_-24px_rgba(10,31,68,0.16)]"
              aria-labelledby="login-title"
            >
              <div className="mb-6">
                <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#0065C9]/20 bg-[#EBF4FE] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#0065C9]">
                  <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEnglish ? "Admin Workspace" : "Đăng nhập Quản trị"}</span>
                </div>
                <h2 id="login-title" className="text-2xl sm:text-[27px] font-extrabold tracking-[-0.03em] text-[#0A1F44]">
                  {isEnglish ? "Welcome back" : "Chào mừng trở lại"}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475467]">
                  {isEnglish
                    ? "Sign in with your administrator account to continue."
                    : "Vui lòng đăng nhập bằng tài khoản Admin để bắt đầu quản lý."}
                </p>
              </div>

              <form className="space-y-4" onSubmit={handleSubmit}>
                {twoFactor ? (
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-[#0A1F44]">
                      {isEnglish
                        ? twoFactorMethod === "authenticator"
                          ? "Authenticator app code"
                          : "SMS verification code"
                        : `Mã xác thực ${twoFactorMethod === "authenticator" ? "trong ứng dụng" : "qua SMS"}`}
                    </span>
                    <input
                      name="otpCode"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      placeholder={isEnglish ? "Enter 6-digit verification code" : "Nhập mã xác thực 6 số"}
                      autoComplete="one-time-code"
                      value={form.otpCode ?? ""}
                      onChange={handleChange}
                      required
                      autoFocus
                      className="h-12 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 text-base font-semibold tracking-widest text-slate-900 !outline-none focus:!outline-none focus-visible:!outline-none transition placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#0065C9] focus:bg-white focus:ring-4 focus:ring-[#0065C9]/10"
                    />
                  </label>
                ) : (
                  <>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-semibold text-[#0A1F44]">
                        {isEnglish ? "Administrator email" : "Email quản trị"}
                      </span>
                      <div className="group relative flex items-center">
                        <Mail className="pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-slate-400 transition group-focus-within:text-[#0065C9]" />
                        <input
                          name="email"
                          type="email"
                          autoComplete="username"
                          placeholder="admin@trolytaichinh.vn"
                          value={form.email}
                          onChange={handleChange}
                          className="h-12 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-4 text-sm sm:text-base text-slate-900 !outline-none focus:!outline-none focus-visible:!outline-none transition placeholder:text-slate-400 focus:border-[#0065C9] focus:bg-white focus:ring-4 focus:ring-[#0065C9]/10"
                          required
                        />
                      </div>
                    </label>

                    <label className="block">
                      <span className="mb-1.5 block text-sm font-semibold text-[#0A1F44]">
                        {isEnglish ? "Password" : "Mật khẩu"}
                      </span>
                      <div className="group relative flex items-center">
                        <LockKeyhole className="pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-slate-400 transition group-focus-within:text-[#0065C9]" />
                        <input
                          name="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          placeholder={isEnglish ? "Enter your password" : "Nhập mật khẩu của bạn"}
                          value={form.password}
                          onChange={handleChange}
                          className="h-12 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-11 text-sm sm:text-base text-slate-900 !outline-none focus:!outline-none focus-visible:!outline-none transition placeholder:text-slate-400 focus:border-[#0065C9] focus:bg-white focus:ring-4 focus:ring-[#0065C9]/10"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((current) => !current)}
                          className="absolute right-2 grid h-8 w-8 place-items-center rounded-lg text-slate-400 !outline-none focus-visible:ring-2 focus-visible:ring-[#0065C9]/30 transition hover:bg-slate-100 hover:text-[#0065C9]"
                          aria-label={
                            showPassword
                              ? isEnglish
                                ? "Hide password"
                                : "Ẩn mật khẩu"
                              : isEnglish
                                ? "Show password"
                                : "Hiện mật khẩu"
                          }
                        >
                          {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                        </button>
                      </div>
                    </label>

                    <div className="flex items-center justify-between gap-3 pt-0.5">
                      <label className="flex cursor-pointer items-center gap-2 text-xs sm:text-sm font-medium text-[#475467]">
                        <input
                          name="rememberMe"
                          type="checkbox"
                          checked={form.rememberMe}
                          onChange={handleChange}
                          className="h-4 w-4 rounded border-slate-300 accent-[#0065C9]"
                        />
                        {isEnglish ? "Keep me signed in" : "Duy trì đăng nhập"}
                      </label>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {isEnglish ? "Protected" : "Bảo mật"}
                      </span>
                    </div>
                  </>
                )}

                <AnimatePresence initial={false}>
                  {visibleError && (
                    <Motion.div
                      initial={{ opacity: 0, height: 0, y: -4 }}
                      animate={{ opacity: 1, height: "auto", y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -4 }}
                      className="overflow-hidden"
                      role="alert"
                    >
                      <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-relaxed text-rose-700">
                        <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-rose-600" />
                        <span>{visibleError}</span>
                      </div>
                    </Motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  disabled={loading}
                  className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0A1F44] px-6 text-sm sm:text-base font-bold text-white shadow-sm transition-all hover:bg-[#0065C9] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <LoaderCircle className="h-4.5 w-4.5 animate-spin" />
                      <span>{isEnglish ? "Verifying..." : "Đang xác thực..."}</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {twoFactor
                          ? isEnglish
                            ? "Verify code"
                            : "Xác nhận mã"
                          : isEnglish
                            ? "Sign in to Admin"
                            : "Đăng nhập hệ thống"}
                      </span>
                      <ArrowRight className="h-4.5 w-4.5 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>
              </form>

              {twoFactor && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setTwoFactor(null);
                    setErrorCode("");
                    setForm((current) => ({ ...current, otpCode: "" }));
                  }}
                  className="mt-3 text-sm font-semibold text-[#0065C9] hover:underline disabled:opacity-60"
                >
                  {isEnglish ? "Use another account" : "Dùng tài khoản khác"}
                </button>
              )}

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    {isEnglish ? "Or continue with" : "Hoặc tiếp tục với"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  setErrorCode("");
                  try {
                    const { verifier, challenge } = await createPkcePair();
                    savePendingVerifier(window.sessionStorage, verifier);
                    window.location.assign(oauthLoginUrl({ returnUrl: `${window.location.origin}/login`, challenge }));
                  } catch {
                    setLoading(false);
                    setErrorCode("AUTH_OAUTH_UNAVAILABLE");
                  }
                }}
                className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white text-sm sm:text-base font-semibold text-slate-800 transition hover:border-[#0065C9]/45 hover:bg-[#F8FAFC] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                <GoogleIcon />
                <span>{isEnglish ? "Sign in with Google" : "Đăng nhập bằng Google"}</span>
              </button>

              <div className="mt-5 text-center">
                <Link
                  to="/"
                  className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#475467] transition hover:text-[#0065C9]"
                >
                  <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                  <span>{isEnglish ? "Back to landing page" : "Quay về trang giới thiệu"}</span>
                </Link>
              </div>
            </Motion.section>
          </div>
        </div>
      </main>
    </div>
  );
}

export default LoginPage;
