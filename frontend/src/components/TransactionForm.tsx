import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { api, errorMessage } from "../lib/api";
import { parseAmount, todayISO } from "../lib/money";
import type {
  AccountView,
  Category,
  TransactionKind,
} from "../lib/types";
import type { I18n } from "../i18n";
import { Modal } from "./ui";

const KINDS: TransactionKind[] = ["expense", "income", "transfer", "adjustment"];

export default function TransactionForm(props: {
  initialKind: TransactionKind;
  i18n: I18n;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t, bengaliNumerals } = props.i18n;
  const [kind, setKind] = useState<TransactionKind>(props.initialKind);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [accountId, setAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [direction, setDirection] = useState<"in" | "out">("out");
  const [note, setNote] = useState("");
  const [accounts, setAccounts] = useState<AccountView[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.getAccountViews(false), api.getCategories("")])
      .then(([accs, cats]) => {
        setAccounts(accs);
        setCategories(cats);
        setAccountId((prev) => prev || accs[0]?.id || "");
        setToAccountId((prev) => prev || accs[1]?.id || "");
      })
      .catch((e) => setError(errorMessage(e)));
  }, []);

  const kindCategories = useMemo(
    () =>
      categories.filter(
        (c) => c.kind === (kind === "income" ? "income" : "expense"),
      ),
    [categories, kind],
  );

  useEffect(() => {
    if (kind === "transfer" || kind === "adjustment") {
      setCategoryId("");
      return;
    }
    if (!kindCategories.some((c) => c.id === categoryId)) {
      setCategoryId(kindCategories[0]?.id ?? "");
    }
  }, [kind, kindCategories, categoryId]);

  const showCategory = kind === "income" || kind === "expense";
  const showToAccount = kind === "transfer";
  const showDirection = kind === "adjustment";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const poisha = parseAmount(amount);
    if (!Number.isFinite(poisha) || poisha <= 0) {
      setError(t("common.error") + " — " + t("common.amount"));
      return;
    }
    if (!accountId) {
      setError(t("common.error") + " — " + t("common.account"));
      return;
    }
    setSaving(true);
    try {
      await api.createTransaction({
        kind,
        amount: poisha,
        date,
        accountId,
        toAccountId: showToAccount ? toAccountId : undefined,
        categoryId: showCategory ? categoryId : undefined,
        direction: showDirection ? direction : undefined,
        note: note.trim() || undefined,
      });
      props.onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={t("transactions.new")}
      onClose={props.onClose}
      footer={
        <>
          <button type="button" className="btn secondary" onClick={props.onClose}>
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            form="transaction-form"
            className="btn primary"
            disabled={saving}
          >
            {t("common.save")}
          </button>
        </>
      }
    >
      <form id="transaction-form" className="form-grid" onSubmit={submit}>
        <label className="field">
          <span>{t("transactions.kind")}</span>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as TransactionKind)}
          >
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {t(`transactions.${k}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>{t("common.amount")}</span>
          <input
            className="amount"
            inputMode="decimal"
            autoFocus
            placeholder={bengaliNumerals ? "০" : "0"}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>

        <div className="form-row">
          <label className="field">
            <span>{t("common.date")}</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <label className="field">
            <span>{t("common.account")}</span>
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {showCategory && (
          <label className="field">
            <span>{t("common.category")}</span>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {kindCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {showToAccount && (
          <label className="field">
            <span>{t("transactions.toAccount")}</span>
            <select
              value={toAccountId}
              onChange={(e) => setToAccountId(e.target.value)}
            >
              {accounts
                .filter((a) => a.id !== accountId)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </label>
        )}

        {showDirection && (
          <label className="field">
            <span>{t("transactions.direction")}</span>
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value as "in" | "out")}
            >
              <option value="out">{t("transactions.direction.out")}</option>
              <option value="in">{t("transactions.direction.in")}</option>
            </select>
          </label>
        )}

        <label className="field">
          <span>{t("common.note")}</span>
          <input
            type="text"
            placeholder="বাজারের মাছ"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        {error && <div className="form-error">{error}</div>}
      </form>
    </Modal>
  );
}
