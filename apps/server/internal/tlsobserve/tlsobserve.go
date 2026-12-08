// Package tlsobserve records which TLS version and key exchange outbound
// connections negotiate, so operators can confirm that peers such as Meta,
// webhook receivers and SMTP relays use hybrid post-quantum key agreement.
package tlsobserve

import (
	"crypto/tls"
	"log/slog"
	"net/http"
	"sync"
)

// maxTracked bounds memory when peers are customer-controlled (webhook URLs).
const maxTracked = 4096

var (
	mu   sync.Mutex
	seen = map[string]struct{}{}
)

// PostQuantum reports whether the negotiated key exchange includes ML-KEM.
func PostQuantum(curve tls.CurveID) bool {
	switch curve {
	case tls.X25519MLKEM768, tls.SecP256r1MLKEM768, tls.SecP384r1MLKEM1024:
		return true
	default:
		return false
	}
}

// Record logs the negotiated parameters once per component and host.
func Record(component, host string, state *tls.ConnectionState) {
	if state == nil || !state.HandshakeComplete {
		return
	}

	key := component + "|" + host

	mu.Lock()
	_, done := seen[key]
	if !done && len(seen) < maxTracked {
		seen[key] = struct{}{}
	}

	mu.Unlock()

	if done {
		return
	}

	slog.Info("outbound TLS negotiated",
		"component", component,
		"host", host,
		"version", tls.VersionName(state.Version),
		"key_exchange", state.CurveID.String(),
		"post_quantum", PostQuantum(state.CurveID),
	)
}

type transport struct {
	base      http.RoundTripper
	component string
}

func (t transport) RoundTrip(req *http.Request) (*http.Response, error) {
	res, err := t.base.RoundTrip(req)
	if err == nil && res.TLS != nil {
		Record(t.component, req.URL.Hostname(), res.TLS)
	}

	return res, err
}

// Transport wraps base (http.DefaultTransport when nil) without changing its
// behavior; it only observes the TLS state of completed responses.
func Transport(base http.RoundTripper, component string) http.RoundTripper {
	if base == nil {
		base = http.DefaultTransport
	}

	return transport{base: base, component: component}
}
