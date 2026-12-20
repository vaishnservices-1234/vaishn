import Link from 'next/link';
import { Metadata } from 'next';
import { FileText, Lock, Mail, ShieldCheck, Database, Target, Share2, CreditCard } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy | VAISHN',
  description:
    'At VAISHN, operated by VAISHN Fashion LLP, we respect your privacy and are committed to protecting your personal information.',
};

export default function PrivacyPage() {
  return (
    <div className="bg-[#FAF6F0] min-h-screen py-8 md:py-14 text-charcoal">
      <div className="container-x max-w-4xl">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal/60">
          <div>
            <Link href="/" className="hover:text-burgundy transition">
              Home
            </Link>{' '}
            <span className="mx-1.5">/</span>{' '}
            <span>Legal &amp; Compliance</span>{' '}
            <span className="mx-1.5">/</span>{' '}
            <span className="font-semibold text-charcoal">Privacy Policy</span>
          </div>
          <a
            href="mailto:vaishnsupport@gmail.com"
            className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-white px-3 py-1 text-xs font-medium text-burgundy hover:bg-gold/10 transition"
          >
            <Mail size={13} /> Support Desk
          </a>
        </nav>

        {/* Header Block */}
        <div className="rounded-3xl border border-gold/25 bg-white p-7 md:p-10 shadow-sm mb-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-[#FAF6F0] px-4 py-1 text-xs font-semibold tracking-wider text-burgundy uppercase">
            Privacy Policy
          </div>

          <h1 className="mt-4 font-display text-3xl sm:text-4xl md:text-5xl font-semibold text-burgundy">
            Privacy Policy
          </h1>

          <p className="mt-3 text-sm md:text-base text-charcoal/75 max-w-2xl mx-auto">
            At VAISHN, operated by <strong>VAISHN Fashion LLP</strong>, we respect your privacy and are committed to protecting your personal information.
          </p>
        </div>

        {/* Tab switcher: Terms & Conditions / Privacy Policy */}
        <div className="flex border-b border-gold/30 mb-8">
          <Link
            href="/terms"
            className="flex items-center gap-2 border-b-2 border-transparent px-5 sm:px-6 py-3 font-display text-lg font-medium text-charcoal/60 hover:text-burgundy transition"
          >
            <FileText size={18} /> Terms &amp; Conditions
          </Link>
          <Link
            href="/privacy"
            className="flex items-center gap-2 border-b-2 border-burgundy px-5 sm:px-6 py-3 font-display text-lg font-semibold text-burgundy"
          >
            <Lock size={18} /> Privacy Policy
          </Link>
        </div>

        {/* Sections */}
        <div className="space-y-6">
          {/* 1. Information We Collect */}
          <div className="rounded-2xl border border-gold/20 bg-white p-6 md:p-7 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <Database size={20} className="text-gold-dark shrink-0" />
              <h2 className="font-display text-xl md:text-2xl font-semibold text-burgundy">
                1. Information We Collect
              </h2>
            </div>
            <div className="space-y-2.5 text-xs md:text-sm text-charcoal/80 leading-relaxed">
              <p>We believe in collecting only the information necessary to process and deliver your orders.</p>
              <p>When you shop with VAISHN, we may collect:</p>
              <ul className="list-disc list-inside space-y-1.5 pl-2">
                <li>Full Name</li>
                <li>Contact Number</li>
                <li>Delivery Address</li>
              </ul>
            </div>
          </div>

          {/* 2. Why We Collect Your Information */}
          <div className="rounded-2xl border border-gold/20 bg-white p-6 md:p-7 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <Target size={20} className="text-gold-dark shrink-0" />
              <h2 className="font-display text-xl md:text-2xl font-semibold text-burgundy">
                2. Why We Collect Your Information
              </h2>
            </div>
            <div className="space-y-2.5 text-xs md:text-sm text-charcoal/80 leading-relaxed">
              <p>We use your information only for purposes such as:</p>
              <ul className="list-disc list-inside space-y-1.5 pl-2">
                <li>Processing and confirming your orders.</li>
                <li>Delivering products to your address.</li>
                <li>Contacting you regarding your order.</li>
                <li>Providing customer support.</li>
                <li>Managing returns and exchanges.</li>
              </ul>
            </div>
          </div>

          {/* 3. Data Protection */}
          <div className="rounded-2xl border border-gold/20 bg-white p-6 md:p-7 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <ShieldCheck size={20} className="text-gold-dark shrink-0" />
              <h2 className="font-display text-xl md:text-2xl font-semibold text-burgundy">
                3. Data Protection
              </h2>
            </div>
            <p className="text-xs md:text-sm text-charcoal/80 leading-relaxed">
              VAISHN does not aim to collect unnecessary personal information. We take reasonable steps to protect the information you provide and prevent unauthorized access.
            </p>
          </div>

          {/* 4. Sharing of Information */}
          <div className="rounded-2xl border border-gold/20 bg-white p-6 md:p-7 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <Share2 size={20} className="text-gold-dark shrink-0" />
              <h2 className="font-display text-xl md:text-2xl font-semibold text-burgundy">
                4. Sharing of Information
              </h2>
            </div>
            <div className="space-y-2.5 text-xs md:text-sm text-charcoal/80 leading-relaxed">
              <p>We do not sell your personal information to third parties.</p>
              <p>
                Your name, contact number and delivery address may be shared with delivery partners and service providers when necessary to fulfil your order or provide related services.
              </p>
            </div>
          </div>

          {/* 5. Payment Information */}
          <div className="rounded-2xl border border-gold/20 bg-white p-6 md:p-7 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <CreditCard size={20} className="text-gold-dark shrink-0" />
              <h2 className="font-display text-xl md:text-2xl font-semibold text-burgundy">
                5. Payment Information
              </h2>
            </div>
            <p className="text-xs md:text-sm text-charcoal/80 leading-relaxed">
              Online payments are processed through third-party payment gateways. We do not intentionally store your complete card details or UPI PIN.
            </p>
          </div>

          {/* 6. Contact Us */}
          <div className="rounded-2xl border border-gold/20 bg-white p-6 md:p-7 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <Mail size={20} className="text-gold-dark shrink-0" />
              <h2 className="font-display text-xl md:text-2xl font-semibold text-burgundy">
                6. Contact Us
              </h2>
            </div>
            <p className="text-xs md:text-sm text-charcoal/80 leading-relaxed mb-4">
              For any questions regarding this Privacy Policy, please contact:
            </p>
            <div className="rounded-xl border border-gold/30 bg-[#FAF6F0] p-4 text-xs md:text-sm">
              <p className="font-semibold text-charcoal">VAISHN Fashion LLP</p>
              <p className="mt-1">
                Email:{' '}
                <a href="mailto:vaishnsupport@gmail.com" className="text-burgundy underline">
                  vaishnsupport@gmail.com
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Navigation */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-gold/20 pt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white px-5 py-2.5 text-xs font-semibold text-burgundy hover:bg-gold/10 transition"
          >
            ← Return to Store Home
          </Link>
          <Link
            href="/terms"
            className="inline-flex items-center gap-2 rounded-full bg-burgundy px-5 py-2.5 text-xs font-semibold text-ivory hover:bg-burgundy-dark transition"
          >
            Read Terms &amp; Conditions →
          </Link>
        </div>
      </div>
    </div>
  );
}
