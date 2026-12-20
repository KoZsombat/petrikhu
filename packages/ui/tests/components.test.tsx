import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { isTopmostDialog } from "../src/components/Dialog";
import {
  Badge,
  Button,
  buttonClass,
  cn,
  Dialog,
  Field,
  FieldError,
  FormError,
  Input,
  PageHeader,
  Panel,
  Select,
  Textarea,
} from "../src/index";

describe("shared Button", () => {
  test("renders primary buttons with submit state and variant classes", () => {
    const html = renderToStaticMarkup(
      <Button variant="primary" type="submit" disabled>
        Mentés
      </Button>,
    );
    expect(html).toContain("<button");
    expect(html).toContain('type="submit"');
    expect(html).toContain("disabled");
    expect(html).toContain("bg-accent");
    expect(html).toContain("text-white");
    expect(html).toContain("rounded-full");
    expect(html).toContain("Mentés");
  });

  test("renders links for href and keeps helper block classes", () => {
    const html = renderToStaticMarkup(
      <Button href="/posts" variant="accent" className="shrink-0">
        Új hír
      </Button>,
    );
    expect(html).toContain("<a ");
    expect(html).toContain('href="/posts"');
    expect(html).toContain("bg-petrikaccent");
    expect(html).toContain("text-petrikcard");
    expect(html).toContain("shrink-0");
    expect(html).not.toContain("<button");
    expect(buttonClass({ variant: "primary", block: true })).toContain("w-full py-2.5");
  });

  test("renders icon danger buttons and aria labels", () => {
    const html = renderToStaticMarkup(
      <Button variant="iconDanger" type="button" aria-label="Törlés">
        x
      </Button>,
    );
    expect(html).toContain("hover:text-danger");
    expect(html).toContain('aria-label="Törlés"');
  });
});

describe("shared form primitives", () => {
  test("Field renders label, control, error id and alert", () => {
    const html = renderToStaticMarkup(
      <Field label="E-mail" error="Hibás cím" errorId="email-error">
        <Input type="email" aria-invalid aria-describedby="email-error" />
      </Field>,
    );
    expect(html).toContain("<label");
    expect(html).toContain("<span>E-mail</span>");
    expect(html).toContain('type="email"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="email-error"');
    expect(html).toContain('id="email-error"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("Hibás cím");
    expect(html).toContain("bg-cream");
  });

  test("Field supports div mode and omits empty errors", () => {
    const html = renderToStaticMarkup(
      <Field as="div" label="Fotó">
        <span>Kép</span>
      </Field>,
    );
    expect(html).toContain("<div");
    expect(html).not.toContain("<label");
    expect(html).not.toContain('role="alert"');
    expect(renderToStaticMarkup(<FieldError message={null} />)).toBe("");
  });

  test("Select and Textarea share the admin control styles", () => {
    const select = renderToStaticMarkup(
      <Select defaultValue="author" aria-label="Szerepkör">
        <option value="author">Szerző</option>
      </Select>,
    );
    expect(select).toContain("<select");
    expect(select).toContain('aria-label="Szerepkör"');
    expect(select).toContain("bg-cream");
    expect(select).toContain("Szerző");

    const textarea = renderToStaticMarkup(<Textarea rows={4} defaultValue="Szöveg" />);
    expect(textarea).toContain("<textarea");
    expect(textarea).toContain('rows="4"');
    expect(textarea).toContain("resize-y");
    expect(textarea).toContain("Szöveg");
  });

  test("Input web variant matches the public site control", () => {
    const html = renderToStaticMarkup(<Input type="search" variant="web" defaultValue="q" />);
    expect(html).toContain('type="search"');
    expect(html).toContain("bg-petrikbg");
    expect(html).not.toContain("border-petrikline");
    expect(html).toContain("rounded-xl");
    expect(html).toContain('value="q"');
  });

  test("FormError renders alerts and empties for no child", () => {
    const html = renderToStaticMarkup(<FormError>Mentési hiba</FormError>);
    expect(html).toContain('role="alert"');
    expect(html).toContain("bg-danger-soft");
    expect(html).toContain("text-danger");
    expect(html).toContain("Mentési hiba");
    expect(renderToStaticMarkup(<FormError>{null}</FormError>)).toBe("");
  });
});

describe("shared layout and feedback primitives", () => {
  test("Badge maps admin status and web tag variants", () => {
    const pending = renderToStaticMarkup(<Badge variant="pending">Vár</Badge>);
    expect(pending).toContain("bg-warning-soft");
    expect(pending).toContain("text-warning");

    const live = renderToStaticMarkup(<Badge variant="live">Publikált</Badge>);
    expect(live).toContain("bg-tint");
    expect(live).toContain("text-accent-dark");

    const revision = renderToStaticMarkup(<Badge variant="revision">Javítás</Badge>);
    expect(revision).toContain("bg-danger-soft");
    expect(revision).toContain("text-danger");

    const tag = renderToStaticMarkup(<Badge variant="tag">12 elismerés</Badge>);
    expect(tag).toContain("text-petrikaccentdark");
    expect(tag).not.toContain("uppercase");

    const outline = renderToStaticMarkup(<Badge variant="outline">PDF</Badge>);
    expect(outline).toContain("px-2 py-0.5");
    expect(outline).toContain("PDF");
  });

  test("Panel renders admin section and web card variants on chosen tags", () => {
    const admin = renderToStaticMarkup(
      <Panel>
        <h2>Cím</h2>
      </Panel>,
    );
    expect(admin).toContain("<section");
    expect(admin).not.toContain("border-line-soft");
    expect(admin).toContain("rounded-3xl");
    expect(admin).toContain("bg-surface");

    const card = renderToStaticMarkup(
      <Panel as="article" variant="card" className="p-8">
        Kártya
      </Panel>,
    );
    expect(card).toContain("<article");
    expect(card).not.toContain("border-petrikline");
    expect(card).toContain("bg-petrikcard");
    expect(card).toContain("rounded-2xl");
    expect(card).toContain("p-8");
  });

  test("PageHeader renders admin header and action children", () => {
    const html = renderToStaticMarkup(
      <PageHeader eyebrow="Hozzáférés" title="Felhasználók" subtitle="Fiókok kezelése">
        <Button>Új felhasználó</Button>
      </PageHeader>,
    );
    expect(html).toContain("<header");
    expect(html).toContain("<h1");
    expect(html).toContain("text-accent-dark");
    expect(html).toContain("Felhasználók");
    expect(html).toContain("Fiókok kezelése");
    expect(html).toContain("Új felhasználó");
  });

  test("PageHeader hero renders breadcrumbs, cover and localized label", () => {
    const html = renderToStaticMarkup(
      <PageHeader
        variant="hero"
        breadcrumb={[{ label: "Kezdőlap", href: "/" }, { label: "Hírek" }]}
        title="Hírek"
        intro="Leírás"
        cover={{ src: "/cover.jpg", alt: "Borító" }}
      />,
    );
    expect(html).toContain('data-component="pageTitle"');
    expect(html).toContain('data-variant="cover"');
    expect(html).toContain('aria-label="Morzsamenü"');
    expect(html).toContain('href="/"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Hírek");
    expect(html).toContain("Leírás");
    expect(html).toContain('src="/cover.jpg"');
    expect(html).toContain('alt="Borító"');

    const english = renderToStaticMarkup(
      <PageHeader
        variant="hero"
        isEnglish
        breadcrumb={[{ label: "Home", href: "/en" }, { label: "News" }]}
        title="News"
      />,
    );
    expect(english).toContain('aria-label="Breadcrumb"');
    expect(english).toContain('data-variant="default"');
  });

  test("Dialog hides when closed and exposes dialog semantics when open", () => {
    const closed = renderToStaticMarkup(
      <Dialog open={false} title="Cím" onClose={() => undefined}>
        Tartalom
      </Dialog>,
    );
    expect(closed).toBe("");

    const open = renderToStaticMarkup(
      <Dialog open title="Új tanár" onClose={() => undefined}>
        <p>Űrlap</p>
      </Dialog>,
    );
    expect(open).toContain('role="dialog"');
    expect(open).toContain('aria-modal="true"');
    expect(open).toContain('aria-label="Új tanár"');
    expect(open).toContain('aria-label="Bezárás"');
    expect(open).toContain("bg-petrikbg");
    expect(open).toContain("Új tanár");
    expect(open).toContain("Űrlap");
  });

  test("nested dialogs only handle keys for the topmost dialog", () => {
    const outerDialog = { contains: () => true } as unknown as HTMLElement;
    const innerDialog = { contains: () => true } as unknown as HTMLElement;
    const activeInInner = {
      closest: (selector: string) => (selector === '[role="dialog"]' ? innerDialog : null),
    } as unknown as Element;
    const activeInOuter = {
      closest: (selector: string) => (selector === '[role="dialog"]' ? outerDialog : null),
    } as unknown as Element;
    const activeOutside = { closest: () => null } as unknown as Element;

    expect(isTopmostDialog(outerDialog, activeInInner)).toBe(false);
    expect(isTopmostDialog(innerDialog, activeInInner)).toBe(true);
    expect(isTopmostDialog(outerDialog, activeInOuter)).toBe(true);
    expect(isTopmostDialog(outerDialog, activeOutside)).toBe(false);
    expect(
      isTopmostDialog(
        { contains: () => false } as unknown as HTMLElement,
        activeInOuter,
      ),
    ).toBe(false);
  });

  test("cn joins truthy class values", () => {
    expect(cn("a", false, undefined, "b", null, 0, "c")).toBe("a b c");
  });
});
