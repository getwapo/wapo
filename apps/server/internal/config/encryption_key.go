package config

import (
	"crypto/hkdf"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
)

// MinEncryptionPassphrase is the shortest accepted passphrase. 43 random
// alphanumeric characters carry about 256 bits of entropy.
const MinEncryptionPassphrase = 43

const encryptionKeyInfo = "wapo credential encryption key v1"

var errEncryptionKey = errors.New("must be 32 random bytes as base64 or 64 hex characters, or a random passphrase of at least 43 characters")

// ParseEncryptionKey returns the 32-byte AES-256 key encoded in value. It
// accepts, in order:
//   - standard base64 of exactly 32 bytes (the format `wapo secrets` prints);
//   - 64 hexadecimal characters (e.g. `openssl rand -hex 32`);
//   - a random passphrase of at least MinEncryptionPassphrase characters,
//     stretched with HKDF-SHA256. This suits platforms whose secret
//     generators emit only alphanumeric text.
//
// The first two formats map to the same key bytes as before, so existing
// deployments keep their key. The passphrase must itself be high-entropy:
// HKDF does not strengthen a guessable value.
func ParseEncryptionKey(value string) ([]byte, error) {
	if value == "" {
		return nil, errEncryptionKey
	}

	if key, err := base64.StdEncoding.DecodeString(value); err == nil && len(key) == 32 {
		return key, nil
	}

	if len(value) == 64 {
		if key, err := hex.DecodeString(value); err == nil {
			return key, nil
		}
	}

	if len(value) < MinEncryptionPassphrase {
		return nil, errEncryptionKey
	}

	return hkdf.Key(sha256.New, []byte(value), nil, encryptionKeyInfo, 32)
}
