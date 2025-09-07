# Google Sign-In (Expo SDK 53)

This repo shows how to get **Google Sign-In working on iOS + Android (simulators)** with Expo SDK 53.
It’s a repeatable guide you can follow to wire it into your own project.

---

## ✅ TODO

* [ ] Integrate Firebase user management (save user in DynamoDB)
* [x] Add Facebook login alongside Google
* [ ] Handle logout flow 🔓
* [ ] Test on both iOS + Android physical devices


---

## 🚀 Quick Start

```bash
git clone https://github.com/<your-org>/google-poc.git
cd google-poc
npm install

# requires a dev build (not Expo Go)
npm run ios
npm run android
```

IDs used in this repo (replace with your own):

* iOS Bundle ID: `<YOUR_IOS_BUNDLE_ID>`
* Android Package: `<YOUR_ANDROID_PACKAGE>`
* Scheme: `<YOUR_URL_SCHEME>`

---

## 1️⃣ Google Cloud Console Setup

1. Go to Google Cloud Console → Credentials

2. Create OAuth client IDs:

   * iOS → Bundle ID `<YOUR_IOS_BUNDLE_ID>`
   * Android → Package `<YOUR_ANDROID_PACKAGE>` + SHA-1 from your debug keystore:

     ```bash
     keytool -list -v \
       -keystore ~/.android/debug.keystore \
       -alias androiddebugkey \
       -storepass android -keypass android
     ```

3. Keep the client IDs handy

---

## 2️⃣ Native Google Sign-In (Recommended)

```bash
npm install @react-native-google-signin/google-signin
```

Add plugin in `app.json`:

```json
{
  "expo": {
    "scheme": "<YOUR_URL_SCHEME>",
    "ios": { "bundleIdentifier": "<YOUR_IOS_BUNDLE_ID>" },
    "android": { "package": "<YOUR_ANDROID_PACKAGE>" },
    "plugins": [
      [
        "@react-native-google-signin/google-signin",
        { "iosUrlScheme": "com.googleusercontent.apps.<YOUR_IOS_CLIENT_ID_SUFFIX>" }
      ]
    ]
  }
}
```

Minimal usage:

```tsx
import { useEffect } from 'react';
import { Button, Platform } from 'react-native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

export default function SignInButton() {
  useEffect(() => {
    GoogleSignin.configure({
      iosClientId: '<YOUR_IOS_CLIENT_ID>.apps.googleusercontent.com',
    });
  }, []);

  const onPress = async () => {
    if (Platform.OS === 'android') {
      await GoogleSignin.hasPlayServices();
    }
    const user = await GoogleSignin.signIn();
    const tokens = await GoogleSignin.getTokens();
    console.log(user, tokens);
  };

  return <Button title="🔑 Sign in with Google" onPress={onPress} />;
}
```

---

## 3️⃣ Facebook Login (Native SDK)

Install and configure the native Facebook SDK.

```bash
npm install react-native-fbsdk-next
npx pod-install
```

Add plugin in `app.json`:

```json
{
  "expo": {
    "plugins": [
      [
        "react-native-fbsdk-next",
        { "appID": "<your_app_id>", "displayName": "<your_display_name>" }
      ]
    ]
  }
}
```

Meta (Facebook) console setup:
- Create app (Type: Consumer) and add product "Facebook Login".
- Settings → Basic → Add platform → iOS → Bundle ID `com.mattenarle10.googlepoc`.
- Settings → Basic → Add platform → Android →
  - Package: `com.mattenarle10.googlepoc`
  - Default Activity: `com.mattenarle10.googlepoc.MainActivity`
  - Key hash (debug): run:

    ```bash
    keytool -exportcert -alias androiddebugkey -keystore ~/.android/debug.keystore \
      -storepass android -keypass android | openssl sha1 -binary | openssl base64
    ```

- Roles → add Testers and have them accept the invite.
- Keep app in Development mode while testing.

Client OAuth settings (Facebook Login → Settings):
- Client OAuth Login: ON
- Web OAuth Login: ON
- Enforce HTTPS: ON
- Use Strict Mode: ON
- Embedded Browser OAuth Login: OFF
- Valid OAuth Redirect URIs: leave empty for native iOS/Android

Android-specific required config:
- Add to `android/app/src/main/res/values/strings.xml`:

  ```xml
  <string name="facebook_app_id"><YOUR_FB_APP_ID></string>
  <string name="fb_login_protocol_scheme">fb<YOUR_FB_APP_ID></string>
  <string name="facebook_client_token"><YOUR_CLIENT_TOKEN></string>
  ```

- Ensure `android/app/src/main/AndroidManifest.xml` contains:

  ```xml
  <meta-data android:name="com.facebook.sdk.ApplicationId" android:value="@string/facebook_app_id"/>
  <meta-data android:name="com.facebook.sdk.ApplicationName" android:value="google-poc"/>
  <meta-data android:name="com.facebook.sdk.ClientToken" android:value="@string/facebook_client_token"/>
  <meta-data android:name="com.facebook.sdk.AutoInitEnabled" android:value="true"/>
  <activity android:name="com.facebook.FacebookActivity"/>
  <activity android:name="com.facebook.CustomTabActivity" android:exported="true">
    <intent-filter>
      <action android:name="android.intent.action.VIEW"/>
      <category android:name="android.intent.category.DEFAULT"/>
      <category android:name="android.intent.category.BROWSABLE"/>
      <data android:scheme="@string/fb_login_protocol_scheme"/>
    </intent-filter>
  </activity>
  ```

Notes:
- For Android emulator, ensure Metro is reachable:
  - Run `npx expo start -c` then `adb reverse tcp:8081 tcp:8081` (or open with `10.0.2.2` host).
- If you see "Failed to auto initialize the Facebook SDK" or "The SDK has not been initialized":
  - Provide a valid Client Token and set `com.facebook.sdk.AutoInitEnabled` to `true`.

Limited Login on iOS:
- If the sheet shows `limited.facebook.com` and granted perms contain `openid`, it’s Limited Login.
- Limited Login will not issue a normal Graph access token — `/me` email may be unavailable.
- Our code requests classic login via `LoginManager.logInWithPermissions(['public_profile','email'], 'enabled')` and falls back to a minimal profile if Limited Login is encountered.
- Ensure your tester taps "Edit access" and keeps Email enabled.

Minimal usage in code:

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

## 4️⃣ Firebase Integration

If you want Firebase Auth:

```bash
npm install @react-native-firebase/app @react-native-firebase/auth
```

Add `google-services.json` + `GoogleService-Info.plist`, then:

```ts
import auth from '@react-native-firebase/auth';

const { idToken } = await GoogleSignin.getTokens();
const cred = auth.GoogleAuthProvider.credential(idToken);
await auth().signInWithCredential(cred);
```

Facebook → Firebase credential:

```ts
import auth from '@react-native-firebase/auth';
import { AccessToken } from 'react-native-fbsdk-next';

const data = await AccessToken.getCurrentAccessToken();
if (data?.accessToken) {
  const fbCred = auth.FacebookAuthProvider.credential(data.accessToken);
  await auth().signInWithCredential(fbCred);
}
```

---

## Troubleshooting

* iOS closes instantly → wrong/missing `iosUrlScheme`
* Android `DEVELOPER_ERROR` (Google) → wrong SHA-1 in GCP
* Android dev build closes at splash → Metro not reachable; run `npx expo start -c` and `adb reverse tcp:8081 tcp:8081`
* Facebook: "Failed to auto initialize the Facebook SDK" / "SDK has not been initialized" → add Client Token and set `com.facebook.sdk.AutoInitEnabled=true`
* After changing `app.json` or native config → rebuild dev client

---

## References

* [Expo: Google Auth](https://docs.expo.dev/guides/google-authentication/)
* [Google Sign-In Docs](https://react-native-google-signin.github.io/docs/setting-up/expo)
