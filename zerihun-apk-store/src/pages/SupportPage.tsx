import { ExternalLink, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';

interface SupportPageProps {
  t: TranslationBundle;
}

export function SupportPage({ t }: SupportPageProps) {
  return (
    <main className="max-w-5xl mx-auto px-6 py-12 space-y-10">
      <div className="pb-6 border-b border-[var(--border-subtle)]">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
          {t.support.title}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">{t.support.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-[var(--bg-surface)] border border-[var(--border-gold)] rounded-2xl p-8 flex flex-col justify-between space-y-6">
          <div>
            <div className="w-12 h-12 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-gold)] flex items-center justify-center text-[var(--accent-gold)]">
              <MessageCircle className="w-6 h-6" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-[var(--text-primary)]">
              {t.support.telegramTitle}
            </h2>
            <p className="mt-2.5 text-sm text-[var(--text-secondary)] leading-relaxed">
              {t.support.telegramDesc}
            </p>
            <p className="mt-4 font-mono text-xs text-[var(--accent-link)]">
              Telegram Handle: @zerihunapkstore
            </p>
          </div>

          <a
            href="https://t.me/zerihunapkstore"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] text-xs font-semibold hover:bg-[var(--accent-gold-hover)] transition-colors"
          >
            <span>{t.support.telegramButton}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </section>

        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-8 flex flex-col justify-between space-y-6">
          <div>
            <div className="w-12 h-12 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-gold)] flex items-center justify-center text-[var(--accent-gold)]">
              <Mail className="w-6 h-6" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-[var(--text-primary)]">
              {t.support.emailTitle}
            </h2>
            <p className="mt-2.5 text-sm text-[var(--text-secondary)] leading-relaxed">
              {t.support.emailDesc}
            </p>
            <p className="mt-4 font-mono text-xs text-[var(--accent-link)]">
              zerihuna183@gmail.com
            </p>
          </div>

          <a
            href="mailto:zerihuna183@gmail.com?subject=ZERIHUN%20APK%20STORE%20Support"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-gold)] text-[var(--text-primary)] text-xs font-semibold hover:border-[var(--accent-gold)] transition-colors"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email Support Desk</span>
          </a>
        </section>
      </div>

      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-8 space-y-6">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[var(--accent-gold)]" />
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            {t.support.faqTitle}
          </h2>
        </div>

        <dl className="divide-y divide-[var(--border-subtle)] space-y-4">
          <div className="pt-2">
            <dt className="text-sm font-semibold text-[var(--text-primary)]">
              How do I install an APK downloaded from ZERIHUN APK STORE?
            </dt>
            <dd className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
              Tap the downloaded `.apk` notification on your Android device. When prompted by Android, enable &ldquo;Install unknown apps&rdquo; for your browser or file manager, then tap Install.
            </dd>
          </div>
          <div className="pt-4">
            <dt className="text-sm font-semibold text-[var(--text-primary)]">
              How can I verify that an APK file has not been altered?
            </dt>
            <dd className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
              Every application page displays the exact SHA-256 checksum calculated on the server when the package was uploaded. You can compare this hash against your downloaded `.apk` file.
            </dd>
          </div>
          <div className="pt-4">
            <dt className="text-sm font-semibold text-[var(--text-primary)]">
              How do I report a broken release or outdated package?
            </dt>
            <dd className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
              Open the application’s detail page and select &ldquo;Report Application&rdquo; in the download panel, or contact our Telegram support desk directly.
            </dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
