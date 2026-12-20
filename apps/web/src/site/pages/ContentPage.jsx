import { Link, useOutletContext } from "react-router-dom";
import { PAGES } from "../content";
import { PageHero, Section, FAQ, RiskBand, CtaBand, usePageMeta } from "../ui";

export default function ContentPage({ page }) {
  const { site } = useOutletContext();
  const c = PAGES[page](site);
  usePageMeta(`${c.title} | ${site.name}`, c.subtitle);

  return (
    <>
      <PageHero title={c.title} subtitle={c.subtitle} />
      {c.sections.map((s, i) => (
        <Section key={s.heading} title={s.heading} subtitle={s.text} tone={i % 2 ? "alt" : undefined}>
          {s.items && (
            <div className="grid-3">
              {s.items.map((it) => (
                <div className="feature" key={it.title}><h3>{it.title}</h3><p>{it.text}</p></div>
              ))}
            </div>
          )}
        </Section>
      ))}
      {c.faq && (
        <Section>
          <FAQ items={c.faq} />
          <p style={{ marginTop: 18 }}>Still stuck? <Link to="/contact">Contact us</Link>.</p>
        </Section>
      )}
      <RiskBand />
      <CtaBand />
    </>
  );
}
