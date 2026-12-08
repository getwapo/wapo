package store

import (
	"strings"
	"testing"
)

func TestSecretHas256BitsOfEntropy(t *testing.T) {
	first, second := Secret("wapo"), Secret("wapo")

	if !strings.HasPrefix(first, "wapo_") || len(first) != len("wapo_")+64 {
		t.Fatalf("unexpected secret shape: %q", first)
	}

	if first == second {
		t.Fatal("secrets repeat")
	}

	if len(ID("key")) != len("key_")+32 {
		t.Fatal("identifier length changed")
	}
}

func TestInspectDatabaseTLS(t *testing.T) {
	for _, name := range []string{"PGSSLMODE", "PGSSLROOTCERT", "PGSSLCERT", "PGSSLKEY"} {
		t.Setenv(name, "")
	}

	const base = "postgres://wapo:secret@db.example:5432/wapo"

	cases := []struct {
		dsn                   string
		plaintext, unverified bool
	}{
		{base + "?sslmode=disable", true, false},
		{base + "?sslmode=allow", true, true},
		{base + "?sslmode=prefer", true, true},
		{base, true, true}, // libpq default is prefer
		{base + "?sslmode=require", false, true},
		{base + "?sslmode=verify-full", false, false},
	}

	for _, tc := range cases {
		status, err := InspectDatabaseTLS(tc.dsn)
		if err != nil {
			t.Fatalf("%s: %v", tc.dsn, err)
		}

		if status.PlaintextAllowed != tc.plaintext || status.Unverified != tc.unverified {
			t.Errorf("%s: got %+v, want plaintext=%v unverified=%v", tc.dsn, status, tc.plaintext, tc.unverified)
		}
	}
}

func TestCheckDatabaseTLSModes(t *testing.T) {
	t.Setenv("PGSSLMODE", "")

	plain := "postgres://wapo@db.example/wapo?sslmode=disable"
	verified := "postgres://wapo@db.example/wapo?sslmode=verify-full"

	if err := CheckDatabaseTLS(plain, "require", true); err == nil {
		t.Fatal("require accepted a plaintext DSN")
	}

	if err := CheckDatabaseTLS(verified, "require", true); err != nil {
		t.Fatalf("require rejected verify-full: %v", err)
	}

	for _, mode := range []string{"off", "warn"} {
		if err := CheckDatabaseTLS(plain, mode, true); err != nil {
			t.Fatalf("%s must not block startup: %v", mode, err)
		}
	}

	if err := CheckDatabaseTLS("postgres://%zz", "warn", true); err == nil {
		t.Fatal("invalid DSN accepted")
	}
}
