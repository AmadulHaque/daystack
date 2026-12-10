# ডেটা মডেল (SQLite)

> **নীতি:** সব টাকার পরিমাণ **পয়সায় পূর্ণসংখ্যা** (`INTEGER`) হিসেবে রাখা হবে — `float` নয়। ৳ ১২,৫০০ = `1250000` পয়সা। ফর্ম্যাটিং শুধু UI-তে।
>
> **সিঙ্গেল সোর্স অফ ট্রুথ:** অ্যাকাউন্টের ব্যালেন্স `accounts` টেবিলে সঞ্চিত থাকে না — `transactions` + `opening_balance` থেকে হিসাব হয় (দেখুন `ledger-rules.md`)। এতে ব্যালেন্স কখনো ডেটার সঙ্গে মিলবে না — এই সমস্যা থাকবে না।

## ER সারসংক্ষেপ

```mermaid
erDiagram
    accounts ||--o{ transactions : "from_account"
    accounts ||--o{ transactions : "to_account"
    categories ||--o{ transactions : "category"
    people ||--o{ loans : "person"
    loans ||--o{ loan_installments : "schedule"
    loans ||--o{ loan_payments : "payments"
    accounts ||--o{ loan_payments : "account"
    goals ||--o{ goal_contributions : "allocations"
    accounts ||--o{ goal_contributions : "from_account"
    categories ||--o{ budgets : "category"
    bills ||--o{ transactions : "bill"
    transactions ||--o{ transactions : "reversal_of"
```

## টেবিল: `accounts`

| কলাম | টাইপ | নিয়ম | টীকা |
|---|---|---|---|
| `id` | TEXT | PK | UUID v4 |
| `name` | TEXT | NOT NULL | ব্যবহারকারীর দেওয়া নাম |
| `type` | TEXT | CHECK `cash\|mobile\|bank\|card\|other` | অধ্যায় ২ |
| `provider` | TEXT | NULL | বিকাশ, নগদ, ব্যাংকের নাম |
| `identifier` | TEXT | NULL | নম্বরের শেষ ৪ ডিজিট / শাখা |
| `opening_balance` | INTEGER | NOT NULL DEFAULT 0 | পয়সা; ঋণাত্মক হতে পারে (ক্রেডিট কার্ড) |
| `currency` | TEXT | NOT NULL DEFAULT 'BDT' | ভবিষ্যতের জন্য |
| `is_archived` | INTEGER | NOT NULL DEFAULT 0 | মুছে ফেলা হয় না |
| `sort_order` | INTEGER | NOT NULL DEFAULT 0 | |
| `created_at` | TEXT | NOT NULL | ISO-8601 UTC |
| `updated_at` | TEXT | NOT NULL | ISO-8601 UTC |

```sql
CREATE TABLE accounts (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  type            TEXT NOT NULL CHECK (type IN ('cash','mobile','bank','card','other')),
  provider        TEXT,
  identifier      TEXT,
  opening_balance INTEGER NOT NULL DEFAULT 0,
  currency        TEXT NOT NULL DEFAULT 'BDT',
  is_archived     INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0,1)),
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);
CREATE INDEX idx_accounts_archived ON accounts(is_archived, sort_order);
```

## টেবিল: `categories`

| কলাম | টাইপ | নিয়ম | টীকা |
|---|---|---|---|
| `id` | TEXT | PK | |
| `name` | TEXT | NOT NULL | |
| `kind` | TEXT | CHECK `income\|expense\|transfer` | ধার/পরিশোধের ক্যাটাগরি নেই |
| `icon` | TEXT | NULL | icon key |
| `color` | TEXT | NOT NULL | `#RRGGBB` |
| `is_system` | INTEGER | DEFAULT 0 | ডিফল্ট ক্যাটাগরি |
| `is_archived` | INTEGER | DEFAULT 0 | মুছলে archive, লেনদেন অক্ষত |
| `sort_order` | INTEGER | DEFAULT 0 | |
| `created_at` | TEXT | NOT NULL | |

```sql
CREATE TABLE categories (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  kind        TEXT NOT NULL CHECK (kind IN ('income','expense','transfer')),
  icon        TEXT,
  color       TEXT NOT NULL DEFAULT '#64748b',
  is_system   INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL,
  UNIQUE (kind, name)
);
```

> সিস্টেম ক্যাটাগরি মুছলে `is_archived = 1`; পুরনো লেনদেনের `category_id` অক্ষত থাকে এবং UI-তে “অন্যান্য” হিসেবে দেখায়।

## টেবিল: `transactions` — একমাত্র লেজার

| কলাম | টাইপ | নিয়ম | টীকা |
|---|---|---|---|
| `id` | TEXT | PK | |
| `kind` | TEXT | CHECK (নিচে) | লেনদেনের ধরন |
| `amount` | INTEGER | NOT NULL, `> 0` | সর্বদা ধনাত্মক; দিক `kind` ঠিক করে |
| `date` | TEXT | NOT NULL | `YYYY-MM-DD` (স্থানীয় তারিখ) |
| `account_id` | TEXT | NOT NULL FK | টাকা যেদিক থেকে গেল/এলো |
| `to_account_id` | TEXT | NULL FK | শুধু `transfer` |
| `category_id` | TEXT | NULL FK | income/expense/adjustment |
| `person_id` | TEXT | NULL FK | ধার-সংক্রান্ত kind-এ |
| `loan_id` | TEXT | NULL FK | ধার-সংক্রান্ত kind-এ |
| `bill_id` | TEXT | NULL FK | বিল পরিশোধ থেকে তৈরি হলে |
| `note` | TEXT | NULL | এক লাইন |
| `reversal_of` | TEXT | NULL FK | ভুল এন্ট্রি বাতিলের লিংক (ঐচ্ছিক) |
| `created_at` | TEXT | NOT NULL | |
| `updated_at` | TEXT | NOT NULL | |
| `deleted_at` | TEXT | NULL | Trash; ৩০ দিন পর purge |

**kind-এর মান:**

| kind | অর্থ | ব্যালেন্সে প্রভাব | রিপোর্টে |
|---|---|---|---|
| `income` | আয় | account `+amount` | আয় |
| `expense` | ব্যয় | account `−amount` | ব্যয় |
| `transfer` | অ্যাকাউন্ট বদল | from `−amount`, to `+amount` | কোনো আয়-ব্যয়ে নয় |
| `adjustment` | সমন্বয় | account `±amount` (`amount` ধনাত্মক, দিক `note`/সহায়ক কলামে নয় — নিচে দেখুন) | আলাদা লাইনে |
| `loan_out` | ধার দিলেন (পাওনা সৃষ্টি) | account `−amount` | নয় |
| `loan_in` | ধার নিলেন (দেনা সৃষ্টি) | account `+amount` | নয় |
| `loan_repayment_in` | পাওনা ফেরত পেলেন | account `+amount` | নয় |
| `loan_repayment_out` | দেনা শোধ করলেন | account `−amount` | নয় |

> **সমন্বয়ের চিহ্ন:** `adjustment`-এর জন্য `amount` ধনাত্মক রাখুন এবং `note`-এ “ব্যালেন্স বাড়ল / কমল” লিখুন — কিন্তু ব্যালেন্স হিসাবের জন্য `adjustment`-এ `to_account_id` বা একটি `direction` কলাম দরকার। **সিদ্ধান্ত:** `transactions`-এ অতিরিক্ত কলাম `direction` (`in|out`, NULL = kind থেকে নির্ধারিত) রাখা হবে শুধু `adjustment`-এর জন্য।

```sql
CREATE TABLE transactions (
  id            TEXT PRIMARY KEY,
  kind          TEXT NOT NULL CHECK (kind IN (
                  'income','expense','transfer','adjustment',
                  'loan_out','loan_in','loan_repayment_in','loan_repayment_out')),
  direction     TEXT CHECK (direction IN ('in','out')),
  amount        INTEGER NOT NULL CHECK (amount > 0),
  date          TEXT NOT NULL,
  account_id    TEXT NOT NULL REFERENCES accounts(id),
  to_account_id TEXT REFERENCES accounts(id),
  category_id   TEXT REFERENCES categories(id),
  person_id     TEXT REFERENCES people(id),
  loan_id       TEXT REFERENCES loans(id),
  bill_id       TEXT REFERENCES bills(id),
  note          TEXT,
  reversal_of   TEXT REFERENCES transactions(id),
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  deleted_at    TEXT
);

CREATE INDEX idx_tx_date        ON transactions(date);
CREATE INDEX idx_tx_account     ON transactions(account_id, date);
CREATE INDEX idx_tx_category    ON transactions(category_id, date);
CREATE INDEX idx_tx_kind        ON transactions(kind, date);
CREATE INDEX idx_tx_loan        ON transactions(loan_id);
CREATE INDEX idx_tx_deleted     ON transactions(deleted_at);
```

**CHECK নিয়ম (অ্যাপ্লিকেশন লেয়ারে + সম্ভব হলে DB-তে):**

- `kind = 'transfer'` ⇒ `to_account_id NOT NULL` এবং `to_account_id <> account_id`.
- `kind = 'transfer'` ⇒ `category_id` শুধু `kind='transfer'` ক্যাটাগরি হতে পারে (বা NULL)।
- `kind IN ('income','expense')` ⇒ `category_id NOT NULL`।
- `kind = 'adjustment'` ⇒ `direction NOT NULL`।
- অন্য kind-এ `direction` NULL।
- `kind LIKE 'loan%'` ⇒ `loan_id` ও `person_id NOT NULL`।

## টেবিল: `people`

| কলাম | টাইপ | নিয়ম |
|---|---|---|
| `id` | TEXT | PK |
| `name` | TEXT | NOT NULL |
| `phone` | TEXT | NULL (আন্তর্জাতিক ফরম্যাট `+8801XXXXXXXXX`) |
| `note` | TEXT | NULL |
| `created_at` | TEXT | NOT NULL |

নামে UNIQUE রাখা হবে না — একই নামের দুজন থাকতে পারে; UI-তে ফোন নম্বর দেখিয়ে আলাদা করা হবে।

## টেবিল: `loans`

| কলাম | টাইপ | নিয়ম | টীকা |
|---|---|---|---|
| `id` | TEXT | PK | |
| `person_id` | TEXT | NOT NULL FK | |
| `direction` | TEXT | CHECK `receivable\|payable` | পাওনা / দেনা |
| `principal` | INTEGER | NOT NULL `> 0` | মূল ধার (পয়সা) |
| `date` | TEXT | NOT NULL | ধার দেওয়া/নেওয়ার তারিখ |
| `account_id` | TEXT | NOT NULL FK | কোন অ্যাকাউন্ট থেকে/তে |
| `due_date` | TEXT | NULL | একক ফেরতের তারিখ |
| `status` | TEXT | CHECK `active\|partial\|repaid\|written_off\|overdue` | রিমাইন্ডারের জন্য `overdue` computed-ও হতে পারে |
| `note` | TEXT | NULL | কারণ |
| `written_off_at` | TEXT | NULL | |
| `write_off_reason` | TEXT | NULL | |
| `created_at` | TEXT | NOT NULL | |
| `updated_at` | TEXT | NOT NULL | |

**গুরুত্বপূর্ণ:** ধার তৈরি হলে এবং প্রতিটি পরিশোধে সংশ্লিষ্ট `transactions` সারি তৈরি হবে (`loan_out` / `loan_in` / `loan_repayment_*`)। `loans` টেবিল ব্যালেন্স ধরে না — সেটা লেজারের কাজ।

`status` কীভাবে নির্ধারিত হয়:

- `repaid` — মোট পরিশোধ ≥ `principal`।
- `written_off` — ব্যবহারকারী বাদ দিয়েছেন।
- `partial` — কিছু পরিশোধ হয়েছে, বাকি আছে।
- `overdue` — বাকি আছে এবং `due_date` বা কোনো unpaid installment-এর তারিখ < আজ।
- অন্যথায় `active`।

## টেবিল: `loan_installments`

| কলাম | টাইপ | নিয়ম |
|---|---|---|
| `id` | TEXT | PK |
| `loan_id` | TEXT | NOT NULL FK, ON DELETE CASCADE |
| `seq` | INTEGER | NOT NULL, ১ থেকে |
| `due_date` | TEXT | NOT NULL |
| `amount` | INTEGER | NOT NULL `> 0` |

`UNIQUE (loan_id, seq)`. পরিশোধ কোনো installment-এ সরাসরি বাঁধা থাকে না — FIFO নিয়মে (আগের কিস্তি আগে) বরাদ্দ হয়, ফলে ব্যবহারকারী যেকোনো পরিমাণ পরিশোধ করতে পারেন। একবারে পুরো শোধ হলে বাকি কিস্তি স্বয়ংক্রিয়ভাবে বন্ধ (paid) দেখাবে।

## টেবিল: `loan_payments`

| কলাম | টাইপ | নিয়ম |
|---|---|---|
| `id` | TEXT | PK |
| `loan_id` | TEXT | NOT NULL FK |
| `amount` | INTEGER | NOT NULL `> 0` |
| `date` | TEXT | NOT NULL |
| `account_id` | TEXT | NOT NULL FK |
| `transaction_id` | TEXT | NOT NULL FK, UNIQUE |
| `note` | TEXT | NULL |
| `created_at` | TEXT | NOT NULL |
| `deleted_at` | TEXT | NULL |

> পরিশোধ মুছলে সংশ্লিষ্ট `transactions` সারিও soft-delete হবে (একই আওয়ারে) — ব্যালেন্স ফিরে যাবে।

## টেবিল: `budgets`

| কলাম | টাইপ | নিয়ম | টীকা |
|---|---|---|---|
| `id` | TEXT | PK | |
| `name` | TEXT | NOT NULL | উপলক্ষের নাম বা ক্যাটাগরির নাম |
| `category_id` | TEXT | NULL FK | NULL হলে “সব ব্যয়” বা উপলক্ষ |
| `period` | TEXT | CHECK `monthly\|weekly\|custom\|event\|yearly` | |
| `limit_amount` | INTEGER | NOT NULL `> 0` | |
| `start_date` | TEXT | NOT NULL | |
| `end_date` | TEXT | NULL | custom/event-এ বাধ্যতামূলক |
| `is_active` | INTEGER | DEFAULT 1 | event শেষে 0 |
| `created_at` | TEXT | NOT NULL | |
| `updated_at` | TEXT | NOT NULL | |

খরচ সঞ্চিত থাকে না — নির্বাচিত সময়ে `transactions` থেকে হিসাব হয়। ৮০% সতর্কতা UI নিয়ম, ডেটা নয়।

## টেবিল: `goals`

| কলাম | টাইপ | নিয়ম |
|---|---|---|
| `id` | TEXT | PK |
| `name` | TEXT | NOT NULL |
| `target_amount` | INTEGER | NOT NULL `> 0` |
| `target_date` | TEXT | NULL |
| `account_id` | TEXT | NULL FK — কোন অ্যাকাউন্টে জমা হচ্ছে |
| `monthly_contribution` | INTEGER | NULL — রিমাইন্ডারের জন্য |
| `is_archived` | INTEGER | DEFAULT 0 |
| `created_at` | TEXT | NOT NULL |
| `updated_at` | TEXT | NOT NULL |

## টেবিল: `goal_contributions`

| কলাম | টাইপ | নিয়ম |
|---|---|---|
| `id` | TEXT | PK |
| `goal_id` | TEXT | NOT NULL FK |
| `account_id` | TEXT | NOT NULL FK |
| `amount` | INTEGER | NOT NULL `> 0` |
| `date` | TEXT | NOT NULL |
| `note` | TEXT | NULL |
| `created_at` | TEXT | NOT NULL |
| `deleted_at` | TEXT | NULL |

> **মোট ব্যালেন্স বদলায় না** — এটি অ্যাকাউন্টের টাকার উপর একটি “earmark”। `available = account_balance − sum(active goal contributions)`।

## টেবিল: `bills`

| কলাম | টাইপ | নিয়ম | টীকা |
|---|---|---|---|
| `id` | TEXT | PK | |
| `name` | TEXT | NOT NULL | বাড়ি ভাড়া, ইন্টারনেট ইত্যাদি |
| `amount` | INTEGER | NOT NULL `> 0` | |
| `account_id` | TEXT | NULL FK | পরিশোধের সময় প্রি-সিলেক্ট |
| `category_id` | TEXT | NULL FK | পরিশোধ হলে ব্যয়ের ক্যাটাগরি |
| `recurrence` | TEXT | CHECK `monthly\|weekly\|once` | |
| `due_day` | INTEGER | NULL, 1–31 | মাসিক/সাপ্তাহিকের জন্য |
| `due_date` | TEXT | NULL | `once`-এর জন্য |
| `reminder_days_before` | INTEGER | DEFAULT 3 | ০–৩০ |
| `is_active` | INTEGER | DEFAULT 1 | |
| `last_paid_at` | TEXT | NULL | Done করলে সেট হবে |
| `created_at` | TEXT | NOT NULL | |
| `updated_at` | TEXT | NOT NULL | |

> **মাসের ৩১ তারিখের নিয়ম:** যে মাসে ৩১ নেই (ফেব্রুয়ারি), সেদিক `due_day` সেই মাসের শেষ দিনে পড়বে — ক্যালেন্ডার লজিক `ledger-rules.md`-এ।

## টেবিল: `settings`

কি-ভ্যালু, মান JSON।

| `key` | মান | ডিফল্ট |
|---|---|---|
| `language` | `"bn"` \| `"en"` | `"bn"` |
| `numerals` | `"bn"` \| `"latin"` | `"bn"` |
| `theme` | `"light"` \| `"dark"` | `"light"` |
| `pin_hash` | string \| null | null |
| `pin_salt` | string \| null | null |
| `lock_timeout_minutes` | number | 15 |
| `backup_enabled` | boolean | true |
| `backup_keep` | number | 30 |
| `backup_folder` | string \| null | null (ডিফল্ট app data) |
| `sync_enabled` | boolean | false |
| `sync_server_url` | string \| null | null |
| `enabled_services` | string[] | `["finance"]` |
| `onboarding_done` | boolean | false |

`settings` ছাড়াও `schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT)` টেবিল থাকবে।

## মুছে ফেলা (Trash)

- `transactions`, `loans`, `loan_payments`, `goal_contributions`-এ `deleted_at`।
- UI-তে “আবর্জনা” স্ক্রিনে ৩০ দিনের মধ্যে ফিরিয়ে আনা যাবে।
- প্রতিদিন অ্যাপ চালু হলে purge job: `deleted_at < now − 30 days` সারি স্থায়ীভাবে মুছবে (সম্পর্কিত সারিসহ)।
- অ্যাকাউন্ট, ক্যাটাগরি, ব্যক্তি সরাসরি মুছে ফেলা যায় না — শুধু archive।

## ইনডেক্স ও পারফরম্যান্স

MVP-তে ডেটা আকার ছোট (কয়েক হাজার লেনদেন) — সাধারণ ইনডেক্সই যথেষ্ট। তবু:

- `transactions(date)` ও `transactions(account_id, date)` রাখুন — ড্যাশবোর্ড ও রিপোর্টের জন্য।
- ব্যালেন্স দরকার হলে `SUM` ভিউ ব্যবহার করুন; প্রয়োজনে `account_balances` ভিউ:

```sql
CREATE VIEW account_balances AS
SELECT a.id AS account_id,
       a.opening_balance
       + COALESCE(SUM(CASE
           WHEN t.kind IN ('income','loan_in','loan_repayment_in') THEN t.amount
           WHEN t.kind IN ('expense','loan_out','loan_repayment_out') THEN -t.amount
           WHEN t.kind = 'transfer' AND t.account_id = a.id THEN -t.amount
           WHEN t.kind = 'transfer' AND t.to_account_id = a.id THEN t.amount
           WHEN t.kind = 'adjustment' AND t.account_id = a.id
                THEN CASE t.direction WHEN 'in' THEN t.amount ELSE -t.amount END
           ELSE 0 END), 0) AS balance
FROM accounts a
LEFT JOIN transactions t
  ON (t.account_id = a.id OR t.to_account_id = a.id)
 AND t.deleted_at IS NULL
GROUP BY a.id;
```

> নোট: `transfer`-এর ক্ষেত্রে একই সারি দুই অ্যাকাউন্টে দুবার গণনা হয় — CASE শর্ত দুটি আলাদা শাখায় ভাগ করায় এটি সঠিক।
