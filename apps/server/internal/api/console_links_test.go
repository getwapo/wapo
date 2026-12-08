package api

import "testing"

func TestProjectInvitationLinkUsesPathRouting(t *testing.T) {
	got := projectInvitationLink("https://console.example.com", "invite_a+b/c")
	want := "https://console.example.com/join-project?token=invite_a%2Bb%2Fc"

	if got != want {
		t.Fatalf("projectInvitationLink = %q, want %q", got, want)
	}
}
