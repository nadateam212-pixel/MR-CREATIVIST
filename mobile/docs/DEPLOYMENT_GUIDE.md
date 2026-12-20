# Deployment guide

1. Review/smoke-test the Next.js API changes on an isolated environment; deploy the compatible backend before upgrading mobile clients. Set EXPO_PUBLIC_API_URL to the approved HTTPS backend. No private keys belong in the mobile app.
2. From mobile, run npm ci, npm run type-check and npx expo export --platform android --platform ios.
3. Android: use npm run android for a connected emulator/device. For release signing, use existing scripts/generate-android-signing.ps1 and scripts/build-signed-bundle.ps1 only with the approved signing key. Confirm versionCode and version increments before Play Console upload.
4. iOS: build with Xcode on macOS or an approved Expo build service. Existing bundle ID is ca.mrcreativist.app.
5. Validate the workflows and role boundaries described in TEST_REPORT.md, using test accounts and sandbox payment providers. Verify archive/delete prompts and privacy permissions. Release only when the screen inventory meets the applicable completion criteria.

Rollback: revert mobile source to the previously approved build and roll back the API changes together if needed. The new mobile endpoints and bearer adapters require no database migration.

## Local React Native web preview

Use the existing Next.js backend on port 3000 and Expo Metro web on port 5173. Metro proxies /api and /uploads to the local backend; MR_PREVIEW_BACKEND can override the upstream. Browser tokens are tab-scoped; native tokens remain in SecureStore. Expo web uses the same TSX routes as the native app.

Release 1.0.2 uses Android versionCode 3 and the existing upload-key configuration.
