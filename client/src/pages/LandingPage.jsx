import { Link } from 'react-router-dom';
import {
  QrCode,
  MessageCircle,
  Gamepad2,
  MapPin,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  Utensils,
  CheckCircle2,
} from 'lucide-react';

const FEATURES = [
  {
    icon: QrCode,
    title: 'Table-Specific QR Codes',
    desc: 'Generate signed QR codes per table, download PNGs, and print branded A5 PDF table cards.',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp Click-to-Chat Ordering',
    desc: 'Orders are saved in MongoDB first, then opened as clean itemized summaries on WhatsApp.',
  },
  {
    icon: Gamepad2,
    title: 'Waiting-Time Trivia & Rewards',
    desc: 'Keep guests entertained with timed food trivia, daily leaderboards, and coupon rewards.',
  },
  {
    icon: MapPin,
    title: 'Verified Nearby Tourist Guide',
    desc: 'Restaurants near tourist spots share curated attractions, hours, entry fees & map links.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Kitchen & Analytics',
    desc: 'Track Pending-to-Completed orders, popular dishes, table utilization, and daily revenue.',
  },
  {
    icon: ShieldCheck,
    title: 'True Multi-Tenant SaaS Isolation',
    desc: 'Independent menus, currencies, GST settings, languages (EN/HI/MR), and strict tenant security.',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white">
              <Utensils className="h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">DineQR</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/menu/lal-killa"
              className="hidden sm:inline-flex items-center rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              View Demo Menu
            </Link>
            <Link
              to="/login"
              className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-700"
            >
              Launch Restaurant
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-b from-orange-50/70 via-white to-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1 text-xs font-bold text-orange-700">
            Multi-Tenant Restaurant QR Ordering SaaS
          </span>
          <h1 className="mx-auto mt-5 max-w-4xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
            Turn every table into a smart <span className="text-orange-600">QR & WhatsApp</span> ordering experience
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg text-slate-600">
            Register your restaurant in minutes, publish a multilingual digital menu (English, Hindi, Marathi), print
            branded table QR cards, receive structured WhatsApp orders, and delight guests while they wait.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-600/20 hover:bg-orange-700"
            >
              Start Free Onboarding
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/menu/lal-killa"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              Try Demo: Lal Killa Menu
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Everything modern restaurants need</h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Built for independent cafes, heritage kitchens, and multi-table dining rooms.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-t border-slate-100 bg-slate-50 py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Simple SaaS Plans</h2>
            <p className="mt-2 text-sm text-slate-600">Start free without developer intervention. Upgrade anytime.</p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                name: 'FREE',
                price: '₹0',
                items: ['1 Restaurant', 'Up to 25 dishes', 'QR menu & WhatsApp orders', 'Up to 10 tables'],
              },
              {
                name: 'BASIC',
                price: '₹999/mo',
                featured: true,
                items: ['Up to 150 dishes', 'Up to 40 tables + PDF cards', 'Order management board', 'Revenue analytics'],
              },
              {
                name: 'PRO',
                price: '₹2,499/mo',
                items: ['Unlimited dishes & tables', 'Wait-time quiz & coupons', 'Nearby tourist guide', 'Custom branding & advanced analytics'],
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl border p-6 bg-white ${
                  plan.featured ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-slate-200'
                }`}
              >
                <div className="text-xs font-bold uppercase tracking-wider text-orange-600">{plan.name}</div>
                <div className="mt-2 text-3xl font-extrabold text-slate-900">{plan.price}</div>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                  {plan.items.map((it) => (
                    <li key={it} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className={`mt-6 block w-full rounded-xl py-2.5 text-center text-sm font-bold ${
                    plan.featured
                      ? 'bg-orange-600 text-white hover:bg-orange-700'
                      : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
