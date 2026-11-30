# StaffKit: the AudienceKit management SDK (Swift)

StaffKit's private SwiftUI behind Focus, Velvet, Backstage, Soapbox and Arbiter. It builds on the
public AudienceKit SDK, the `audience-kit-sdk` submodule, which the root `Package.swift` adds as a
local package dependency: AudienceCore, AudienceKit and AudienceKitUI, and StaffKit's open API
modules, StaffKitCore, StaffKitServices, ArbiterModels and ArbiterControl, which live there (with
their tests) since SDK 0.97.0. Change those in the submodule and send the change to the SDK. Build and test from the repository root with `swift build` and
`swift test`.

## Using StaffKit outside this repository

StaffKit's API modules are open source: an app that only needs them adds the AudienceKit SDK by URL. StaffKit's
SwiftUI ships to other apps only as binaries: add
[lwm-luminx/staff-kit-binaries](https://github.com/lwm-luminx/staff-kit-binaries) by URL. It has the same products as
this package, as prebuilt XCFrameworks for iOS, the iOS simulator and macOS, and brings the AudienceKit SDK modules it
was built against, so don't also add `audience-kit-sdk` from source. This package itself can't be added by URL (its
SDK dependency is a local submodule), and its source isn't published. How the binaries are built and released:
[docs/BINARY_PACKAGE.md](../docs/BINARY_PACKAGE.md).

## Management kits

The package's main framework modules (`Package.swift` lists them all, with SoapboxUI, VenueMarqueeUI, StaffOnboarding, ArbiterModels and ArbiterControl):

| Framework | Responsibilities | Dependencies |
| --- | --- | --- |
| AudienceCore | `AudienceSession`, credentials, authentication, HTTP/GraphQL transport, configuration and shared primitives | Foundation |
| AudienceKit | Audience-facing discovery, people, venues, events, cover and admission services | AudienceCore |
| AudienceKitUI | Generated design tokens and common SwiftUI components such as `AudienceAvatar` | AudienceCore, AudienceKit |
| StaffKitCore | `AudienceManagementSession`, platform Facebook sign-in, audience selection and scoped device sessions; `StaffCable`, the one Action Cable socket that carries the GraphQL subscriptions (`GraphQLChannel`) | AudienceCore |
| StaffKitUI | The staff apps' palette, signature, welcome screen, rich chat messages (prompts included, and `PromptAnswerLabel` for answers), `EventChatPromptsView` and list components; the iPad pieces: `staffSidebarAdaptable()`, `StaffSidebarHeader`, `akReadableWidth()` and `StaffShortcut` (⌘1–⌘9, ⌘F, ⌘↩) | AudienceKitUI, StaffKit |
| StaffKit | `VenueManagementClient`, `TalentManagementClient` and `AudienceChatClient` (admins: every venue and locale room, posting as staff, pinning, removing, clearing, kicking and banning), listing edits, events, series, chat moderation, cover and device management; `doorFeed`, the door live (the `door` subscription); `chatFeed`, a venue's or locale's room live (`venueChat`, `localeChat`); `EventChatPromptsClient`, an event's chat prompts (`Event.chat`, `setEventChatPrompts`); `DecisionQueueClient`, the audience's decision queue (`decisions`, `decideEvaluation`, `decisionQueue`) | StaffKitCore |
| ArbiterUI | All of Arbiter's SwiftUI for iPadOS 17+ and macOS 14+ (`apps/arbiter` builds it for both): `ArbiterRoot`, `ArbiterAccount`, `ArbiterSettingsView`, `ArbiterWorkspace`, `DecisionDetailView`, `DecisionRow`, `ArbiterQueueModel` over a `DecisionSource`, `ArbiterSampleSource` | StaffKitUI, StaffKit, AudienceKitUI |
| ArbiterMac | The Mac app's own sections on ArbiterEngine: `ArbiterMacEngine`, `ArbiterMacSidebar`, `ArbiterMacWindows`, `GlamObserver`, `ArbiterMacSettings` (macOS 14+) | ArbiterUI, ArbiterEngine, StaffKit |

Management clients take `session: AudienceManagementSession`. They authenticate using the platform Facebook app, then select an authorized audience; the server remains authoritative for all permissions. The staff apps share one sign-in: give the session a `StaffCredentialStore` and `StaffKeychain.audienceStore(for:)`, and the credential (the token JSON the API issues; nothing decodes the JWT) and the chosen audience live in the `group.com.audiencekit.shared` keychain access group under one service per environment (`com.audiencekit.staff.next`, `com.audiencekit.staff.production`), so Focus, Velvet and Backstage sign in, switch audience and sign out together. `restoreAudience()` opens the remembered audience without swapping the server session again. A venue device's session (a redeemed device code) is bound to one device and stays in the app's own keychain item; `StaffCredentialStore` routes it there and never shares it. Apps call `restoreAudience()` again when they return to the foreground to pick up a sibling's change. Audience-facing services extend `AudienceSession`; `AudienceKitClient` remains its source-compatible alias.

Velvet and Backstage import the management modules. HotMess imports AudienceKit and AudienceKitUI. Focus, the audience administration app, uses the same management modules. The modules were called AudienceManagementCore, AudienceManagementKit and AudienceManagementUI until StaffKit; those names are gone now (import StaffKitCore, StaffKit and StaffKitUI), as are FocusKit, VelvetKit and BackstageKit.

The native test client and distribution instructions live in `apps/velvet/README.md`.

Focus, Velvet, and Backstage share Facebook app `713525445368431`, with separate
iOS bundle IDs. Register `com.audiencekit.Focus`, `com.audiencekit.Velvet`, and
`com.audiencekit.Backstage` under that app's iOS platform. Velvet and Backstage have native clients; Focus is being implemented separately. App Store Connect registration and distribution remain app-specific.

Use `ASWebAuthenticationSession` with callback `fb713525445368431://authorize`.
Apple routes the authentication callback only to the calling session, even when
multiple apps register the same scheme. Each `FacebookOAuth` instance generates
its own state and rejects callbacks from other sessions. The resulting session
is shared through `StaffCredentialStore`. Pass the exact same redirect URI during code exchange.
Meta's dashboard says URL scheme suffixes are unavailable from iOS 16, so these
iOS 17+ management clients do not use them. Do not substitute an ordinary browser
launch or native Facebook app switch for the authentication session without
reviewing callback routing.

Reference: https://developer.apple.com/documentation/authenticationservices/aswebauthenticationsession
