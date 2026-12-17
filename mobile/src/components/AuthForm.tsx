import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Nemo } from '@/components/nemo/Nemo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Tappable } from '@/components/ui/Pressable';
import { Header, Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/lib/auth';
import type { Mood } from '@/lib/types';
import { colors } from '@/theme/tokens';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Shared sign-in / sign-up form. Nemo reacts while you type (and politely looks away from your password). */
export function AuthForm({ mode }: { mode: 'signIn' | 'signUp' }) {
  const { signIn, signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focus, setFocus] = useState<'name' | 'email' | 'password' | null>(null);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const isSignUp = mode === 'signUp';

  const mood: Mood = errors.form ? 'worried' : loading ? 'thinking' : focus === 'password' && !showPassword ? 'calm' : focus ? 'curious' : 'happy';

  const submit = async () => {
    const next: typeof errors = {};
    if (isSignUp && !name.trim()) next.name = 'What should I call you?';
    if (!EMAIL.test(email.trim())) next.email = 'That email doesn’t look right.';
    if (password.length < (isSignUp ? 8 : 1)) next.password = isSignUp ? 'Use at least 8 characters.' : 'Enter your password.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setLoading(true);
    try {
      if (isSignUp) await signUp(name.trim(), email.trim(), password);
      else await signIn(email.trim(), password);
    } catch (e) {
      setErrors({ form: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      footer={
        <View>
          <Button title={isSignUp ? 'Create my account' : 'Sign in'} onPress={submit} loading={loading} />
          <Tappable onPress={() => router.replace(isSignUp ? '/sign-in' : '/sign-up')} style={{ alignSelf: 'center', padding: 12 }}>
            <Text variant="small" color={colors.inkSoft}>
              {isSignUp ? 'Already with Nemo? ' : 'New here? '}
              <Text variant="small" color={colors.primaryDeep} style={{ fontFamily: 'Nunito_800ExtraBold' }}>
                {isSignUp ? 'Sign in' : 'Create an account'}
              </Text>
            </Text>
          </Tappable>
        </View>
      }
    >
      <Header />
      <View style={styles.hero}>
        <Nemo size={110} mood={mood} />
        <View style={{ flex: 1 }}>
          <Text variant="h1">{isSignUp ? 'Let’s get you set up' : 'Welcome back!'}</Text>
          <Text variant="small" color={colors.inkSoft} style={{ marginTop: 4 }}>
            {isSignUp ? 'Free forever for the money tools. No card needed.' : 'Nemo missed you. Your numbers are right where you left them.'}
          </Text>
        </View>
      </View>

      {errors.form ? (
        <Animated.View entering={FadeInDown} style={styles.formError}>
          <Text variant="small" color={colors.coral}>
            {errors.form}
          </Text>
        </Animated.View>
      ) : null}

      <View style={{ gap: 14 }}>
        {isSignUp ? (
          <Input
            label="First name"
            icon="happy-outline"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            autoComplete="given-name"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
            onFocus={() => setFocus('name')}
            onBlur={() => setFocus(null)}
            error={errors.name}
          />
        ) : null}
        <Input
          ref={emailRef}
          label="Email"
          icon="mail-outline"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          onFocus={() => setFocus('email')}
          onBlur={() => setFocus(null)}
          error={errors.email}
        />
        <Input
          ref={passwordRef}
          label="Password"
          icon="lock-closed-outline"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          returnKeyType="go"
          onSubmitEditing={submit}
          onFocus={() => setFocus('password')}
          onBlur={() => setFocus(null)}
          error={errors.password}
          hint={isSignUp ? 'At least 8 characters' : undefined}
          right={
            <Tappable onPress={() => setShowPassword((s) => !s)} accessibilityLabel="Toggle password visibility">
              <Text variant="caption" color={colors.primaryDeep}>
                {showPassword ? 'HIDE' : 'SHOW'}
              </Text>
            </Tappable>
          }
        />
      </View>

      <View style={styles.trust}>
        <Text variant="caption" color={colors.muted} align="center">
          🔒 Your data is encrypted in transit and never sold. Nemo never moves your money.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  formError: { backgroundColor: colors.coralSoft, padding: 14, borderRadius: 14, marginBottom: 16 },
  trust: { marginTop: 24, paddingHorizontal: 12 },
});
