package config

import (
	"strings"
	"testing"
)

func TestHTTPAddrResolution(t *testing.T) {
	cases := []struct {
		name, httpAddr, port, want, wantErr string
	}{
		{name: "default", want: ":8080"},
		{name: "platform port", port: "18080", want: ":18080"},
		{name: "trimmed port", port: " 3000 ", want: ":3000"},
		{name: "explicit address wins", httpAddr: "127.0.0.1:9090", port: "18080", want: "127.0.0.1:9090"},
		{name: "explicit address without port", httpAddr: ":7000", want: ":7000"},
		{name: "zero port", port: "0", wantErr: "PORT"},
		{name: "port too large", port: "65536", wantErr: "PORT"},
		{name: "non numeric port", port: "http", wantErr: "PORT"},
		{name: "invalid port ignored when address is explicit", httpAddr: ":8081", port: "nope", want: ":8081"},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			setMinimalEnv(t)
			t.Setenv("HTTP_ADDR", tc.httpAddr)
			t.Setenv("PORT", tc.port)

			c, err := Load()
			if tc.wantErr != "" {
				if err == nil || !strings.Contains(err.Error(), tc.wantErr) {
					t.Fatalf("expected %s error, got %v", tc.wantErr, err)
				}

				return
			}

			if err != nil {
				t.Fatal(err)
			}

			if c.Addr != tc.want {
				t.Fatalf("Addr = %q, want %q", c.Addr, tc.want)
			}
		})
	}
}

func TestConsoleOriginUsesFirstWebOrigin(t *testing.T) {
	cases := map[string]string{
		"https://console.example.com":                          "https://console.example.com",
		" https://console.example.com , http://localhost:5173": "https://console.example.com",
		"http://localhost:5173,https://console.example.com":    "http://localhost:5173",
	}

	for webOrigin, want := range cases {
		if got := (Config{WebOrigin: webOrigin}).ConsoleOrigin(); got != want {
			t.Fatalf("ConsoleOrigin(%q) = %q, want %q", webOrigin, got, want)
		}
	}
}
