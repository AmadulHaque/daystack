# অধ্যায় ৯ — আর্কিটেকচার: Go + Wails + React

## টেক স্ট্যাক (চূড়ান্ত)

| অংশ | প্রযুক্তি | ভূমিকা |
|---|---|---|
| **ডেস্কটপ কাঠামো** | Wails (v2) | Go দিয়ে ডেস্কটপ অ্যাপ বানানোর ফ্রেমওয়ার্ক — ছোট ইনস্টলার, কম মেমরি, দ্রুত চালু হয়; Windows / macOS / Linux-এ চলে |
| **ব্যাকএন্ড লজিক** | Go | হিসাবের সব নিয়ম, ডেটাবেস পড়া-লেখা, রিপোর্ট তৈরি, ব্যাকআপ — সব Go অংশে |
| **ফ্রন্টএন্ড** | React JS (TypeScript, HTML/CSS) | সব স্ক্রিন ও ইন্টারফেস; Wails-এর ভেতরের ব্রাউজার ভিউতে চলে |
| **ডেটাবেস** | SQLite (লোকাল ফাইল) | সার্ভার লাগে না, একটি ফাইলেই সব ডেটা, কপি করলেই ব্যাকআপ |
| **যোগাযোগ** | Wails Binding | React থেকে Go ফাংশন সরাসরি ডাকা যায় — আলাদা API সার্ভার লাগে না |
| **রপ্তানি** | PDF ও CSV / Excel | Go অংশে তৈরি হয়ে ফাইল হিসেবে সংরক্ষণ |

## ডেটা রাখার পদ্ধতি — হাইব্রিড, পছন্দ ব্যবহারকারীর

> **চূড়ান্ত সিদ্ধান্ত: মূল ডেটা সবসময় লোকালে থাকবে।** সার্ভার মূল অ্যাপ চালানোর জন্য লাগবে না — সার্ভার শুধু ব্যাকআপ ও সিঙ্কের জন্য, তাও শুধু ব্যবহারকারী Enable করলে।

সেটিংসে একটি টগল থাকবে: **“সার্ভার ব্যাকআপ ও সিঙ্ক”** (ডিফল্টে বন্ধ)।

| মোড | কী হবে |
|---|---|
| **শুধু লোকাল (টগল বন্ধ — ডিফল্ট)** | সব ডেটা শুধু নিজের কম্পিউটারের SQLite ফাইলে। কোনো ডেটা বাইরে যাবে না, ইন্টারনেট লাগবে না, সাইন-আপ লাগবে না। লোকাল ব্যাকআপ আগের মতোই চলবে। |
| **হাইব্রিড (টগল চালু — Enable করলে)** | মূল ডেটা তখনও লোকালেই থাকবে ও অ্যাপ লোকাল থেকেই চলবে। ব্যবহারকারীর নিজের সার্ভারে (সার্ভার আগেই আছে বলে ধরা হয়েছে) শুধু ব্যাকআপের কপি যাবে ও সিঙ্ক হবে। সার্ভার বন্ধ থাকলে অ্যাপ থামবে না — ইন্টারনেট ফিরলে সিঙ্ক নিজে নিজে মিলে যাবে। |

টগল যেকোনো সময় বন্ধ করা যাবে। বন্ধ করলে সার্ভারে পাঠানো বন্ধ হবে, লোকাল ডেটা ও কাজে কোনো বদল আসবে না।

**সমর্থিত ব্যবস্থা:** Windows 10/11 প্রথমে। Wails দিয়ে একই কোড থেকে পরে macOS ও Linux সংস্করণও বানানো যাবে।

## মডিউলার আর্কিটেকচার

> আজ ছোট, কাল বড় — কাঠামো এমনভাবে সাজাতে হবে যাতে ভবিষ্যতে নতুন ফিচার যোগ করলে মূল অ্যাপ বদলাতে না হয়।

কাঠামোর দুটি স্তর: উপরের স্তরে **সার্ভিস**, তার ভিতরে **মডিউল**।

### সার্ভিস স্তর

প্রতিটি সার্ভিস (যেমন Finance Management) অ্যাপে নিজেকে **নিবন্ধন** করবে একটি ছোট বর্ণনা দিয়ে:

```ts
type ServiceManifest = {
  id: string;              // "finance"
  name: { bn: string; en: string };
  icon: string;
  menu: MenuItem[];        // sidebar entries
  defaultRoute: string;    // first screen (usually dashboard)
};
```

হেডার ও বটম বার এই তালিকা থেকেই নিজে নিজে তৈরি হবে। তাই নতুন সার্ভিস যোগ করা মানে **নতুন সার্ভিসের ফোল্ডার যোগ করা ও নিবন্ধনে এক লাইন যোগ করা** — হেডার, সাইডবার বা বটম বারের কোড বদলাতে হবে না।

Enable / Disable শুধু একটি সেটিং। Disable করলে সার্ভিস লেআউট থেকে সরে যাবে, ডেটা থেকে যাবে।

### মডিউল স্তর

প্রতিটি সার্ভিসের ভিতরের ফিচার হবে নিজস্ব একটি মডিউল: **নিজের ডেটা, নিজের নিয়ম, নিজের স্ক্রিন**। একটি মডিউল বদলালে বা নতুন মডিউল যোগ করলে বাকিগুলোতে হাত দিতে হবে না।

### প্রথম সংস্করণের মডিউল

`accounts` — অ্যাকাউন্ট · `transactions` — আয়-ব্যয় · `loans` — ধার-দেনা · `budgets` — বাজেট · `people` — ব্যক্তি · `reports` — রিপোর্ট · `settings` — সেটিংস · `backup` — ব্যাকআপ · `sync` — সিঙ্ক (টগল চালু থাকলেই)

## ফোল্ডার ও কোড সংগঠন

```
main.go                       Wails entry point, data directory, embed
app.go                        Wails bindings (App struct)
internal/
  store/                      SQLite connection + versioned migrations
    migrations/0001_init.sql
  ledger/                     transactions, balances, monthly summary, dashboard
  accounts/                   account CRUD, archive
  categories/                 categories list/create/archive
  settings/                   typed key-value settings
  money/                      poisha formatting (South Asian grouping)
  apperr/                     stable error codes for the frontend
frontend/
  src/
    pages/                    Dashboard, Transactions, Accounts, Reports, Settings
    components/               Card, Money, Modal, EmptyState, Icon, TransactionForm
    services/                 service registry (next milestone)
    lib/                      API facade, types, money/date helpers
    styles/                   design tokens + app styles
    i18n.ts                   bn/en strings
```

> বাস্তবায়নে Wails-এর জন্য `main.go` রুটে রাখা হয়েছে; মডিউলের ফোল্ডারগুলো `internal/`-এ। সার্ভিস রেজিস্ট্রি (`frontend/src/services/`) এখনো `App.tsx`-এর মেনু তালিকা দিয়ে কাজ করছে — T-004-এ পূর্ণ ম্যানিফেস্ট ভিত্তিক হবে।

## নতুন মডিউল যোগ করার নিয়ম — এই ৫ ধাপ

1. **Go-তে মডিউলের নিজের ফোল্ডার** তৈরি, ভেতরে শুধু ওই মডিউলের নিয়ম ও ডেটা।
2. **ডেটাবেসে নতুন টেবিল লাগলে আলাদা মাইগ্রেশন** — পুরনো টেবিলে হাত নয়।
3. **Wails Binding দিয়ে মডিউলের ফাংশনগুলো** ফ্রন্টএন্ডের জন্য খুলে দেওয়া।
4. **React-এ মডিউলের নিজের পেজ ও কম্পোনেন্ট**, সাইডবারে একটি মেনু আইটেম যোগ।
5. **সাধারণ অংশ** (টাকার ফরম্যাট, তারিখ, নিশ্চিতকরণ পপ-আপ) নতুন করে না বানিয়ে `components` থেকে ব্যবহার।

## সম্প্রসারণ সহজ রাখার নিয়ম

- **মডিউলগুলো একে অপরের ভেতরের কোডে হাত দেবে না** — যোগাযোগ হবে নির্দিষ্ট ফাংশনের মাধ্যমে।
- উদাহরণ: ধার পরিশোধ হলে `loans` মডিউল `accounts` মডিউলের ব্যালেন্স বদলের ফাংশন ডাকবে, সরাসরি তার ডেটা বদলাবে না।

```go
// ভালো — নির্দিষ্ট ইন্টারফেসের মাধ্যমে
type BalanceWriter interface {
    ApplyMovement(accountID string, delta int64, ref LedgerRef) error
}

// খারাপ — অন্য মডিউলের টেবিলে সরাসরি লেখা
db.Exec("UPDATE accounts SET balance = balance + ? ...", ...)
```

- **সব টাকার চলাচল একটি লেজার দিয়ে** — প্রতিটি মডিউল নিজের ব্যালেন্স রাখবে না; `ledger` প্যাকেজ একটি সত্যের উৎস (single source of truth)। বিস্তারিত: `technical/ledger-rules.md`।
- **ভবিষ্যতের সম্ভাব্য মডিউল:** সঞ্চয়ের লক্ষ্য, বিল রিমাইন্ডার, রসিদের ছবি, একাধিক মুদ্রা, মোবাইল সিঙ্ক।

## Wails Binding — API পৃষ্ঠা

প্রতিটি মডিউল `Bind` করা একটি স্ট্রাক্ট হিসেবে ফ্রন্টএন্ডে দেখা যাবে। নামকরণের নিয়ম:

| Go | TypeScript |
|---|---|
| `AccountsService.List() ([]Account, error)` | `ListAccounts(): Promise<Account[]>` |
| `TransactionsService.Create(input TransactionInput) (Transaction, error)` | `CreateTransaction(input): Promise<Transaction>` |
| `LoansService.AddPayment(loanID string, input PaymentInput) (Loan, error)` | `AddLoanPayment(loanID, input): Promise<Loan>` |
| `ReportsService.MonthlySummary(year int, month int) (Summary, error)` | `GetMonthlySummary(year, month): Promise<Summary>` |

নিয়ম:

- সব ইনপুট/আউটপুট টাইপ Wails-এর জন্য export করা, JSON ট্যাগসহ।
- টাকার পরিমাণ Go-তে `int64` (পয়সা), TypeScript-এ `number` — কিন্তু ফর্ম্যাটিং শুধু `formatMoney()` দিয়ে।
- প্রতিটি কলে `context.Context` নয় (Wails নিজেই ম্যানেজ করে); দীর্ঘ কাজ (ব্যাকআপ/এক্সপোর্ট) event দিয়ে অগ্রগতি জানাবে।
- এরর ফ্রন্টএন্ডে ব্যবহারকারীর ভাষায় অনুবাদ হবে (error code → i18n key)।
