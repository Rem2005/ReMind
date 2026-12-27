// e2e/app.spec.ts
import { expect, test } from '@playwright/test';

const PROJECT_ID = 'hackopotamus-e2e';
const AUTH_EMULATOR = 'http://127.0.0.1:9099';
const FIRESTORE_EMULATOR = 'http://127.0.0.1:8080';
const RTDB_EMULATOR = 'http://127.0.0.1:9000';

async function resetEmulators() {
  await fetch(`${AUTH_EMULATOR}/emulator/v1/projects/${PROJECT_ID}/accounts`, {
    method: 'DELETE',
  });
  await fetch(
    `${FIRESTORE_EMULATOR}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`,
    { method: 'DELETE' }
  );
  await fetch(`${RTDB_EMULATOR}/.json?ns=${PROJECT_ID}-default-rtdb`, {
    method: 'DELETE',
    headers: { Authorization: 'Bearer owner' },
  });
}

async function seedEmulatorAccount(params: {
  email: string;
  password: string;
  displayName: string;
  role: 'user' | 'counselor';
  counselorProfile?: { specialization: string; bio: string };
}): Promise<string> {
  const signUpRes = await fetch(
    `${AUTH_EMULATOR}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: params.email,
        password: params.password,
        displayName: params.displayName,
        returnSecureToken: true,
      }),
    }
  );
  if (!signUpRes.ok) {
    throw new Error(`Auth emulator signUp failed: ${await signUpRes.text()}`);
  }
  const { localId: uid } = (await signUpRes.json()) as { localId: string };

  if (params.role === 'counselor') {
    const claimRes = await fetch(
      `${AUTH_EMULATOR}/identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts:update`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer owner',
        },
        body: JSON.stringify({
          localId: uid,
          customAttributes: JSON.stringify({ role: 'counselor' }),
        }),
      }
    );
    if (!claimRes.ok) {
      throw new Error(`Auth emulator custom claim failed: ${await claimRes.text()}`);
    }
  }

  await fetch(
    `${FIRESTORE_EMULATOR}/v1/projects/${PROJECT_ID}/databases/(default)/documents/users?documentId=${uid}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer owner',
      },
      body: JSON.stringify({
        fields: {
          name: { stringValue: params.displayName },
          email: { stringValue: params.email },
          role: { stringValue: params.role },
          createdAt: { timestampValue: new Date().toISOString() },
        },
      }),
    }
  );

  if (params.role === 'counselor' && params.counselorProfile) {
    await fetch(
      `${FIRESTORE_EMULATOR}/v1/projects/${PROJECT_ID}/databases/(default)/documents/counselors?documentId=${uid}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer owner',
        },
        body: JSON.stringify({
          fields: {
            name: { stringValue: params.displayName },
            specialization: { stringValue: params.counselorProfile.specialization },
            bio: { stringValue: params.counselorProfile.bio },
            isListed: { booleanValue: true },
            createdAt: { timestampValue: new Date().toISOString() },
          },
        }),
      }
    );
  }

  return uid;
}

test.describe('HACKOPOTAMUS E2E Journeys (Firebase Emulators)', () => {
  test.beforeEach(async () => {
    await resetEmulators();
  });

  test('loads home page and enforces protected routes for unauthenticated visitors', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /A little more room to breathe/i })
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Get Started' }).first()).toBeVisible();

    await page.goto('/user-dashboard');
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/counselor-dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('handles login validation errors cleanly', async ({ page }) => {
    await seedEmulatorAccount({
      email: 'alice@example.com',
      password: 'Password123!',
      displayName: 'Alice Survivor',
      role: 'user',
    });

    await page.goto('/login');
    await page.getByLabel('Email Address').fill('alice@example.com');
    await page.getByLabel('Password').fill('WrongPass!');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page.getByText('Invalid email or password. Please try again.')).toBeVisible();
  });

  test('user signs up, accesses User Dashboard, is blocked from Counselor Dashboard, and logs out', async ({
    page,
  }) => {
    await page.goto('/signup');
    await expect(
      page.getByText('Counselor accounts are verified and provisioned by an administrator.')
    ).toBeVisible();

    await page.getByLabel('Full Name').fill('Bob User');
    await page.getByLabel('Email Address').fill('bob@example.com');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: 'Sign Up' }).click();

    await expect(page).toHaveURL(/\/user-dashboard$/);
    await expect(page.getByText('Welcome, Bob User!')).toBeVisible();

    // Ordinary user attempting to access counselor route is redirected back
    await page.goto('/counselor-dashboard');
    await expect(page).toHaveURL(/\/user-dashboard$/);

    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login$/);

    // Session cleanup verified
    await page.goto('/user-dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('user initiates chat, sends message, fetches authenticated call token, and counselor responds', async ({
    page,
  }) => {
    await seedEmulatorAccount({
      email: 'user@example.com',
      password: 'Password123!',
      displayName: 'Test Client',
      role: 'user',
    });
    await seedEmulatorAccount({
      email: 'counselor@example.com',
      password: 'Password123!',
      displayName: 'Dr. Maya Rao',
      role: 'counselor',
      counselorProfile: {
        specialization: 'Disaster Trauma',
        bio: 'Licensed crisis counselor',
      },
    });

    // 1. User logs in, browses counselors, opens chat, sends message, and receives authorized call token
    await page.goto('/login');
    await page.getByLabel('Email Address').fill('user@example.com');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL(/\/user-dashboard$/);
    await page.getByRole('button', { name: 'Chat', exact: true }).click();
    await expect(page.getByText('Dr. Maya Rao')).toBeVisible();

    await page.getByRole('button', { name: 'Start Chat' }).click();
    await expect(page).toHaveURL(/\/chat\/.+$/);
    await expect(page.getByText('Chat with Dr. Maya Rao')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start Video Call' })).toBeEnabled();

    await page.getByLabel('Message input').fill('Hello Doctor, I need support.');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText('Hello Doctor, I need support.')).toBeVisible();

    // 2. Log out and sign in as verified counselor
    await page.goto('/user-dashboard');
    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel('Email Address').fill('counselor@example.com');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL(/\/counselor-dashboard$/);
    await expect(page.getByText('New request from Test Client')).toBeVisible();
    await page.getByText('New request from Test Client').click();

    await expect(page).toHaveURL(/\/counselor-chat\/.+$/);
    await expect(page.getByText('Chat with Test Client')).toBeVisible();
    await expect(page.getByText('Hello Doctor, I need support.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start Video Call' })).toBeEnabled();

    await page.getByLabel('Message input').fill('I am here to help you.');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText('I am here to help you.')).toBeVisible();
  });
});
