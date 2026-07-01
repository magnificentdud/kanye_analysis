import { prisma } from '@/lib/db';
import type { SpotifyTokenResponse } from '@/types/spotify';

const SPOTIFY_ACCOUNTS = 'https://accounts.spotify.com/api/token';

function getRedirectUri(): string {
  return process.env.SPOTIFY_REDIRECT_URI ?? 'http://127.0.0.1:3000/api/auth/callback';
}

function getClientCredentials(): { clientId: string; clientSecret: string } {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error('Missing SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET');
  }
  return { clientId, clientSecret };
}

export function getSpotifyAuthorizeUrl(): string {
  const { clientId } = getClientCredentials();
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: getRedirectUri(),
    scope: 'user-read-private',
  });
  return `https://accounts.spotify.com/authorize?${params}`;
}

export async function exchangeCodeForTokens(code: string): Promise<void> {
  const { clientId, clientSecret } = getClientCredentials();
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: getRedirectUri(),
  });
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  const res = await fetch(SPOTIFY_ACCOUNTS, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Token exchange failed: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as SpotifyTokenResponse & { refresh_token?: string };
  if (!data.refresh_token) {
    throw new Error('No refresh token returned — revoke app access in Spotify settings and retry');
  }

  await saveTokens(data.access_token, data.refresh_token, data.expires_in);
}

async function saveTokens(accessToken: string, refreshToken: string, expiresIn: number): Promise<void> {
  const expiresAt = new Date(Date.now() + expiresIn * 1000);
  await prisma.spotifyAuth.upsert({
    where: { id: 'default' },
    create: { id: 'default', accessToken, refreshToken, expiresAt },
    update: { accessToken, refreshToken, expiresAt },
  });
}

export async function hasUserAuth(): Promise<boolean> {
  const row = await prisma.spotifyAuth.findUnique({ where: { id: 'default' } });
  return row !== null;
}

export async function refreshUserAccessToken(): Promise<string> {
  const row = await prisma.spotifyAuth.findUnique({ where: { id: 'default' } });
  if (!row) {
    throw new Error('Spotify user not connected — visit /api/auth/spotify first');
  }

  if (row.expiresAt.getTime() > Date.now() + 60_000) {
    return row.accessToken;
  }

  const { clientId, clientSecret } = getClientCredentials();
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: row.refreshToken,
  });
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  const res = await fetch(SPOTIFY_ACCOUNTS, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Token refresh failed: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as SpotifyTokenResponse & { refresh_token?: string };
  await saveTokens(
    data.access_token,
    data.refresh_token ?? row.refreshToken,
    data.expires_in,
  );
  return data.access_token;
}
