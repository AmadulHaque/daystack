package money

import "testing"

func TestFormat(t *testing.T) {
	cases := []struct {
		poisha int64
		want   string
	}{
		{0, "৳ ০"},
		{1250000, "৳ ১২,৫০০"},
		{10000000, "৳ ১,০০,০০০"},
		{8450000, "৳ ৮৪,৫০০"},
		{-200000, "−৳ ২,০০০"},
		{123456789, "৳ ১২,৩৪,৫৬৭.৮৯"},
		{100, "৳ ১"},
		{150, "৳ ১.৫০"},
	}
	for _, c := range cases {
		if got := Format(c.poisha, Default); got != c.want {
			t.Errorf("Format(%d) = %q, want %q", c.poisha, got, c.want)
		}
	}
}

func TestFormatLatinDigits(t *testing.T) {
	got := Format(1234567*100+50, Options{BengaliDigits: false, Symbol: true, ShowSign: true})
	want := "+৳ 12,34,567.50"
	if got != want {
		t.Errorf("got %q, want %q", got, want)
	}
}

func TestGroup(t *testing.T) {
	cases := map[string]string{
		"1":         "1",
		"12":        "12",
		"123":       "123",
		"1234":      "1,234",
		"12345":     "12,345",
		"123456":    "1,23,456",
		"1234567":   "12,34,567",
		"123456789": "12,34,56,789",
	}
	for in, want := range cases {
		if got := group(in); got != want {
			t.Errorf("group(%q) = %q, want %q", in, got, want)
		}
	}
}
