/**
 * Donate.tsx
 * Donation page — charity cards UI only. No payment integration.
 */
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ExternalLink, CheckCircle, Globe, Search } from "lucide-react";
import { Link } from "react-router-dom"
import { useT } from "../contexts/i18n";
import { CHARITIES, type CharityData } from "../constants/charities";
import { Badge }         from "../components/ui/Badge";
import { Button }        from "../components/ui/Button";
import { RevealCard }    from "../components/ui/Card";
import { SectionHeader } from "../components/ui/SectionHeader";
import { Container }     from "../components/layout/Container";
import { PageLayout }    from "../components/layout/PageLayout";
import { LAYOUT }        from "../constants/layout";

type Charity = CharityData & {
  category: string;
};

function CharityCard({ charity, index, donateLabel }: { charity: Charity; index: number; donateLabel: string }) {
  const t = useT()
  return (
    <RevealCard delay={index * 0.08}>
      <motion.div
        whileHover={{ y: -5 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className="group h-full flex flex-col rounded-2xl bg-white border border-cream-200 shadow-sm hover:shadow-lg hover:border-sage-200 transition-shadow overflow-hidden"
      >
        {/* Top accent stripe */}
        <div
          className={`h-1.5 w-full ${
            charity.accent === "sage"
              ? "bg-linear-to-r from-sage-400 to-sage-600"
              : "bg-linear-to-r from-blush-300 to-blush-500"
          }`}
        />

        <div className="flex flex-col flex-1 p-6 gap-4">
          {/* Header row */}
          <div className="flex items-start justify-between gap-3">
            {/* Logo placeholder */}
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold shadow-sm ${
                charity.accent === "sage"
                  ? "bg-sage-100 text-sage-700"
                  : "bg-blush-100 text-blush-500"
              }`}
            >
              {charity.name.charAt(0)}
            </div>
            <Badge variant={charity.accent === "sage" ? "sage" : "blush"}>
              {t.donate.reviewPending}
            </Badge>
          </div>

          {/* Name & category */}
          <div>
            <h3 className="font-semibold text-charcoal-800 text-lg leading-snug group-hover:text-sage-700 transition-colors">
              {charity.name}
            </h3>
            <p className="text-xs text-charcoal-400 mt-0.5 flex items-center gap-1">
              <Globe className="h-3 w-3" />
              {charity.country} · Est. {charity.established}
            </p>
          </div>

          {/* Description */}
          <p className="text-sm text-charcoal-500 leading-relaxed flex-1">
            {charity.description}
          </p>

          {/* Category tag + CTA */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-cream-100">
            <span className="text-xs text-charcoal-400 bg-cream-100 rounded-full px-3 py-1">
              {charity.category}
            </span>
            <a
              href={charity.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${donateLabel}: ${charity.name}`}
            >
              <Button
                variant="outline"
                size="sm"
                rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
              >
                {donateLabel}
              </Button>
            </a>
          </div>
        </div>
      </motion.div>
    </RevealCard>
  );
}

export function Donate() {
  const t = useT();
  const [activeCategory, setActiveCategory] = useState<keyof typeof t.donate.categories>("all");
  
  const categories = ["all", "emergencyRelief", "education", "foodWater", "orphans", "healthcare"] as const;
  
  const charities: Charity[] = CHARITIES.map(charity => ({
    ...charity,
    category: t.donate.categories[charity.categoryKey],
  }));
  
  const filtered =
    activeCategory === "all"
      ? charities
      : charities.filter(c => c.categoryKey === activeCategory);

  return (
    <PageLayout>

      {/* ── Hero ── */}
      <section
        className="relative py-16 sm:py-24 overflow-hidden"
        style={{ background: "linear-gradient(150deg, #fdf2f4 0%, #fdfaf5 60%, #f2f7f2 100%)" }}
      >
        <div className="pointer-events-none absolute top-0 right-0 w-80 h-80 rounded-full bg-sage-100/50 -translate-y-1/2 translate-x-1/3 blur-3xl" />
        <Container className="text-center relative z-10">
          <SectionHeader
            eyebrow={t.donate.eyebrow}
            heading={t.donate.heading}
            subheading={t.donate.subheading}
          />

          {/* Disclaimer note */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.4 }}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-white border border-cream-200 px-4 py-2 text-xs text-charcoal-500 shadow-sm"
          >
            <CheckCircle className="h-3.5 w-3.5 text-sage-500 shrink-0" />
            {t.donate.note}
          </motion.div>
        </Container>
      </section>

      {/* ── Category filter ── */}
      <section className={`py-8 bg-white border-b border-cream-200 sticky ${LAYOUT.STICKY_TOP} z-30 shadow-sm`}>
        <Container>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            <span className="text-xs font-semibold text-charcoal-500 shrink-0 mr-1">{t.donate.filterLabel}</span>
            {categories.map(cat => (
              <motion.button
                key={t.donate.categories[cat]}
                whileTap={{ scale: 0.95 }}
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                  activeCategory === cat
                    ? "bg-sage-600 text-cream-50 shadow-md shadow-sage-200"
                    : "bg-cream-100 text-charcoal-600 hover:bg-cream-200"
                }`}
              >
                {t.donate.categories[cat]}
              </motion.button>
            ))}
          </div>
        </Container>
      </section>

      {/* ── Charity cards ── */}
      <section className="py-12 sm:py-16">
        <Container>
          {/* Disclaimer */}
          <div className="mb-8 rounded-xl bg-blush-50 border border-blush-200 p-4">
            <p className="text-xs text-blush-700 leading-relaxed">
              {t.donate.placeholderWarning}
            </p>
          </div>
          
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filtered.map((charity, i) => (
                <CharityCard key={charity.id} charity={charity} index={i} donateLabel={t.donate.donateBtn} />
              ))}
            </motion.div>
          </AnimatePresence>

          {filtered.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16 text-charcoal-400"
            >
              <Search className="h-10 w-10 text-charcoal-300 mb-3 mx-auto" />
              <p className="font-medium">{t.donate.noResults}</p>
              <p className="text-sm mt-1">{t.donate.noResultsSubtext}</p>
            </motion.div>
          )}
        </Container>
      </section>

      {/* ── "Add a charity" CTA ── */}
      <section className="py-10">
        <Container narrow>
          <RevealCard>
            <div className="rounded-3xl bg-white border border-cream-200 p-8 sm:p-12 text-center space-y-4 shadow-sm">
              <h3
                className="text-2xl font-light text-charcoal-800"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {t.donate.ctaHeading}
              </h3>
              <p className="text-sm text-charcoal-500">
                {t.donate.ctaText}
              </p>
              <Link to="/contact" className="inline-block rounded-xl border border-sage-600 px-4 py-2 text-sage-700">{t.donate.ctaBtn}</Link>
            </div>
          </RevealCard>
        </Container>
      </section>

    </PageLayout>
  );
}
