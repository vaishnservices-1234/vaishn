'use client';
import Link from 'next/link';
import { Instagram, MessageCircle } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#FAF6F0] text-charcoal border-t border-gold/20 pt-8 pb-24 sm:pt-10 md:pt-12 md:pb-7">
      <div className="mx-auto w-full max-w-[1600px] px-5 sm:px-8 md:px-12 lg:px-16">
        {/* 4 Columns: Brand full-width header row on mobile, 4 equal columns on desktop */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-7 sm:gap-6 md:gap-10 lg:gap-12 pb-7 md:pb-10">
          {/* Column 1: Brand & Social */}
          <div className="col-span-2 sm:col-span-1 flex items-center justify-between sm:block sm:space-y-4 border-b border-gold/15 pb-5 sm:border-b-0 sm:pb-0">
            <div>
              <Link href="/" className="inline-block">
                <span className="font-brand text-2xl md:text-3xl tracking-[0.22em] text-charcoal font-medium">
                  VAISHN
                </span>
                <p className="font-serif text-xs italic tracking-wider text-charcoal/70 mt-0.5 sm:mt-1">
                  Shine In Your Own Way
                </p>
              </Link>
            </div>

            <div className="flex items-center gap-2.5 sm:pt-2">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="grid h-10 w-10 sm:h-8 sm:w-8 place-items-center rounded-xl sm:rounded-lg border border-charcoal/25 text-charcoal transition hover:border-burgundy hover:text-burgundy hover:bg-white active:scale-95"
              >
                <Instagram size={16} strokeWidth={1.7} />
              </a>
              <a
                href="https://wa.me/919999999999"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="grid h-10 w-10 sm:h-8 sm:w-8 place-items-center rounded-xl sm:rounded-lg border border-charcoal/25 text-charcoal transition hover:border-burgundy hover:text-burgundy hover:bg-white active:scale-95"
              >
                <MessageCircle size={16} strokeWidth={1.7} />
              </a>
            </div>
          </div>

          {/* Column 2: SHOP */}
          <div>
            <p className="text-xs font-semibold tracking-wider text-charcoal uppercase mb-4">
              SHOP
            </p>
            <ul className="space-y-2.5 text-xs text-charcoal/75">
              <li>
                <Link href="/collections/new-arrivals" className="hover:text-burgundy transition">
                  New In
                </Link>
              </li>
              <li>
                <Link href="/collections/jewellery" className="hover:text-burgundy transition">
                  Jewellery
                </Link>
              </li>
              <li>
                <Link href="/collections/clothing" className="hover:text-burgundy transition">
                  Clothing
                </Link>
              </li>
              <li>
                <Link href="/collections/footwear" className="hover:text-burgundy transition">
                  Footwear
                </Link>
              </li>
              <li>
                <Link href="/collections/daily-essentials" className="hover:text-burgundy transition">
                  Daily Essentials
                </Link>
              </li>
              <li>
                <Link href="/collections/accessories" className="hover:text-burgundy transition">
                  Accessories
                </Link>
              </li>
              <li>
                <Link href="/collections/all-jewellery" className="hover:text-burgundy transition">
                  All Products
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: HELP */}
          <div>
            <p className="text-xs font-semibold tracking-wider text-charcoal uppercase mb-4">
              HELP
            </p>
            <ul className="space-y-2.5 text-xs text-charcoal/75">
              <li>
                <Link href="/contact" className="hover:text-burgundy transition">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-burgundy transition">
                  Track Package
                </Link>
              </li>
              <li>
                <Link href="/returns" className="hover:text-burgundy transition">
                  Returns & Store Credit
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-burgundy transition">
                  FAQs & Care Guide
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: ABOUT */}
          <div className="col-span-2 sm:col-span-1 border-t border-gold/15 pt-5 sm:border-t-0 sm:pt-0">
            <p className="text-xs font-semibold tracking-wider text-charcoal uppercase mb-3 sm:mb-4">
              ABOUT
            </p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 sm:block sm:space-y-2.5 text-xs text-charcoal/75">
              <li>
                <Link href="/about" className="hover:text-burgundy transition">
                  About VAISHN
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-burgundy transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-burgundy transition">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Centered Copyright */}
        <div className="border-t border-charcoal/10 pt-5 text-center">
          <p className="text-xs text-charcoal/50 tracking-wider">
            © 2026 VAISHN. All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
