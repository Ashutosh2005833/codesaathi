import crypto from 'node:crypto';
import { Router } from 'express';
import { getServerConfig } from '../config.js';
import {
  AuthError,
  createPasswordReset,
  loginUser,
  registerUser,
  resetPasswordWithToken,
  revokeSession,
  upsertGoogleUser,
} from '../services/authService.js';
import { ServiceError } from '../services/geminiService.js';
import { sendPasswordResetEmail } from '../services/mailService.js';
import { clearSessionCookie, setSessionCookie } from '../middleware/auth.js';
import { ValidationError } from '../utils/validation.js';

const OAUTH_STATE_COOKIE = 'codesaathi_oauth_state';
const OAUTH_PKCE_COOKIE = 'codesaathi_oauth_pkce';

export function createAuthRouter({ db, getConfig = getServerConfig, mailer, fetchImpl = fetch }) {
  const router = Router();

  router.get('/providers', (_req, res) => {
    const config = getConfig();
    res.json({
      googleEnabled: config.isGoogleOAuthConfigured,
      smtpEnabled: config.smtp.isConfigured,
    });
  });

  router.get('/me', (req, res) => {
    res.json({ user: req.user || null });
  });

  router.post('/register', (req, res, next) => {
    try {
      const config = getConfig();
      const { user, session } = registerUser(db, {
        fullName: req.body?.fullName,
        email: req.body?.email,
        password: req.body?.password,
        confirmPassword: req.body?.confirmPassword,
        userAgent: req.get('user-agent'),
      });
      setSessionCookie(res, session.rawToken, config);
      res.status(201).json({ user });
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AuthError) {
        return res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
      }
      return next(err);
    }
  });

  router.post('/login', (req, res, next) => {
    try {
      const config = getConfig();
      const { user, session } = loginUser(db, {
        email: req.body?.email,
        password: req.body?.password,
        userAgent: req.get('user-agent'),
      });
      setSessionCookie(res, session.rawToken, config);
      res.status(200).json({ user });
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AuthError) {
        return res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
      }
      return next(err);
    }
  });

  router.post('/logout', (req, res) => {
    const config = getConfig();
    if (req.sessionToken) {
      revokeSession(db, req.sessionToken);
    }
    clearSessionCookie(res, config);
    res.status(200).json({ ok: true });
  });

  router.post('/forgot-password', async (req, res, next) => {
    try {
      const config = getConfig();
      if (!config.smtp.isConfigured && !mailer) {
        return res.status(503).json({
          error: {
            code: 'SMTP_NOT_CONFIGURED',
            message:
              'Password reset email delivery requires SMTP configuration (SMTP_HOST, SMTP_USER, SMTP_PASS) on the server.',
          },
        });
      }

      const reset = createPasswordReset(db, req.body?.email);
      if (reset) {
        const resetUrl = `${config.appBaseUrl}/reset-password?token=${encodeURIComponent(reset.rawToken)}`;
        await sendPasswordResetEmail(
          {
            toEmail: reset.user.email,
            fullName: reset.user.fullName,
            resetUrl,
          },
          { config, mailer }
        );
      }

      // Same message whether email exists or not to avoid account enumeration
      return res.status(200).json({
        ok: true,
        message: 'If an account matches that email, a password reset link has been sent.',
      });
    } catch (err) {
      if (err instanceof ValidationError || err instanceof ServiceError) {
        return res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
      }
      return next(err);
    }
  });

  router.post('/reset-password', (req, res, next) => {
    try {
      resetPasswordWithToken(db, {
        token: req.body?.token,
        password: req.body?.password,
        confirmPassword: req.body?.confirmPassword,
      });
      res.status(200).json({
        ok: true,
        message: 'Your password has been updated. Please sign in with your new password.',
      });
    } catch (err) {
      if (err instanceof ValidationError || err instanceof AuthError) {
        return res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
      }
      return next(err);
    }
  });

  router.get('/google', (req, res) => {
    const config = getConfig();
    if (!config.isGoogleOAuthConfigured) {
      return res.status(503).json({
        error: {
          code: 'GOOGLE_OAUTH_NOT_CONFIGURED',
          message:
            'Google Sign-In requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET configured in server environment variables.',
        },
      });
    }

    const state = crypto.randomBytes(24).toString('hex');
    const verifier = crypto.randomBytes(32).toString('base64url');
    const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
    res.cookie(OAUTH_PKCE_COOKIE, verifier, {httpOnly:true,sameSite:'lax',secure:config.nodeEnv==='production',path:'/',maxAge:10*60*1000});
    res.cookie(OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.nodeEnv === 'production',
      path: '/',
      maxAge: 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: config.googleClientId,
      redirect_uri: config.googleCallbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      access_type: 'online',
      prompt: 'select_account',
    });

    return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  });

  router.get('/google/callback', async (req, res) => {
    const config = getConfig();
    const failRedirect = (reason) =>
      res.redirect(`${config.appBaseUrl}/login?oauthError=${encodeURIComponent(reason)}`);

    if (!config.isGoogleOAuthConfigured) {
      return failRedirect('Google OAuth is not configured on the server.');
    }

    const { code, state, error } = req.query;
    const expectedState = req.cookies?.[OAUTH_STATE_COOKIE];
    const verifier = req.cookies?.[OAUTH_PKCE_COOKIE];
    res.clearCookie(OAUTH_STATE_COOKIE, { path: '/' });
    res.clearCookie(OAUTH_PKCE_COOKIE, { path: '/' });

    if (error) {
      return failRedirect('Google sign-in was cancelled or denied.');
    }

    if (typeof code !== 'string' || typeof state !== 'string' || !expectedState || !verifier || state !== expectedState) {
      return failRedirect('Invalid OAuth state parameter. Please try signing in again.');
    }

    try {
      const tokenRes = await fetchImpl('https://oauth2.googleapis.com/token', {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: String(code),
          client_id: config.googleClientId,
          client_secret: config.googleClientSecret,
          redirect_uri: config.googleCallbackUrl,
          grant_type: 'authorization_code',
          code_verifier: verifier,
        }),
      });

      const tokenData = await tokenRes.json().catch(() => null);
      if (!tokenRes.ok || !tokenData?.access_token) {
        return failRedirect('Failed to exchange authorization code with Google.');
      }

      const profileRes = await fetchImpl('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
        signal: AbortSignal.timeout(15000),
      });

      const profile = await profileRes.json().catch(() => null);
      if (!profileRes.ok || !profile?.sub || !profile?.email || profile.email_verified !== true) {
        return failRedirect('Unable to retrieve Google profile email.');
      }

      const { session } = upsertGoogleUser(db, {
        googleId: String(profile.sub),
        email: String(profile.email),
        fullName: profile.name || profile.given_name || profile.email,
        avatarUrl: profile.picture || null,
        userAgent: req.get('user-agent'),
      });

      setSessionCookie(res, session.rawToken, config);
      return res.redirect(`${config.appBaseUrl}/dashboard`);
    } catch (err) {
      if (err instanceof AuthError) return failRedirect(err.message);
      return failRedirect('Google sign-in failed unexpectedly. Please try again.');
    }
  });

  return router;
}
