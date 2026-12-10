import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { I18n } from "../i18n";
import type { SettingsMap } from "../lib/types";
import { Card } from "../components/ui";

export default function Settings(props: {
  i18n: I18n;
  settings: SettingsMap;
  onChange: (key: string, value: string) => Promise<void>;
}) {
  const { t, language } = props.i18n;
  const [error, setError] = useState("");
  const [version, setVersion] = useState("");

  useEffect(() => {
    api
      .getVersion()
      .then(setVersion)
      .catch(() => setVersion(""));
  }, []);

  async function update(key: string, value: string) {
    setError("");
    try {
      await props.onChange(key, value);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">{t("settings.title")}</h1>
        </div>
      </header>

      {error && <div className="form-error" style={{ marginBottom: 16 }}>{error}</div>}

      <Card>
        <div className="setting-row">
          <div>
            <div className="setting-label">{t("settings.language")}</div>
          </div>
          <div className="segmented">
            <button
              className={language === "bn" ? "active" : ""}
              onClick={() => update("language", "bn")}
            >
              বাংলা
            </button>
            <button
              className={language === "en" ? "active" : ""}
              onClick={() => update("language", "en")}
            >
              English
            </button>
          </div>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">{t("settings.numerals")}</div>
          </div>
          <div className="segmented">
            <button
              className={props.i18n.bengaliNumerals ? "active" : ""}
              onClick={() => update("numerals", "bn")}
            >
              {t("settings.numerals.bn")}
            </button>
            <button
              className={!props.i18n.bengaliNumerals ? "active" : ""}
              onClick={() => update("numerals", "latin")}
            >
              {t("settings.numerals.latin")}
            </button>
          </div>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">{t("settings.about")}</div>
            <div className="setting-hint">
              {t("settings.version")} {version || "—"}
            </div>
          </div>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-hint">{t("settings.dataNote")}</div>
          </div>
        </div>
      </Card>
    </>
  );
}
