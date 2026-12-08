package config

import (
	"bytes"
	"encoding/base64"
	"encoding/hex"
	"strings"
	"testing"
)

func TestParseEncryptionKeyKeepsExistingFormats(t *testing.T) {
	raw := bytes.Repeat([]byte{0xA7}, 32)

	fromBase64, err := ParseEncryptionKey(base64.StdEncoding.EncodeToString(raw))
	if err != nil || !bytes.Equal(fromBase64, raw) {
		t.Fatalf("base64 key changed: %x %v", fromBase64, err)
	}

	for _, encoded := range []string{hex.EncodeToString(raw), strings.ToUpper(hex.EncodeToString(raw))} {
		fromHex, hexErr := ParseEncryptionKey(encoded)
		if hexErr != nil || !bytes.Equal(fromHex, raw) {
			t.Fatalf("hex key not decoded: %x %v", fromHex, hexErr)
		}
	}
}

func TestParseEncryptionKeyDerivesFromPassphrase(t *testing.T) {
	passphrase := "Zq8mK2vR7tLx4NwP9bHc3JfY6sGd1EaUoVi5ZrTkQnM" // 43 alphanumeric characters

	first, err := ParseEncryptionKey(passphrase)
	if err != nil || len(first) != 32 {
		t.Fatalf("passphrase rejected: %v", err)
	}

	second, _ := ParseEncryptionKey(passphrase)
	if !bytes.Equal(first, second) {
		t.Fatal("derivation is not deterministic")
	}

	other, _ := ParseEncryptionKey(passphrase + "x")
	if bytes.Equal(first, other) {
		t.Fatal("different passphrases derived the same key")
	}

	if bytes.Equal(first, []byte(passphrase[:32])) {
		t.Fatal("passphrase used without derivation")
	}
}

func TestParseEncryptionKeyRejectsWeakValues(t *testing.T) {
	for _, value := range []string{
		"",
		base64.StdEncoding.EncodeToString(bytes.Repeat([]byte{1}, 16)), // 128-bit base64
		strings.Repeat("a", MinEncryptionPassphrase-1),
		hex.EncodeToString(bytes.Repeat([]byte{1}, 16)), // 32 hex characters
	} {
		if _, err := ParseEncryptionKey(value); err == nil {
			t.Errorf("accepted weak key %q", value)
		}
	}
}
