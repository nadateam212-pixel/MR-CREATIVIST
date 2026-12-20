# Native features

Implemented in source: SecureStore tokens and appearance preference; image gallery permission and upload; native video player with fullscreen and picture-in-picture; native share sheet; haptic controls; external URL/phone actions; platform safe areas and system appearance. Persistent English, French and Kinyarwanda selection covers onboarding, settings labels and main tabs. Learning uses server progress; the course player measures playback while active.

Pending: camera and document picker, voice and video chat, biometric authentication, push registration and deep links, offline reconnect/sync and upload retry, full accessible native permission handling, complete screen localization and device matrix. No unnecessary hardware collection was added.

Native image viewer, session expiry handling, foreground query refresh and authenticated course ratings were also added.

Three full-height onboarding pages, a dedicated OTP verification screen, locally persisted cart, and payment status refresh were added. All website paths resolve to native screen candidates. Existing provider callbacks remain authoritative for payment completion.

The native security settings expose active mobile devices, current email-code policy, password recovery and account-scoped revocation of other devices. Session tokens and token hashes are excluded from responses.
