# daystack

**আমার হিসাব** — ব্যক্তিগত টাকার হিসাবের ডেস্কটপ অ্যাপ। আয়-ব্যয়, অ্যাকাউন্ট, ধার-দেনা, বাজেট ও রিপোর্ট — সব এক জায়গায়, সম্পূর্ণ অফলাইনে।

- স্ট্যাক: **Go + Wails v2 + React (TypeScript) + SQLite**
- অফলাইন-ফার্স্ট, কোনো সাইন-আপ নেই, ডেটা নিজের কম্পিউটারে
- বাংলাদেশি মুদ্রা (৳), লাখ-কোটি গ্রুপিং, বাংলা/ইংরেজি সংখ্যা
- প্ল্যাটফর্ম: macOS, Windows, Linux (Wails)

## শুরু করুন

পূর্বশর্ত: Go 1.22+, Node 20+, Wails CLI।

```bash
go install github.com/wailsapp/wails/v2/cmd/wails@latest
export PATH="$PATH:$(go env GOPATH)/bin"

make dev             # ডেভেলপমেন্ট (হট রিলোড)
make test            # Go + frontend tests
make build           # ডেভেলপমেন্ট বিল্ড
make release-macos   # universal DMG → release/
```

macOS রিলিজ (সাইনিং, নোটারাইজেশন, Gatekeeper, GitHub Actions):
[docs/RELEASING.md](./docs/RELEASING.md)।

ডেটা ফাইল: `~/Library/Application Support/AmarHisab/data/hisab.db` (macOS), `%APPDATA%\AmarHisab\data\hisab.db` (Windows)। পরীক্ষার জন্য `DAYSTACK_DATA_DIR` দিয়ে বদলানো যায়।

## এখন পর্যন্ত যা আছে

- **অ্যাকাউন্ট:** তৈরি, আর্কাইভ, ব্যালেন্স, স্থানান্তর, সমন্বয়
- **লেনদেন:** আয়/ব্যয়/স্থানান্তর/সমন্বয়, মাস ও অ্যাকাউন্ট ফিল্টার, মুছে ফেলা (soft delete)
- **ড্যাশবোর্ড:** মোট ব্যালেন্স, মাসিক আয়-ব্যয়-সঞ্চয়, পাওনা-দেনা, খরচের ব্রেকডাউন, সাম্প্রতিক লেনদেন
- **রিপোর্ট:** মাসিক সারসংক্ষেপ, ক্যাটাগরি অনুযায়ী আয়-ব্যয়
- **সেটিংস:** ভাষা (বাংলা/ইংরেজি), সংখ্যা (বাংলা/ইংরেজি)
- **ভিত্তি:** SQLite মাইগ্রেশন, লেজার নিয়ম, বাংলা মানি ফরম্যাটিং, i18n, ডিজাইন টোকেন

ধার-দেনা, বাজেট/লক্ষ্য, রিমাইন্ডার, রিপোর্ট এক্সপোর্ট, ব্যাকআপ ও পিন লক এখনো বাকি — বিস্তারিত [কাজের তালিকা](./docs/TASKS.md)-এ।

## ডকুমেন্টেশন

সম্পূর্ণ প্রোডাক্ট ডকুমেন্ট, ডেটা মডেল, হিসাবের নিয়ম ও ধাপে ধাপে কাজের তালিকা:

**[docs/README.md](./docs/README.md)**

| দ্রুত লিংক | বিষয় |
|---|---|
| [প্রোডাক্ট ডকুমেন্ট](./docs/01-why-this-app.md) | অধ্যায় ১–১০ |
| [ডেটা মডেল](./docs/technical/data-model.md) | SQLite স্কিমা ও সম্পর্ক |
| [হিসাবের নিয়ম](./docs/technical/ledger-rules.md) | ব্যালেন্স, রিপোর্ট, বাজেট, রিমাইন্ডার, এক্সপোর্ট |
| [কাজের তালিকা](./docs/TASKS.md) | ধাপ ০–৭, নির্ভরতা ও গ্রহণযোগ্যতার মান |
| [পরিভাষা](./docs/glossary.md) | বাংলা ↔ English ↔ কোড |

## প্রজেক্ট কাঠামো

```
main.go              Wails এন্ট্রি, ডেটা ফোল্ডার
app.go               Wails বাইন্ডিং
internal/            Go: store, ledger, accounts, categories, settings, money
frontend/src/        React: pages, components, lib, styles, i18n
docs/                প্রোডাক্ট ও টেকনিক্যাল ডকুমেন্টেশন
```
