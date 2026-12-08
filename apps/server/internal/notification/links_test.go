package notification

import "testing"

func TestInvitationLinkUsesPathRouting(t *testing.T) {
	got := invitationLink("https://console.example.com", "invite_a+b/c")
	want := "https://console.example.com/accept-invitation?token=invite_a%2Bb%2Fc"

	if got != want {
		t.Fatalf("invitationLink = %q, want %q", got, want)
	}
}
