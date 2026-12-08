package tlsobserve

import (
	"crypto/tls"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestPostQuantumClassification(t *testing.T) {
	if !PostQuantum(tls.X25519MLKEM768) || !PostQuantum(tls.SecP256r1MLKEM768) || !PostQuantum(tls.SecP384r1MLKEM1024) {
		t.Fatal("hybrid ML-KEM exchange not recognized")
	}

	if PostQuantum(tls.X25519) || PostQuantum(tls.CurveP256) || PostQuantum(0) {
		t.Fatal("classical exchange reported as post-quantum")
	}
}

// Go's default client and server configurations negotiate hybrid ML-KEM. This
// guards against a future CurvePreferences override silently disabling it.
func TestTransportObservesDefaultHybridKeyExchange(t *testing.T) {
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusNoContent)
	}))
	defer server.Close()

	client := server.Client()
	client.Transport = Transport(client.Transport, "test")

	res, err := client.Get(server.URL)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()

	if res.StatusCode != http.StatusNoContent || res.TLS == nil {
		t.Fatalf("response altered: status=%d tls=%v", res.StatusCode, res.TLS != nil)
	}

	if !PostQuantum(res.TLS.CurveID) {
		t.Fatalf("default key exchange is %s, want hybrid ML-KEM", res.TLS.CurveID)
	}
}

func TestRecordIsBounded(t *testing.T) {
	mu.Lock()
	seen = map[string]struct{}{}
	mu.Unlock()

	state := &tls.ConnectionState{HandshakeComplete: true, Version: tls.VersionTLS13, CurveID: tls.X25519MLKEM768}
	for i := range maxTracked + 10 {
		Record("test", string(rune(i+0x100)), state)
	}

	Record("test", "incomplete", &tls.ConnectionState{})
	Record("test", "nil", nil)

	mu.Lock()
	defer mu.Unlock()

	if len(seen) != maxTracked {
		t.Fatalf("tracked %d hosts, want %d", len(seen), maxTracked)
	}
}
