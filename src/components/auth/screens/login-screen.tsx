'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { AuthHeader, PasswordInput, useBotCheck } from '@/components/auth/ui';
import {
  loginSchema,
  BOT_CHECK_FAILED_MESSAGE,
  getAuthErrorMessage,
  type LoginFormValues,
} from '@/components/auth/schemas/auth-schemas';

interface LoginScreenProps {
  email?: string;
  onBack: () => void;
  onSuccess?: () => void;
}

export function LoginScreen({ email = '', onBack, onSuccess }: LoginScreenProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const botCheck = useBotCheck();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email,
      password: '',
      rememberMe: false,
    },
  });

  async function onSubmit(data: LoginFormValues) {
    setIsLoading(true);
    setError(null);

    const supabase = createClient();
    const captchaToken = await botCheck.getToken();

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
      options: { captchaToken },
    });
    botCheck.reset();

    if (signInError) {
      setError(getAuthErrorMessage(signInError.message));
      setIsLoading(false);
      return;
    }

    if (onSuccess) {
      onSuccess();
    } else {
      router.push('/plan');
      router.refresh();
    }
  }

  async function handleForgotPassword() {
    const isEmailValid = await form.trigger('email');
    if (!isEmailValid) return;

    setIsLoading(true);
    setError(null);
    setResetEmailSent(false);

    const supabase = createClient();
    const captchaToken = await botCheck.getToken();
    const { error } = await supabase.auth.resetPasswordForEmail(form.getValues('email'), {
      redirectTo: `${window.location.origin}/api/auth/confirm?next=/reset-password`,
      captchaToken,
    });
    botCheck.reset();

    setIsLoading(false);

    if (error) {
      setError(
        error.message.toLowerCase().includes('captcha')
          ? BOT_CHECK_FAILED_MESSAGE
          : 'Unable to send reset email. Please try again.'
      );
      return;
    }

    setResetEmailSent(true);
  }

  return (
    <div className="space-y-8">
      <AuthHeader
        title="Welcome back"
        subtitle="Log in with your email and password"
        showBackButton
        onBack={onBack}
      />

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          {error && (
            <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600 border border-red-100">
              {error}
            </div>
          )}

          {resetEmailSent && (
            <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700 border border-green-100">
              If that email has a plan, we have sent it a link to set a new password.
              It can take a few minutes to arrive.
            </div>
          )}

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-gray-700 font-medium">Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="h-12 text-base"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-gray-700 font-medium">Password</FormLabel>
                <FormControl>
                  <PasswordInput
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="h-12 text-base"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={isLoading}
              className="text-sm text-gray-600 hover:text-gray-900 hover:underline disabled:opacity-50 transition-colors"
            >
              Forgotten your password?
            </button>
          </div>

          <FormField
            control={form.control}
            name="rememberMe"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <FormLabel className="text-sm font-normal cursor-pointer text-gray-600">
                  Remember me
                </FormLabel>
              </FormItem>
            )}
          />

          {botCheck.widget}

          <Button type="submit" size="xl" className="w-full" disabled={isLoading}>
            {isLoading ? 'Logging in...' : 'Log in'}
          </Button>
        </form>
      </Form>
    </div>
  );
}
