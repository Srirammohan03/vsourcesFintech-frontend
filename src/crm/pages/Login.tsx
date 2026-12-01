import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";
import crmApi from "../../services/crmApi";

const LOGO_URL = "/assets/images/fintech-logo.webp";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const login = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email address and password.");
      return;
    }

    try {
      setLoading(true);

      const res = await crmApi.post("/auth/login", {
        email: email.trim(),
        password,
      });

      localStorage.setItem("token", res.data.token);

      localStorage.setItem("user", JSON.stringify(res.data.user));

      window.location.href = "/crm/dashboard";
    } catch (err: unknown) {
      const message = isAxiosError<{ message?: string }>(err)
        ? err.response?.data?.message
        : undefined;

      setError(message || "Invalid email address or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen min-h-[100dvh] w-full bg-white lg:grid lg:grid-cols-2">
      <section className="relative hidden min-h-[100dvh] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#ED1C24] via-[#DC101B] to-[#B60018] px-10 py-10 text-white lg:flex xl:px-16 xl:py-11 2xl:px-20 2xl:py-14">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-40 -top-56 h-[550px] w-[550px] rounded-full border border-white/[0.07]" />

          <div className="absolute -right-20 -top-36 h-[390px] w-[390px] rounded-full border border-white/[0.08]" />

          <div className="absolute -bottom-60 -left-44 h-[550px] w-[550px] rounded-full border border-white/[0.08]" />

          <div className="absolute -bottom-44 -left-32 h-[400px] w-[400px] rounded-full border border-white/[0.05]" />

          <div className="absolute left-0 top-0 h-80 w-80 rounded-full bg-white/[0.035] blur-[100px]" />
        </div>

        <header className="relative z-10 flex items-center gap-5">
          <div className="flex h-[76px] w-[126px] shrink-0 items-center justify-center rounded-2xl bg-white p-2.5 shadow-[0_10px_35px_rgba(0,0,0,0.12)] xl:h-[84px] xl:w-[140px]">
            <img
              src={LOGO_URL}
              alt="VSource Fintech"
              className="h-full w-full object-contain"
            />
          </div>

          <div className="h-14 w-px shrink-0 bg-white/25" />

          <div>
            <h1 className="text-2xl font-bold leading-tight tracking-tight xl:text-[28px]">
              VSource Fintech CRM
            </h1>

            <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/80 xl:text-xs">
              Customer Relationship Management
            </p>
          </div>
        </header>

        <div className="relative z-10 my-14 max-w-[780px]">
          <div className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-white" />

            <span className="text-[11px] font-bold uppercase tracking-wide xl:text-xs">
              Your Digital Workspace
            </span>
          </div>

          <h2 className="text-[clamp(2.7rem,3.8vw,4.6rem)] font-extrabold leading-[1.07] tracking-[-0.045em]">
            Manage your entire{" "}
            <span className="text-white/65">customer journey</span> from one
            place.
          </h2>

          <p className="mt-8 max-w-[630px] text-base font-normal leading-[1.9] text-white/90 xl:text-lg 2xl:text-xl">
            A centralized platform to manage student enquiries, education loan
            applications, callback requests and customer interactions with ease.
          </p>
        </div>

        <footer className="relative z-10 border-t border-white/20 pt-6">
          <p className="text-xs font-medium leading-relaxed text-white/90 xl:text-sm 2xl:text-base">
            © {new Date().getFullYear()} All rights reserved. Powered by{" "}
            <span className="font-bold text-white">Outright Creators</span>
          </p>
        </footer>
      </section>

      <section className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-white px-6 py-10 sm:px-12 lg:px-14 xl:px-20">
        <div className="w-full max-w-[540px]">
          <div className="mb-10 flex flex-col items-center text-center lg:hidden">
            <div className="flex h-20 w-36 items-center justify-center rounded-2xl border border-gray-100 bg-white p-2 shadow-sm">
              <img
                src={LOGO_URL}
                alt="VSource Fintech"
                className="h-full w-full object-contain"
              />
            </div>

            <h1 className="mt-4 text-xl font-bold tracking-tight text-[#101828]">
              VSource Fintech CRM
            </h1>

            <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-gray-500">
              Customer Relationship Management
            </p>
          </div>

          <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-[20px] bg-[#FDF0F1] sm:h-[68px] sm:w-[68px]">
            <Lock size={29} strokeWidth={2} className="text-[#CC1420]" />
          </div>

          <div className="mb-9 sm:mb-11">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-[0.23em] text-[#C91420] sm:text-sm">
              Welcome Back
            </p>

            <h2 className="text-[32px] font-extrabold leading-tight tracking-[-0.035em] text-[#101828] sm:text-[42px]">
              Admin Sign In
            </h2>

            <p className="mt-3.5 text-sm leading-relaxed text-[#667085] sm:text-base lg:text-lg">
              Sign in to access your VSource Fintech CRM workspace. Manage your
              leads from one centralized platform.
            </p>
          </div>

          <form onSubmit={login} className="space-y-7">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" />

                <p className="leading-relaxed">{error}</p>
              </div>
            )}

            <div>
              <label
                htmlFor="crm-email"
                className="mb-2.5 block text-sm font-semibold text-[#101828] sm:text-base"
              >
                Email address
              </label>

              <div className="group relative">
                <Mail
                  size={20}
                  strokeWidth={1.8}
                  className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[#98A2B3] transition-colors group-focus-within:text-[#CC1420]"
                />

                <input
                  id="crm-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email address"
                  value={email}
                  required
                  disabled={loading}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  className="h-[60px] w-full rounded-[14px] border border-[#E4E7EC] bg-[#FDFDFE] pl-[54px] pr-5 text-base text-[#101828] shadow-[0_1px_3px_rgba(16,24,40,0.04)] outline-none transition-all placeholder:text-[#98A2B3] focus:border-[#CC1420] focus:bg-white focus:ring-4 focus:ring-red-500/[0.07] disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="crm-password"
                className="mb-2.5 block text-sm font-semibold text-[#101828] sm:text-base"
              >
                Password
              </label>

              <div className="group relative">
                <Lock
                  size={20}
                  strokeWidth={1.8}
                  className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[#98A2B3] transition-colors group-focus-within:text-[#CC1420]"
                />

                <input
                  id="crm-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  required
                  disabled={loading}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  className="h-[60px] w-full rounded-[14px] border border-[#E4E7EC] bg-[#FDFDFE] pl-[54px] pr-14 text-base text-[#101828] shadow-[0_1px_3px_rgba(16,24,40,0.04)] outline-none transition-all placeholder:text-[#98A2B3] focus:border-[#CC1420] focus:bg-white focus:ring-4 focus:ring-red-500/[0.07] disabled:cursor-not-allowed disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  title={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#98A2B3] transition-colors hover:bg-red-50 hover:text-[#CC1420] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  {showPassword ? (
                    <EyeOff size={20} strokeWidth={1.8} />
                  ) : (
                    <Eye size={20} strokeWidth={1.8} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group flex h-[62px] w-full items-center justify-center gap-3 rounded-[14px] bg-[#D01420] px-5 text-sm font-bold text-white shadow-[0_8px_18px_rgba(208,20,32,0.18)] transition-all duration-200 hover:bg-[#B90D18] hover:shadow-[0_10px_24px_rgba(208,20,32,0.25)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-200 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65 sm:text-base"
            >
              {loading ? (
                <>
                  <Loader2 size={21} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in to Dashboard
                  <ArrowRight
                    size={19}
                    strokeWidth={2}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </form>

          <div className="mt-9 border-t border-[#EAECF0] pt-7 sm:mt-10 sm:pt-8">
            <div className="flex items-center justify-center gap-2.5">
              <ShieldCheck
                size={21}
                strokeWidth={1.9}
                className="shrink-0 text-[#059669]"
              />

              <span className="text-center text-xs font-medium text-[#667085] sm:text-sm lg:text-base">
                Secure administrator authentication
              </span>
            </div>
          </div>

          <footer className="mt-10 text-center lg:hidden">
            <p className="text-xs leading-loose text-gray-400">
              © {new Date().getFullYear()} VSource Fintech CRM. All rights
              reserved.
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Powered by{" "}
              <span className="font-bold text-[#CC1420]">
                Outright Creators
              </span>
            </p>
          </footer>
        </div>
      </section>
    </main>
  );
}
