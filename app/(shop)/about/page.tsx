import Link from 'next/link';
import { Sparkles, Gem, Shirt, Footprints, Heart, ShieldCheck, ArrowRight, Award } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About VAISHN — Everything She Loves',
  description:
    "VAISHN is a women's lifestyle retail brand established in February 2027, operating under VAISHN Fashion LLP. Best Quality. Affordable Prices. Everyday Style.",
};

const categories = [
  {
    title: 'Jewellery',
    desc: 'Elegant designs and timeless accessories for every occasion.',
    href: '/collections/jewellery',
    icon: Gem,
  },
  {
    title: 'Clothing',
    desc: 'Trend-driven styles that blend comfort, confidence and individuality.',
    href: '/collections/clothing',
    icon: Shirt,
  },
  {
    title: 'Footwear',
    desc: 'Stylish and comfortable footwear for everyday life and special moments.',
    href: '/collections/footwear',
    icon: Footprints,
  },
  {
    title: 'Lifestyle',
    desc: "Carefully selected essentials that complement modern women's lifestyles.",
    href: '/collections/daily-essentials',
    icon: Sparkles,
  },
];

export default function AboutPage() {
  return (
    <div className="bg-[#FAF6F0] min-h-screen py-10 md:py-16 text-charcoal">
      <div className="container-x max-w-5xl">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-8 text-xs text-charcoal/60">
          <Link href="/" className="hover:text-burgundy transition">
            Home
          </Link>{' '}
          <span className="mx-1.5">/</span>{' '}
          <span className="font-semibold text-charcoal">About VAISHN</span>
        </nav>

        {/* Header Hero */}
        <div className="text-center mb-12 md:mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/80 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-burgundy shadow-sm">
            <Sparkles size={14} className="text-gold" />
            About VAISHN
          </div>

          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-burgundy sm:text-5xl md:text-6xl">
            VAISHN – Everything She Loves.
          </h1>
          <p className="mt-2 font-serif text-lg italic text-gold-dark">
            Best Quality. Affordable Prices. Everyday Style.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-medium text-charcoal shadow-sm border border-gold/20">
              <Heart size={14} className="text-burgundy" /> Women&apos;s Lifestyle Retail
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-medium text-charcoal shadow-sm border border-gold/20">
              <Award size={14} className="text-gold" /> VAISHN Fashion LLP
            </span>
          </div>
        </div>

        {/* Feature Image Banner */}
        <div className="relative mb-14 overflow-hidden rounded-3xl border border-gold/25 shadow-xl aspect-[16/9] md:aspect-[21/9]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/background image.jpg"
            alt="VAISHN Collection"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-burgundy-dark/85 via-burgundy-dark/25 to-transparent flex items-end p-6 md:p-10">
            <div className="text-white max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-light">
                Our Vision
              </p>
              <p className="font-display text-2xl md:text-3xl font-semibold mt-1">
                High-quality fashion and lifestyle products accessible at affordable prices.
              </p>
            </div>
          </div>
        </div>

        {/* Story & Vision */}
        <div className="grid gap-8 md:grid-cols-12 mb-14">
          <div className="md:col-span-7 space-y-6">
            <div className="rounded-3xl border border-gold/20 bg-white p-7 md:p-9 shadow-sm space-y-4">
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-burgundy">
                Who We Are
              </h2>
              <p className="text-sm md:text-base leading-relaxed text-charcoal/80">
                VAISHN is a women&apos;s lifestyle retail brand established in <strong>February 2027</strong>, operating under <strong>VAISHN Fashion LLP</strong>.
              </p>
              <p className="text-sm md:text-base leading-relaxed text-charcoal/80">
                Our vision is simple: to make high-quality fashion and lifestyle products accessible at affordable prices. We believe every woman deserves products that combine quality, style, comfort and value without compromising on her choices.
              </p>
              <p className="text-sm md:text-base leading-relaxed text-charcoal/80">
                We focus on delivering thoughtfully selected products, reliable quality and an enjoyable shopping experience at prices that offer real value.
              </p>
              <p className="text-sm md:text-base leading-relaxed text-charcoal/80">
                Our goal is to become a trusted destination for women&apos;s fashion and lifestyle essentials, making everyday style more accessible.
              </p>
            </div>
          </div>

          {/* Right Column: Our Promise */}
          <div className="md:col-span-5 space-y-6">
            <div className="rounded-3xl border border-gold/25 bg-gradient-to-br from-white to-[#F6EFE5] p-7 md:p-8 shadow-sm">
              <span className="inline-block rounded-xl bg-gold/15 p-3 text-gold-dark mb-4">
                <ShieldCheck size={26} />
              </span>
              <h3 className="font-display text-2xl md:text-3xl font-semibold text-burgundy mb-3">
                Our Promise
              </h3>
              <p className="font-display text-xl font-semibold text-charcoal">
                Best Quality. Affordable Prices. Everyday Style.
              </p>
              <p className="mt-2 font-serif text-base italic text-gold-dark">
                VAISHN – Everything She Loves.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="overflow-hidden rounded-2xl border border-gold/20 shadow-sm aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/Earrings.jpg" alt="VAISHN Jewellery" className="h-full w-full object-cover hover:scale-105 transition duration-500" />
              </div>
              <div className="overflow-hidden rounded-2xl border border-gold/20 shadow-sm aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/Necklace.jpg" alt="VAISHN Style" className="h-full w-full object-cover hover:scale-105 transition duration-500" />
              </div>
            </div>
          </div>
        </div>

        {/* 4 Lifestyle Categories */}
        <div className="mb-14">
          <div className="text-center mb-8">
            <h2 className="font-display text-3xl font-semibold text-burgundy">
              Four Essential Lifestyle Categories
            </h2>
            <p className="text-sm text-charcoal/65 mt-1">
              At VAISHN, we bring together everything that complements your everyday style.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group rounded-2xl border border-gold/25 bg-white p-6 shadow-sm hover:border-burgundy hover:shadow-md transition"
                >
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-gold/15 text-gold-dark mb-4 group-hover:bg-burgundy group-hover:text-white transition">
                    <Icon size={20} />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-burgundy">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-charcoal/75">{item.desc}</p>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Entity Banner & CTA */}
        <div className="rounded-3xl border border-gold/30 bg-burgundy-dark p-8 md:p-12 text-center text-ivory shadow-xl">
          <p className="text-xs uppercase tracking-widest text-gold-light mb-2">Official Registration</p>
          <p className="text-sm text-ivory/80 max-w-lg mx-auto">
            Registered Entity: <strong className="text-ivory font-semibold">VAISHN Fashion LLP</strong> • vaishn.in
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/collections/all-jewellery"
              className="btn-gold !px-8 !py-4 text-sm font-semibold tracking-wider uppercase inline-flex items-center gap-2"
            >
              Explore Collection <ArrowRight size={16} />
            </Link>
            <Link
              href="/terms"
              className="rounded-full border border-ivory/30 px-6 py-3.5 text-xs font-medium text-ivory hover:bg-white/10 transition"
            >
              View Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
