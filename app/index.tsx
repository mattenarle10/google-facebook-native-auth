import React, { useEffect, useState } from 'react';
import { Button, Platform, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { LoginManager, AccessToken, AuthenticationToken, Profile } from 'react-native-fbsdk-next';

// Client IDs provided by the user
const IOS_CLIENT_ID = '99604197598-s1f2s14gtoffdt3rtkmu479275etl5l4.apps.googleusercontent.com';
// Note: No webClientId is set since we are not using a Web OAuth client.

export default function Index() {
  const [user, setUser] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    GoogleSignin.configure({
      iosClientId: IOS_CLIENT_ID,
      scopes: ['profile', 'email'],
    });
  }, []);

  const onSignIn = async () => {
    setError(null);
    try {
      if (Platform.OS === 'android') {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      }
      const info: any = await GoogleSignin.signIn();
      // Try to ensure we have an email by falling back to the Google UserInfo endpoint
      let merged: any = info;
      try {
        const tokens = await GoogleSignin.getTokens();
        if (!info?.user?.email && tokens?.accessToken) {
          const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${tokens.accessToken}` },
          });
          if (res.ok) {
            const userinfo = await res.json();
            merged = {
              ...info,
              user: {
                ...info?.user,
                email: userinfo?.email ?? info?.user?.email,
                name: info?.user?.name ?? userinfo?.name,
                // picture may also be useful: userinfo?.picture
              },
            } as any;
          }
        }
      } catch (_) {
        // ignore fallback errors; we'll still show whatever we have
      }
      setUser(merged);
    } catch (e: any) {
      if (e?.code === statusCodes.SIGN_IN_CANCELLED) {
        setError('Sign in cancelled');
      } else if (e?.code === statusCodes.IN_PROGRESS) {
        setError('Sign in in progress');
      } else if (e?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        setError('Google Play Services not available or outdated');
      } else {
        setError(e?.message || 'Unknown error');
      }
    }
  };

  const onFacebookSignIn = async () => {
    setError(null);
    try {
      // Request basic profile and email
      // On iOS, 'limited' tracking blocks requesting 'email'. Force 'enabled'.
      const result = await LoginManager.logInWithPermissions(
        ['public_profile', 'email'],
        'enabled'
      );
      if (result.isCancelled) {
        setError('Facebook login cancelled');
        return;
      }
      const granted = Array.from(result?.grantedPermissions ?? []);
      const declined = Array.from(result?.declinedPermissions ?? []);
      const limited = granted.includes('openid');

      const data = await AccessToken.getCurrentAccessToken();
      if (!data?.accessToken) {
        setError('Failed to get Facebook access token');
        return;
      }

      // Try to fetch name/email from Graph API
      let fbUser: any = null;
      let graphOk = false;
      try {
        const res = await fetch(
          `https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${data.accessToken}`
        );
        if (res.ok) {
          fbUser = await res.json();
          graphOk = true;
        } else {
          const text = await res.text();
          // If token invalid (Limited Login), try AuthenticationToken (iOS only) and fall back to a minimal profile
          if (Platform.OS === 'ios' && /code\":?\s*190/.test(text)) {
            try {
              const authTok = await AuthenticationToken.getAuthenticationTokenIOS?.();
              if (authTok?.authenticationToken) {
                // Try to get a basic profile from the SDK without Graph
                let name: string | undefined = undefined;
                let id: string | undefined = undefined;
                try {
                  const prof = await Profile.getCurrentProfile?.();
                  name = prof?.name ?? undefined;
                  id = (prof as any)?.userID ?? undefined;
                } catch {}
                setUser({
                  provider: 'facebook',
                  limitedLogin: true,
                  token: { idToken: authTok.authenticationToken },
                  user: { id, name },
                  meta: { granted, declined, limited: true },
                });
                return;
              }
            } catch (_) {}
          }
          setError(`Facebook Graph error: ${text}`);
        }
      } catch (_) {
        // ignore
      }

      if (graphOk) {
        setUser({
          provider: 'facebook',
          token: { accessToken: data.accessToken, expiration: data.expirationTime },
          user: {
            id: fbUser?.id,
            name: fbUser?.name,
            email: fbUser?.email,
            picture: fbUser?.picture?.data?.url,
          },
          meta: { granted, declined, limited },
        });
      }
    } catch (e: any) {
      setError(e?.message || 'Facebook login error');
    }
  };

  const onSignOut = async () => {
    try {
      // Sign out of both providers where applicable
      await GoogleSignin.signOut();
      try { LoginManager.logOut(); } catch (_) {}
      setUser(null);
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'Error signing out');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Google Sign-In Demo</Text>
        {!user ? (
          <>
            <Button title="Sign in with Google" onPress={onSignIn} />
            <View style={{ height: 12 }} />
            <Button title="Continue with Facebook" onPress={onFacebookSignIn} />
          </>
        ) : (
          <>
            <Text style={styles.text}>
              Signed in as: {user?.user?.email ?? user?.user?.name ?? '(no email returned)'}
            </Text>
            {user?.provider === 'facebook' && user?.meta ? (
              <Text style={styles.hint}>
                FB perms - granted: {user?.meta?.granted?.join(', ') || 'none'} | declined: {user?.meta?.declined?.join(', ') || 'none'}
              </Text>
            ) : null}
            {!user?.user?.email ? (
              <Text style={styles.hint}>
                Hint: Email can be missing if the permission was declined, the account has no
                confirmed email, or Facebook Limited Login is active. Tap "Edit access" on the login
                sheet to grant email.
              </Text>
            ) : null}
            <View style={{ height: 12 }} />
            <Button title="Sign out" onPress={onSignOut} />
          </>
        )}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 22, fontWeight: '600', marginBottom: 16 },
  text: { marginTop: 12, fontSize: 16 },
  hint: { marginTop: 4, fontSize: 12, color: '#666' },
  error: { marginTop: 12, color: 'red' },
});
