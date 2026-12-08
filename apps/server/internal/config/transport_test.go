package config

import (
	"strings"
	"testing"
)

func setMinimalEnv(t *testing.T) {
	t.Helper()
	t.Setenv("DATABASE_URL", "postgres://wapo@localhost/wapo?sslmode=disable")
	t.Setenv("ENCRYPTION_KEY", "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=")
	t.Setenv("BOOTSTRAP_API_KEY", "")
	t.Setenv("ADMIN_API_KEY", "")
	t.Setenv("SMTP_HOST", "")
	t.Setenv("SMTP_MIN_TLS", "")
	t.Setenv("DB_TLS_MODE", "")
}

func TestTransportSecurityDefaults(t *testing.T) {
	setMinimalEnv(t)

	c, err := Load()
	if err != nil {
		t.Fatal(err)
	}

	if c.SMTPMinTLS != "1.2" || c.DBTLSMode != "warn" {
		t.Fatalf("unexpected defaults: SMTPMinTLS=%q DBTLSMode=%q", c.SMTPMinTLS, c.DBTLSMode)
	}
}

func TestTransportSecurityValidation(t *testing.T) {
	cases := []struct{ name, value, wantErr string }{
		{"SMTP_MIN_TLS", "1.3", ""},
		{"SMTP_MIN_TLS", "1.1", "SMTP_MIN_TLS"},
		{"DB_TLS_MODE", "REQUIRE", ""},
		{"DB_TLS_MODE", "off", ""},
		{"DB_TLS_MODE", "strict", "DB_TLS_MODE"},
	}

	for _, tc := range cases {
		setMinimalEnv(t)
		t.Setenv(tc.name, tc.value)

		_, err := Load()
		if tc.wantErr == "" && err != nil {
			t.Errorf("%s=%s rejected: %v", tc.name, tc.value, err)
		}

		if tc.wantErr != "" && (err == nil || !strings.Contains(err.Error(), tc.wantErr)) {
			t.Errorf("%s=%s: got %v, want error mentioning %s", tc.name, tc.value, err, tc.wantErr)
		}
	}
}
