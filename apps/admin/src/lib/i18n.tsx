import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "hu" | "en";

const EN: Record<string, string> = {
  "Admin": "Admin",
  "Áttekintés": "Overview",
  "Hírek": "News",
  "Tanárok": "Teachers",
  "Dokumentumok": "Documents",
  "Beállítások": "Settings",
  "Felhasználók": "Users",
  "Kilépés": "Sign out",
  "Szerkesztő": "Editor",
  "Jóváhagyó": "Reviewer",
  "Szerző": "Author",
  "Inaktív": "Inactive",
  "Munkamenet ellenőrzése…": "Checking session…",
  "Admin menü": "Admin menu",
  "Ugrás a tartalomra": "Skip to content",
  "Nyelv": "Language",
  "Ehhez az oldalhoz nincs jogosultságod.": "You do not have permission to view this page.",

  "Belépés": "Sign in",
  "Adminisztrációs felület. Új fiókot csak adminisztrátor hozhat létre.":
    "Administration. New accounts can only be created by an administrator.",
  "E-mail": "Email",
  "Jelszó": "Password",
  "Sikertelen bejelentkezés": "Sign-in failed",
  "A kezdeti admin fiókot a szerver hozza létre az ADMIN_EMAIL és ADMIN_PASSWORD környezeti változókból; ez a fiók nem törölhető.":
    "The initial admin account is created from the ADMIN_EMAIL and ADMIN_PASSWORD environment variables; it cannot be deleted.",

  "Hírek, tanárok, dokumentumok és fiókok egy helyen.":
    "News, teachers, documents and accounts in one place.",
  "Jóváhagyásra váró hírek": "Posts awaiting review",
  "Nincs jóváhagyásra váró hír.": "No posts are waiting for review.",
  "Gyors műveletek": "Quick actions",
  "Új hír": "New post",
  "Tanár hozzáadása": "Add teacher",
  "Dokumentum feltöltése": "Add document",
  "Felhasználó létrehozása": "Create user",
  "Összes hír": "All posts",
  "A fiókodhoz még nincs hozzáférés rendelve. Kérj szerepkört egy adminisztrátortól.":
    "Your account has no access yet. Ask an administrator for a role.",

  "Tartalom": "Content",
  "Közzététel": "Publishing",
  "Hozzáférés": "Access",
  "Intézmény": "School",
  "Betöltés…": "Loading…",
  "Betöltési hiba": "Loading failed",
  "Mentési hiba": "Saving failed",
  "Hiba": "Error",
  "Mentés": "Save",
  "Törlés": "Delete",
  "Szerkesztés": "Edit",
  "Frissítés": "Refresh",
  "Bezárás": "Close",
  "Keresés": "Search",
  "Válassz kategóriát…": "Choose a category…",
  "Cím / slug / kategória / szerző": "Title / slug / category / author",
  "találat": "results",
  "oldal": "page",
  "Előző": "Previous",
  "Következő": "Next",
  "Műveletek": "Actions",
  "Sorrend": "Order",
  "Publikált": "Published",
  "Rejtett": "Hidden",
  "Védett": "Protected",
  "Piszkozat": "Draft",
  "Jóváhagyásra vár": "Pending review",
  "Rendszer-admin": "System admin",
  "Publikálás": "Publish",
  "Elrejtés": "Hide",

  "Cím": "Title",
  "Slug": "Slug",
  "Kategória": "Category",
  "Kivonat": "Excerpt",
  "Borítókép": "Cover image",
  "Név": "Name",
  "Munkakör": "Role",
  "Munkakör / tantárgy": "Role / subject",
  "Elérhetőség": "Contact",
  "Terem": "Room",
  "Fotó": "Photo",
  "Fájl": "File",
  "Szerepkör": "Role",
  "Létrehozva": "Created",
  "Dátum": "Date",
  "Állapot": "Status",

  "hír": "post",
  "jóváhagyásra vár": "awaiting review",
  "Hír szerkesztése": "Edit post",
  "Beküldés jóváhagyásra": "Submit for review",
  "Jóváhagyás": "Approve",
  "Visszaküldés": "Send back",
  "Jóváhagyási sor": "Approval queue",
  "Saját hírek": "Your posts",
  "Beküldve": "Submitted",
  "Javításra visszaküldve": "Returned for revision",
  "Visszaküldve:": "Returned:",
  "Előzmények": "History",
  "Hír jóváhagyása": "Approve post",
  "Visszaküldés javításra": "Return for revision",
  "Jóváhagyás és publikálás": "Approve and publish",
  "Megjegyzés (nem kötelező)": "Note (optional)",
  "Indoklás (kötelező)": "Reason (required)",
  "Indoklás:": "Reason:",
  "Javításra visszaküldve.": "Returned for revision.",
  "Javítás után a lista nézetben küldheted be újra.":
    "Fix it, then submit it again from the list.",
  "Jóváhagyás után a hír azonnal publikálásra kerül.":
    "Approving publishes the post immediately.",
  "A szerző az indoklást látja, javíthat és újraküldheti a hírt.":
    "The author sees the reason, can edit the post and submit it again.",
  "A visszaküldéshez indoklás kötelező.": "A reason is required to send a post back.",
  "ismeretlen szerző": "unknown author",
  "Miért küldöd vissza? (kötelező)": "Why are you sending it back? (required)",
  "Módosítva": "Edited",
  "Beküldve jóváhagyásra": "Submitted for review",
  "Jóváhagyó szerkesztette": "Edited by reviewer",
  "Visszaküldve javításra": "Returned for revision",
  "Jóváhagyva és publikálva": "Approved and published",
  "Törölve": "Deleted",
  "A mentés nem változtatja meg a hír állapotát.":
    "Saving does not change the post status.",
  "Az új hír piszkozatként jön létre; beküldés után jóváhagyásra vár.":
    "A new post is created as a draft; once submitted it awaits review.",
  "Piszkozat létrehozása": "Create draft",
  "Új hírt piszkozatként hozhatsz létre, majd beküldheted jóváhagyásra. Beküldés után a hír zárolt; visszaküldés esetén a vezetői indoklás mellett szerkesztheted újra.":
    "You can create posts as drafts and submit them for review. After submitting, the post is locked; if it is returned you can edit it again with the reviewer's reason attached.",

  "tanár": "teacher",
  "Új tanár": "New teacher",
  "Tanári kar": "Teaching staff",
  "Tanár szerkesztése": "Edit teacher",
  "Tanár létrehozása": "Create teacher",
  "Még nincs tanár.": "No teachers yet.",

  "kategória": "category",
  "dokumentum": "document",
  "Új dokumentum": "New document",
  "Új kategória": "New category",
  "Dokumentumtár": "Document library",
  "Dokumentum szerkesztése": "Edit document",
  "Dokumentum létrehozása": "Create document",
  "Kategória létrehozása": "Create category",
  "Kategória törlése": "Delete category",
  "Még nincs kategória.": "No categories yet.",
  "Nincs dokumentum ebben a kategóriában.": "No documents in this category.",
  "Még nincs feltöltött dokumentum.": "No documents uploaded yet.",

  "Fiókok": "Accounts",
  "Új felhasználó": "New user",
  "Jelszó visszaállítása": "Reset password",
  "Nincs jogosultság": "No permission",
  "A felhasználók kezeléséhez adminisztrátori szerepkör szükséges.":
    "Managing users requires the administrator role.",
  "Fiókok létrehozása és szerepkörök módosítása.":
    "Create accounts and change roles.",
  "Új jelszó": "New password",
  "A jelszó legalább 8 karakter legyen.": "The password must be at least 8 characters.",
  "Érvényes e-mail címet adj meg": "Enter a valid email",
  "Csak kisbetűk, számok és kötőjelek használhatók": "Use lowercase letters, numbers and dashes",
  "Ismeretlen jogosultság": "Unknown permission",
  "Elutasításhoz indoklás szükséges": "Rejection requires a note",
  "A diákok száma kötelező": "Student count is required",
  "Túl rövid: legalább 1 karakter szükséges": "Too small: expected string to have >=1 characters",
  "Érvénytelen e-mail cím": "Invalid email address",
  "Kötelező mező": "Invalid input: expected string, received undefined",
  "A szám nem lehet negatív": "Too small: expected number to be >=0",

  "Oldal beállításainak kezelése": "Manage site settings",
  "A nyilvános oldal statisztikáiban megjelenő értékek.":
    "Values shown in the public site statistics.",
  "Iskola adatai": "School data",
  "Diákok száma": "Student count",
  "Ez a szöveg jelenik meg a kezdőlapon és a bemutatkozás oldalon. Számot írj be, ha szeretnéd, hogy felszámlálással jelenjen meg.":
    "This text is shown on the homepage and the about page. Enter a number to have it count up.",
  "Beállítások mentése": "Save settings",
  "Mentve.": "Saved.",
  "A beállítások szerkesztéséhez Beállítások kezelése jogosultság szükséges.":
    "Editing settings requires the Manage site settings permission.",
  "Fiókok és jogosultságok kezelése.": "Manage accounts and permissions.",
  "Nincs kiválasztott jogosultság — a fiók csak be tud jelentkezni.": "No permissions selected — the account can only sign in.",
  "Dokumentum kiválasztása": "Choose document",
  "Dokumentum cseréje": "Change document",
  "Dokumentum eltávolítása": "Remove document",
  "Nincs kiválasztott dokumentum. Védett dokumentumhoz hagyd üresen.": "No document selected. Leave empty for a protected document.",
  "Új dokumentum feltöltése": "Upload new document",
  "PDF, Office, TXT, CSV, ZIP · max 25 MB": "PDF, Office, TXT, CSV, ZIP · max 25 MB",
  "Dokumentumok törlése": "Delete documents",
  "Táblázat sorai": "Table rows",
  "Táblázat oszlopai": "Table columns",
  "Beszúrás": "Insert",
  "Dokumentum": "Document",
  "jogosultság": "permissions",

  "Média": "Media",
  "Áttekintés megtekintése": "View dashboard",
  "Hírek listázása (piszkozatok is)": "List posts (including drafts)",
  "Hír létrehozása": "Create post",
  "Hír törlése": "Delete post",
  "Hír beküldése jóváhagyásra": "Submit post for review",
  "Hír jóváhagyása / elutasítása": "Approve / reject post",
  "Hír publikálása": "Publish post",
  "Médiatár megtekintése": "View media library",
  "Kép feltöltése": "Upload image",
  "Kép törlése": "Delete image",
  "Tanárok listázása (rejtettek is)": "List teachers (including hidden)",
  "Tanárok kezelése": "Manage teachers",
  "Dokumentumok listázása": "List documents",
  "Dokumentumok és kategóriák kezelése": "Manage documents and categories",
  "Felhasználók megtekintése": "View users",
  "Felhasználók létrehozása, szerkesztése, törlése": "Create, edit and delete users",
  "További jogosultságok adása": "Grant extra permissions",
  "Jogosultságok": "Permissions",
  "További jogosultságok": "Extra permissions",
  "Jogosultságok betöltése…": "Loading permissions…",
  "Jogosultságok mentése": "Save permissions",
  "Jogosultságlista hiba": "Permission catalog failed to load",
  "Újrapróbálás": "Retry",
  "egyedi": "custom",
  "(szerepkör)": "(role)",
  "A felhasználók kezeléséhez `users.view` jogosultság szükséges.":
    "Managing users requires the `users.view` permission.",

  "Kép kiválasztása": "Choose image",
  "Kép cseréje": "Change image",
  "Kép eltávolítása": "Remove image",
  "Új kép feltöltése": "Upload new image",
  "Feltöltés…": "Uploading…",
  "Képek törlése": "Delete images",
  "Még nincs feltöltött kép.": "No images uploaded yet.",
  "JPEG, PNG, WebP, AVIF, GIF · max 25 MB": "JPEG, PNG, WebP, AVIF, GIF · max 25 MB",
  "Feltöltési hiba": "Upload failed",
  "Kép keresése": "Search images",
  "Kép keresése…": "Search images…",
  "Dokumentum keresése": "Search documents",
  "Dokumentum keresése…": "Search documents…",
  "Nincs találat.": "No results.",
  "Nincs médiatár-megtekintési jogosultságod.": "Your account cannot view the media library.",
  "Továbbiak betöltése": "Load more",
  "Leírás (alt szöveg)": "Description (alt text)",
  "Írd le a kép tartalmát": "Describe what the image shows",
  "Kép beszúrása": "Insert image",
  "Kép beszúrása a tartalomba": "Insert image into content",
  "Galéria beszúrása": "Insert gallery",
  "Hivatkozás": "Link",
  "Hivatkozás URL-je": "Link URL",
  "Félkövér": "Bold",
  "Dőlt": "Italic",
  "Áthúzott": "Strikethrough",
  "Cím 2": "Heading 2",
  "Cím 3": "Heading 3",
  "Felsorolás": "Bullet list",
  "Számozott lista": "Numbered list",
  "Idézet": "Quote",
  "Táblázat": "Table",
  "Visszavonás": "Undo",
  "Újra": "Redo",
};

const HU: Record<string, string> = Object.fromEntries(
  Object.entries(EN).map(([hu, en]) => [en, hu]),
);

const ATTRIBUTES = ["placeholder", "title", "aria-label"] as const;

type Ctx = {
  lang: Lang;
  setLang: (lang: Lang) => void;
};

const I18nContext = createContext<Ctx>({ lang: "hu", setLang: () => {} });

const DYNAMIC_EN: [RegExp, string][] = [
  [/^Törlés: (.+)$/, "Delete: $1"],
  [/^Szerepkör — (.+)$/, "Role — $1"],
  [/^(\d+) kép kiválasztva$/, "$1 images selected"],
  [/^Beszúrás \((\d+)\)$/, "Insert ($1)"],
  [/^(\d+) hír · (\d+) jóváhagyásra vár$/, "$1 posts · $2 awaiting review"],
  [/^(\d+) hír · (\d+) publikálva$/, "$1 posts · $2 published"],
  [/^(\d+) tanár$/, "$1 teachers"],
  [/^(\d+) kategória · (\d+) dokumentum$/, "$1 categories · $2 documents"],
  [/^(\d+) találat · (\d+)\/(\d+)\. oldal$/, "$1 results · page $2 of $3"],
  [/^Jogosultságok — (.+)$/, "Permissions — $1"],
  [/^(\d+) egyedi$/, "$1 custom"],
  [/^(\d+) jogosultság$/, "$1 permissions"],
];

export const translateValue = (value: string, lang: Lang) => {
  if (lang === "en") {
    for (const [pattern, replacement] of DYNAMIC_EN) {
      if (pattern.test(value.trim())) return value.trim().replace(pattern, replacement);
    }
  }

  const map = lang === "en" ? EN : HU;
  const key = value.trim();
  const translated = map[key];
  if (!translated) return value;
  return value.replace(key, translated);
};

const TEXT_SKIP_SELECTOR =
  "[data-no-translate], [contenteditable], input, textarea, select, script, style";
const ATTRIBUTE_SKIP_SELECTOR = "[data-no-translate], [contenteditable], script, style";

export const isSkippedTextParent = (parent: Element | null) => {
  if (!parent) return true;
  if ("isContentEditable" in parent && (parent as HTMLElement).isContentEditable) return true;
  return parent.closest(TEXT_SKIP_SELECTOR) !== null;
};

export const isSkippedAttributeElement = (element: Element) => {
  if ("isContentEditable" in element && (element as HTMLElement).isContentEditable) return true;
  return element.closest(ATTRIBUTE_SKIP_SELECTOR) !== null;
};

const translateNode = (node: Node, lang: Lang) => {
  if (node.nodeType === Node.TEXT_NODE) {
    const parent = node.parentElement;
    if (isSkippedTextParent(parent)) return;
    const text = node.nodeValue ?? "";
    const next = translateValue(text, lang);
    if (next !== text) node.nodeValue = next;
    return;
  }

  if (!(node instanceof Element)) return;
  if (isSkippedAttributeElement(node)) return;

  for (const attribute of ATTRIBUTES) {
    const value = node.getAttribute(attribute);
    if (!value) continue;
    const next = translateValue(value, lang);
    if (next !== value) node.setAttribute(attribute, next);
  }

  for (const child of Array.from(node.childNodes)) translateNode(child, lang);
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const stored = window.localStorage.getItem("admin-lang");
    if (stored === "hu" || stored === "en") return stored;
    return navigator.language.toLowerCase().startsWith("hu") ? "hu" : "en";
  });

  const setLang = (next: Lang) => {
    window.localStorage.setItem("admin-lang", next);
    setLangState(next);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    translateNode(document.body, lang);

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          translateNode(mutation.target, lang);
        } else if (mutation.type === "childList") {
          for (const node of Array.from(mutation.addedNodes)) translateNode(node, lang);
        } else if (mutation.type === "attributes" && mutation.target) {
          translateNode(mutation.target, lang);
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATTRIBUTES],
    });

    return () => observer.disconnect();
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang }), [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
