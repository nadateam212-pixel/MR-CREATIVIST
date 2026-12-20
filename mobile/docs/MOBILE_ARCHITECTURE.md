# Mobile architecture

Expo SDK 57 and React Native 0.86 are retained. React Navigation provides the native stack and bottom tabs. React Query owns network state, retry and request deduplication; Zustand owns authentication and appearance preferences. Access and refresh tokens use SecureStore. A new query client is created when the active identity changes. API calls use the configured public backend URL and bearer session.

The EDCO reference uses Expo Router, a shared header/tab shell, cached media, account sections, localization and offline fetch. MR Creativist keeps its existing stack and adapts the reusable shell, compact controls, horizontal content and role tools. Metro watches the shared pure wallet fee helpers.

Source is grouped into components, screens, navigation, API, auth and theme. Additional screen files cover account/discovery, records and creator workflows. The Next.js backend remains authoritative for roles, enrollment, payment, account records and approvals.
NativeWind transforms Tailwind classes with Babel and Metro. CSS custom properties provide theme colors; no separate web UI is required. Persistent cart stores product IDs and quantities, and the server validates totals. A typed route resolver maps website paths to registered native screen routes.
