import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router";
import { Panel } from "@petrikhu/ui";
import { ADMIN_NAV, ProtectedLayout } from "./components/ProtectedLayout";
import { usePermissions } from "./lib/permissions";
import { muted, page, panelTitle } from "./lib/ui";
import { DashboardPage } from "./pages/DashboardPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { LoginPage } from "./pages/LoginPage";
import { PostsPage } from "./pages/PostsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { TeachersPage } from "./pages/TeachersPage";
import { UsersPage } from "./pages/UsersPage";

const PAGE_BY_PATH: Record<string, ReactNode> = {
  "/": <DashboardPage />,
  "/posts": <PostsPage />,
  "/teachers": <TeachersPage />,
  "/documents": <DocumentsPage />,
  "/settings": <SettingsPage />,
  "/users": <UsersPage />,
};

function NoAccess() {
  return (
    <div className={page}>
      <Panel>
        <h2 className={panelTitle}>Nincs jogosultság</h2>
        <p className={muted}>Ehhez az oldalhoz nincs jogosultságod.</p>
      </Panel>
    </div>
  );
}

function RequirePermission({
  permission,
  children,
}: {
  permission: string;
  children: ReactNode;
}) {
  const permissions = usePermissions();
  if (!permissions.has(permission)) return <NoAccess />;
  return <>{children}</>;
}

function HomeRoute() {
  const permissions = usePermissions();
  if (permissions.has("dashboard.view")) return <DashboardPage />;
  const fallback = ADMIN_NAV.find(
    (link) => link.to !== "/" && permissions.has(link.permission),
  );
  return fallback ? <Navigate to={fallback.to} replace /> : <NoAccess />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedLayout />}>
        <Route index element={<HomeRoute />} />
        {ADMIN_NAV.filter((link) => link.to !== "/").map((link) => (
          <Route
            key={link.to}
            path={link.to.slice(1)}
            element={
              <RequirePermission permission={link.permission}>
                {PAGE_BY_PATH[link.to]}
              </RequirePermission>
            }
          />
        ))}
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
