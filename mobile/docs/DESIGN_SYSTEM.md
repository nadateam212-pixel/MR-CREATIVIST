# Design system

Primary #155EEF, secondary #2D7FF9, navy #071A52 and the existing highlight, semantic and neutral colors remain the MR Creativist identity. Light and dark palettes use the same brand accents with accessible text and surfaces. Appearance is persisted locally as system/light/dark.

The shell uses a rounded pinned header, compact navigation, active-tab pill, safe areas, a centered content width of 760 points, clear section headings, rounded cards and 44-point controls. Components include Button, IconButton, Card, SearchBar, Chip, Field, SectionHeader, Metric, StateView and cached RemoteImage. Existing hero and logo assets are used. Native text scaling is retained; detailed screen reader and contrast verification remain pending.

Reference patterns from EDCO inform grouping and density. Future refinement includes animated skeletons, native sheets, polished transitions, full localization, more immersive media and device-specific verification.

NativeWind 4.2.7 and Tailwind CSS 3.4.17 supply the TSX className styles in screen code and shared components. Brand tokens live in global.css and tailwind.config.js; palette variables adapt to the persistent light/dark appearance. Native image sizing, safe-area insets, gestures, video, animations and dynamic platform values use React Native styles and APIs.

Onboarding contains three full-height stages in a non-scrolling safe-area layout. Flexible illustrations shrink to available height, with the final stage presenting registration, sign-in and guest browsing. Account login, registration, email OTP, recovery and reset are separate native flows.

## Reference-driven refinement (1.0.2)

- EDCO: PwaShell, course screen, checkout and ProductRow inform compact navigation, measured product thumbnails, course progression and structured payment summary.
- IRIZA TASTE JUNE: MessageThread, SupportChat and Checkout inform the persistent composer, assistant conversation history, avatars, compact bubbles and clearly visible payment action.
- NYAMBA APP: tabs layout, account menu, settings and checkout inform the rounded active selection, grouped preferences, safe-area spacing and payment-selection cards.

The MR Creativist implementation retains its own blue/navy palette. All registered routes use shared NativeWind components with accessible entrance motion, updated typography, expanded cards, responsive content, and consistent empty/loading/error states. Course and product details include media selection, content overview and contextual facts based on available API values. Learning uses previous/next lesson controls and real persisted progress. Chat and checkout use a fixed action/composer region within safe areas.
