export function PrivacyPolicyPage() {
  return (
    <main className="max-w-4xl mx-auto px-6 py-12">
      <article className="bg-[var(--bg-surface)] border border-[var(--border-gold)] rounded-2xl p-8 sm:p-12 space-y-6">
        <div className="border-b border-[var(--border-subtle)] pb-6">
          <p className="text-xs font-medium text-[var(--accent-link)]">
            Legal Documentation · Effective December 2026
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
            Privacy Policy
          </h1>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            1. Minimal Data Collection
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            ZERIHUN APK STORE is built for direct, privacy-respecting Android package distribution. Public visitors can browse, search, and download APK files without creating an account, submitting personal email addresses, or enabling behavioral advertising cookies.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            2. Download Counters & Server Logs
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            When you initiate an APK download, the server increments an aggregate numeric download counter for that application. We do not build personal user profiles or sell download history to third parties. Standard HTTP server security logs may temporarily record request metadata strictly for abuse prevention and rate limiting.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            3. Administrator Cookies & Local Preferences
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Strictly necessary HTTP-only, secure, signed session cookies are issued exclusively to authenticated store administrators. Theme preference, language choice, and bookmarked favorites are stored locally in your browser.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            4. Binary Integrity & Third-Party Apps
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Each hosted APK package displays its SHA-256 cryptographic digest so users can independently verify file integrity before installation. Individual Android applications downloaded from this store operate under their respective developer privacy disclosures once installed on your device.
          </p>
        </section>
      </article>
    </main>
  );
}

export function TermsPage() {
  return (
    <main className="max-w-4xl mx-auto px-6 py-12">
      <article className="bg-[var(--bg-surface)] border border-[var(--border-gold)] rounded-2xl p-8 sm:p-12 space-y-6">
        <div className="border-b border-[var(--border-subtle)] pb-6">
          <p className="text-xs font-medium text-[var(--accent-link)]">
            Legal Documentation · Effective December 2026
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
            Terms of Service
          </h1>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">1. Acceptance of Terms</h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            By accessing ZERIHUN APK STORE or downloading Android application packages hosted on this platform, you agree to comply with these Terms of Service and applicable local regulations governing software distribution.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">2. Authorized Distribution</h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Only authorized store administrators may upload, modify, or publish APK binaries to the repository. Automated scraping, bandwidth abuse, or attempts to circumvent administrative authentication controls are strictly prohibited.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            3. Sideloading & Device Compatibility
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Installing APK files outside a pre-installed device store requires enabling installation permissions on your Android handset. Users are responsible for confirming minimum Android OS requirements and verifying the SHA-256 package digest displayed on each application’s detail page prior to installation.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            4. Software Warranty Disclaimer
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            All packages are provided on an &ldquo;as-is&rdquo; and &ldquo;as-available&rdquo; basis. ZERIHUN APK STORE reserves the right to update versions, archive outdated releases, or remove packages at any time without prior notice.
          </p>
        </section>
      </article>
    </main>
  );
}
