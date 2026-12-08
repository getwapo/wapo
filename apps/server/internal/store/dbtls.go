package store

import (
	"fmt"
	"log/slog"

	"github.com/jackc/pgx/v5/pgconn"
)

// DatabaseTLS describes the transport security a PostgreSQL DSN permits.
type DatabaseTLS struct {
	// PlaintextAllowed is true when any connection attempt may proceed without
	// TLS (sslmode disable, allow or prefer, including the libpq default).
	PlaintextAllowed bool
	// Unverified is true when TLS is used without checking the server
	// certificate chain and host name (sslmode require or verify-ca).
	Unverified bool
}

// InspectDatabaseTLS reports the effective TLS policy of dsn as pgx resolves it,
// including PG* environment defaults and fallback configurations.
func InspectDatabaseTLS(dsn string) (DatabaseTLS, error) {
	config, err := pgconn.ParseConfig(dsn)
	if err != nil {
		return DatabaseTLS{}, err
	}

	attempts := append([]*pgconn.FallbackConfig{{TLSConfig: config.TLSConfig}}, config.Fallbacks...)

	var status DatabaseTLS

	for _, attempt := range attempts {
		switch {
		case attempt.TLSConfig == nil:
			status.PlaintextAllowed = true
		case attempt.TLSConfig.InsecureSkipVerify:
			// verify-ca also sets InsecureSkipVerify and checks the chain itself, but
			// skips host-name verification, so both are treated as unverified.
			status.Unverified = true
		}
	}

	return status, nil
}

// CheckDatabaseTLS applies DB_TLS_MODE. "off" skips the check, "warn" logs
// when deployed is true, and "require" refuses DSNs that permit plaintext.
func CheckDatabaseTLS(dsn, mode string, deployed bool) error {
	if mode == "off" {
		return nil
	}

	status, err := InspectDatabaseTLS(dsn)
	if err != nil {
		return fmt.Errorf("DATABASE_URL: %w", err)
	}

	if mode == "require" && status.PlaintextAllowed {
		return fmt.Errorf("DB_TLS_MODE=require: DATABASE_URL permits unencrypted connections; use sslmode=verify-full")
	}

	if mode == "warn" && deployed {
		if status.PlaintextAllowed {
			slog.Warn("database connection may be unencrypted; set sslmode=verify-full and DB_TLS_MODE=require")
		} else if status.Unverified {
			slog.Warn("database TLS does not verify the server identity; prefer sslmode=verify-full")
		}
	}

	return nil
}
