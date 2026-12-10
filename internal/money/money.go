package money

import "strings"

// Amounts are stored as integer poisha (1 taka = 100 poisha) to avoid
// floating point rounding errors.

const Minus = "−"

type Options struct {
	BengaliDigits bool
	Symbol        bool
	ShowSign      bool
}

var Default = Options{BengaliDigits: true, Symbol: true}

var bengaliDigits = [...]rune{'০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'}

// Format renders an amount in poisha as a display string.
// Examples: 1250000 -> "৳ ১২,৫০০", 10000000 -> "৳ ১,০০,০০০".
func Format(poisha int64, o Options) string {
	neg := poisha < 0
	if neg {
		poisha = -poisha
	}

	taka := poisha / 100
	paisa := poisha % 100

	num := group(itod(taka))
	if paisa > 0 {
		num += "." + pad2(paisa)
	}
	if o.BengaliDigits {
		num = toBengali(num)
	}

	var b strings.Builder
	if neg {
		b.WriteString(Minus)
	} else if o.ShowSign {
		b.WriteString("+")
	}
	if o.Symbol {
		b.WriteString("৳ ")
	}
	b.WriteString(num)
	return b.String()
}

// group uses South Asian grouping: last three digits, then groups of two.
// 1234567 -> 12,34,567
func group(s string) string {
	if len(s) <= 3 {
		return s
	}
	tail := s[len(s)-3:]
	head := s[:len(s)-3]

	var parts []string
	for len(head) > 2 {
		parts = append([]string{head[len(head)-2:]}, parts...)
		head = head[:len(head)-2]
	}
	if head != "" {
		parts = append([]string{head}, parts...)
	}
	return strings.Join(parts, ",") + "," + tail
}

func itod(n int64) string {
	if n == 0 {
		return "0"
	}
	var buf [20]byte
	i := len(buf)
	for n > 0 {
		i--
		buf[i] = byte('0' + n%10)
		n /= 10
	}
	return string(buf[i:])
}

func pad2(n int64) string {
	if n < 10 {
		return "0" + itod(n)
	}
	return itod(n)
}

func toBengali(s string) string {
	var b strings.Builder
	for _, r := range s {
		if r >= '0' && r <= '9' {
			b.WriteRune(bengaliDigits[r-'0'])
			continue
		}
		b.WriteRune(r)
	}
	return b.String()
}
