import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./lib/api";
import { makeI18n } from "./i18n";
import type { SettingsMap, TransactionKind } from "./lib/types";
import { Icon } from "./components/ui";
import TransactionForm from "./components/TransactionForm";
import Dashboard from "./pages/Dashboard";
import Accounts from "./pages/Accounts";
import Transactions from "./pages/Transactions";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";

type Route = "dashboard" | "transactions" | "accounts" | "reports" | "settings";

const MENU: { id: Route; icon: string }[] = [
  { id: "dashboard", icon: "dashboard" },
  { id: "transactions", icon: "list" },
  { id: "accounts", icon: "wallet" },
  { id: "reports", icon: "chart" },
  { id: "settings", icon: "gear" },
];

export default function App() {
  const [settings, setSettings] = useState<SettingsMap>({});
  const [route, setRoute] = useState<Route>("dashboard");
  const [refreshKey, setRefreshKey] = useState(0);
  const [txKind, setTxKind] = useState<TransactionKind | null>(null);
  const [accountFilter, setAccountFilter] = useState<string | undefined>();

  const i18n = useMemo(() => makeI18n(settings), [settings]);
  const t = i18n.t;

  useEffect(() => {
    api
      .getSettings()
      .then(setSettings)
      .catch(() => setSettings({}));
  }, []);

  const bump = useCallback(() => setRefreshKey((k) => k + 1), []);

  const changeSetting = useCallback(
    async (key: string, value: string) => {
      await api.setSetting(key, value);
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const openAccount = useCallback((id: string) => {
    setAccountFilter(id);
    setRoute("transactions");
  }, []);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-mark">৳</div>
          <div>
            <div className="brand-name">{t("app.name")}</div>
            <div className="brand-tagline">{t("app.tagline")}</div>
          </div>
        </div>

        <nav className="service-tabs" aria-label="Services">
          <button className="service-tab active" type="button">
            {t("service.finance")}
          </button>
        </nav>

        <div className="header-actions">
          <button
            className="icon-button"
            type="button"
            aria-label={t("nav.settings")}
            onClick={() => setRoute("settings")}
          >
            <Icon name="gear" />
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <div className="sidebar-label">{t("service.finance")}</div>
        <nav aria-label={t("service.finance")}>
          {MENU.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${route === item.id ? "active" : ""}`}
              onClick={() => {
                if (item.id === "transactions") setAccountFilter(undefined);
                setRoute(item.id);
              }}
            >
              <Icon name={item.icon} />
              <span>{t(`nav.${item.id}`)}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="content">
        {route === "dashboard" && (
          <Dashboard
            key={`d-${refreshKey}`}
            i18n={i18n}
            onQuickAdd={(kind) => setTxKind(kind)}
            onNavigate={setRoute}
            onOpenAccount={openAccount}
          />
        )}
        {route === "transactions" && (
          <Transactions
            key={`t-${refreshKey}`}
            i18n={i18n}
            accountId={accountFilter}
            onClearAccount={() => setAccountFilter(undefined)}
            onNew={() => setTxKind("expense")}
          />
        )}
        {route === "accounts" && (
          <Accounts
            key={`a-${refreshKey}`}
            i18n={i18n}
            onChanged={bump}
            onTransfer={() => setTxKind("transfer")}
            onOpenAccount={openAccount}
          />
        )}
        {route === "reports" && <Reports key={`r-${refreshKey}`} i18n={i18n} />}
        {route === "settings" && (
          <Settings i18n={i18n} settings={settings} onChange={changeSetting} />
        )}
      </main>

      <footer className="bottom-bar">
        <button className="service-tab active" type="button">
          {t("service.finance")}
        </button>
      </footer>

      {txKind && (
        <TransactionForm
          initialKind={txKind}
          i18n={i18n}
          onClose={() => setTxKind(null)}
          onSaved={() => {
            setTxKind(null);
            bump();
          }}
        />
      )}
    </div>
  );
}
