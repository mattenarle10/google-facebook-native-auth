# Google + Facebook Native Auth (Expo SDK 53)

Clean template for native Google Sign-In and Facebook Login with Expo Router.

---

## What you get

- Native Google Sign-In via `@react-native-google-signin/google-signin`
- Native Facebook Login via `react-native-fbsdk-next`
- Example screen with sign-in/out flows and basic error handling
- iOS/Android config scaffolded with placeholders (no secrets committed)

---

## Prerequisites

- Xcode (iOS), Android Studio (Android), Node 18+
- Expo CLI: `npm i -g expo`

---

## 1) Clone and install

```bash
git clone https://github.com/<your-org>/<your-repo>.git google-facebook-native-auth
cd google-facebook-native-auth
npm install
```

---

## 2) Configure identifiers

Replace placeholders in these files:

- `app.json`
  - `ios.bundleIdentifier`: `<YOUR_IOS_BUNDLE_ID>`
  - `android.package`: `<YOUR_ANDROID_PACKAGE>`
  - `scheme`: a short unique string, e.g. `yourapp`
  - `plugins["@react-native-google-signin/google-signin"].iosUrlScheme`: `com.googleusercontent.apps.<YOUR_IOS_CLIENT_ID_SUFFIX>`
- `ios/googlepoc/Info.plist`
  - URL schemes: `yourapp`, `<YOUR_IOS_BUNDLE_ID>`, `fb<YOUR_FB_APP_ID>`, `com.googleusercontent.apps.<YOUR_IOS_CLIENT_ID_SUFFIX>`
  - `FacebookAppID`: `<YOUR_FB_APP_ID>`
- `android/app/src/main/res/values/strings.xml`
  - `facebook_app_id`: `<YOUR_FB_APP_ID>`
  - `facebook_client_token`: `<YOUR_FB_CLIENT_TOKEN>`
- `android/app/build.gradle`
  - `namespace` and `applicationId`: `<YOUR_ANDROID_PACKAGE>`
- `app/index.tsx`
  - `IOS_CLIENT_ID`: `<YOUR_IOS_CLIENT_ID>.apps.googleusercontent.com`

---

## 3) Create OAuth clients

Google Cloud Console → Credentials

- iOS OAuth client: Bundle ID = `<YOUR_IOS_BUNDLE_ID>`
- Android OAuth client: Package = `<YOUR_ANDROID_PACKAGE>` and SHA-1 from debug keystore:

```bash
keytool -list -v \
  -keystore ~/.android/debug.keystore \
  -alias androiddebugkey \
  -storepass android -keypass android
```

Keep the iOS Client ID and iOS URL scheme suffix handy.

Meta for Developers (Facebook)

- Create app (Consumer) → Add product "Facebook Login"
- iOS: set Bundle ID = `<YOUR_IOS_BUNDLE_ID>`
- Android: set Package = `<YOUR_ANDROID_PACKAGE>`, Default Activity = `<YOUR_ANDROID_PACKAGE>.MainActivity`
- Get App ID and Client Token
- Add Testers and keep app in Development while testing

---

## 4) Install native SDKs

```bash
npm install @react-native-google-signin/google-signin react-native-fbsdk-next
npx pod-install
```

---

## 5) Run dev builds

Dev client required (not Expo Go):

```bash
npm run ios
npm run android
```

If Android emulator can’t reach Metro:

```bash
npx expo start -c
adb reverse tcp:8081 tcp:8081
```

---

## Minimal usage in code

Google Sign-In

```tsx
import { useEffect } from 'react';
import { Button, Platform } from 'react-native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

export function GoogleButton() {
  useEffect(() => {
    GoogleSignin.configure({ iosClientId: '<YOUR_IOS_CLIENT_ID>.apps.googleusercontent.com' });
  }, []);

  const onPress = async () => {
    if (Platform.OS === 'android') await GoogleSignin.hasPlayServices();
    await GoogleSignin.signIn();
  };

  return <Button title="Sign in with Google" onPress={onPress} />;
}
```

Facebook Login

```ts
import { LoginManager, AccessToken } from 'react-native-fbsdk-next';

const res = await LoginManager.logInWithPermissions(['public_profile', 'email'], 'enabled');
if (!res.isCancelled) {
  const data = await AccessToken.getCurrentAccessToken();
  if (data?.accessToken) {
    const me = await fetch(`https://graph.facebook.com/me?fields=id,name,email&access_token=${data.accessToken}`);
    console.log(await me.json());
  }
}
```

---

## Notes and troubleshooting

- Rebuild after changing native config (`app.json`, Info.plist, Android files)
- iOS sheet closes instantly → wrong/missing `iosUrlScheme`
- Android Google `DEVELOPER_ERROR` → bad SHA-1 in Google Console
- Facebook SDK init errors → ensure Client Token and AutoInit enabled

---

## Security

- Do not commit client secrets, keystores, or plist/json with real IDs
- `.gitignore` covers: `client_secret*.json`, `client_*.plist`, `android/app/debug.keystore`, `.env*.local`

---

