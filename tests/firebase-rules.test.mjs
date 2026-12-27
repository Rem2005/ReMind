// tests/firebase-rules.test.mjs
import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  collection,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { ref, get, set } from 'firebase/database';

const PROJECT_ID = 'hackopotamus-rules-test';

let testEnv;

function parseHostPort(envVal, defaultHost, defaultPort) {
  if (!envVal) return { host: defaultHost, port: defaultPort };
  const [host, portStr] = envVal.split(':');
  return { host, port: Number(portStr) || defaultPort };
}

before(async () => {
  const fsHost = parseHostPort(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1', 8080);
  const dbHost = parseHostPort(process.env.FIREBASE_DATABASE_EMULATOR_HOST, '127.0.0.1', 9000);

  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: fsHost.host,
      port: fsHost.port,
      rules: fs.readFileSync(path.resolve('firestore.rules'), 'utf8'),
    },
    database: {
      host: dbHost.host,
      port: dbHost.port,
      rules: fs.readFileSync(path.resolve('database.rules.json'), 'utf8'),
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.clearDatabase();
});

async function seedBaseData() {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', 'user1'), {
      name: 'User One',
      email: 'user1@example.com',
      role: 'user',
      createdAt: new Date(),
    });
    await setDoc(doc(db, 'users', 'counselor1'), {
      name: 'Counselor One',
      email: 'counselor1@example.com',
      role: 'counselor',
      createdAt: new Date(),
    });
    await setDoc(doc(db, 'counselors', 'counselor1'), {
      name: 'Counselor One',
      specialization: 'Trauma',
      bio: 'Disaster mental health specialist',
      isListed: true,
      createdAt: new Date(),
    });
    await setDoc(doc(db, 'chats', 'counselor1_user1'), {
      participants: ['user1', 'counselor1'],
      participantNames: { user1: 'User One', counselor1: 'Counselor One' },
      status: 'pending',
      createdAt: new Date(),
      lastMessage: null,
    });
    await setDoc(doc(db, 'chats', 'counselor1_user1', 'messages', 'msg1'), {
      text: 'Hello counselor',
      senderId: 'user1',
      timestamp: new Date(),
    });

    const rtdb = ctx.database();
    await set(ref(rtdb, '/status/user1'), {
      state: 'online',
      last_changed: Date.now(),
    });
  });
}

describe('Firestore & RTDB Security Rules', () => {
  it('denies unauthenticated access to all collections and presence', async () => {
    await seedBaseData();
    const unauth = testEnv.unauthenticatedContext();
    const db = unauth.firestore();
    const rtdb = unauth.database();

    await assertFails(getDoc(doc(db, 'users', 'user1')));
    await assertFails(getDoc(doc(db, 'counselors', 'counselor1')));
    await assertFails(getDoc(doc(db, 'chats', 'counselor1_user1')));
    await assertFails(getDoc(doc(db, 'chats', 'counselor1_user1', 'messages', 'msg1')));
    await assertFails(
      setDoc(doc(db, 'users', 'anon'), {
        name: 'Anon',
        email: 'anon@example.com',
        role: 'user',
        createdAt: new Date(),
      })
    );
    await assertFails(get(ref(rtdb, '/status/user1')));
    await assertFails(set(ref(rtdb, '/status/user1'), { state: 'offline', last_changed: 1 }));
  });

  it('prevents users from assigning or escalating themselves to counselor role', async () => {
    const newUserDb = testEnv.authenticatedContext('newUser').firestore();

    await assertFails(
      setDoc(doc(newUserDb, 'users', 'newUser'), {
        name: 'Attacker',
        email: 'attacker@example.com',
        role: 'counselor',
        createdAt: new Date(),
      })
    );

    await assertSucceeds(
      setDoc(doc(newUserDb, 'users', 'newUser'), {
        name: 'Legit User',
        email: 'legit@example.com',
        role: 'user',
        createdAt: new Date(),
      })
    );

    await assertFails(
      updateDoc(doc(newUserDb, 'users', 'newUser'), {
        role: 'counselor',
      })
    );
  });

  it('prevents ordinary users from accessing counselor-only provisioning or status controls', async () => {
    await seedBaseData();
    const userDb = testEnv.authenticatedContext('user1').firestore();
    const user2Db = testEnv.authenticatedContext('user2').firestore();

    // Ordinary user cannot list themselves as a counselor without server custom claim
    await assertFails(
      setDoc(doc(userDb, 'counselors', 'user1'), {
        name: 'Fake Counselor',
        specialization: 'None',
        bio: 'Unverified',
        isListed: true,
        createdAt: new Date(),
      })
    );

    // Ordinary user cannot read another user's profile
    await assertFails(getDoc(doc(user2Db, 'users', 'user1')));

    // Ordinary user cannot change chat status (only verified counselor can)
    await assertFails(
      updateDoc(doc(userDb, 'chats', 'counselor1_user1'), {
        status: 'active',
      })
    );

    // Ordinary user cannot read counselor's client record for another user
    await assertFails(getDoc(doc(user2Db, 'counselors', 'counselor1', 'clients', 'user1')));
  });

  it('blocks non-participants from reading or writing chats and messages', async () => {
    await seedBaseData();
    const outsiderDb = testEnv.authenticatedContext('outsider').firestore();

    await assertFails(getDoc(doc(outsiderDb, 'chats', 'counselor1_user1')));
    await assertFails(getDocs(collection(outsiderDb, 'chats')));
    await assertFails(getDocs(collection(outsiderDb, 'chats', 'counselor1_user1', 'messages')));
    await assertFails(
      addDoc(collection(outsiderDb, 'chats', 'counselor1_user1', 'messages'), {
        text: 'Intrusion',
        senderId: 'outsider',
        timestamp: new Date(),
      })
    );
    await assertFails(
      updateDoc(doc(outsiderDb, 'chats', 'counselor1_user1'), {
        participants: ['user1', 'counselor1', 'outsider'],
      })
    );
  });

  it('protects RTDB presence from unauthorized users while permitting owner and verified counselors', async () => {
    await seedBaseData();
    const user1Rtdb = testEnv.authenticatedContext('user1').database();
    const otherUserRtdb = testEnv.authenticatedContext('otherUser').database();
    const counselorRtdb = testEnv
      .authenticatedContext('counselor1', { role: 'counselor' })
      .database();

    // Unauthorized ordinary user cannot read or overwrite another user's presence
    await assertFails(get(ref(otherUserRtdb, '/status/user1')));
    await assertFails(
      set(ref(otherUserRtdb, '/status/user1'), { state: 'offline', last_changed: Date.now() })
    );

    // Owner can read & write own valid presence
    await assertSucceeds(get(ref(user1Rtdb, '/status/user1')));
    await assertSucceeds(
      set(ref(user1Rtdb, '/status/user1'), { state: 'offline', last_changed: Date.now() })
    );

    // Invalid presence payload fails validation
    await assertFails(
      set(ref(user1Rtdb, '/status/user1'), { state: 'hacked', last_changed: 'bad' })
    );

    // Verified counselor can read client presence
    await assertSucceeds(get(ref(counselorRtdb, '/status/user1')));
  });

  it('allows legitimate counselor and user chat workflows', async () => {
    await seedBaseData();
    const user2Db = testEnv.authenticatedContext('user2').firestore();
    const counselorDb = testEnv
      .authenticatedContext('counselor1', { role: 'counselor' })
      .firestore();

    // Verified counselor can update profile (without email) and query own chats
    await assertSucceeds(
      setDoc(doc(counselorDb, 'counselors', 'counselor1'), {
        name: 'Counselor One',
        specialization: 'PTSD & Disaster Relief',
        bio: 'Updated bio',
        isListed: true,
        createdAt: new Date(),
      })
    );
    await assertSucceeds(
      getDocs(
        query(
          collection(counselorDb, 'chats'),
          where('participants', 'array-contains', 'counselor1')
        )
      )
    );
    await assertSucceeds(
      updateDoc(doc(counselorDb, 'chats', 'counselor1_user1'), { status: 'active' })
    );

    // New user can read listed counselors, initiate chat with listed counselor, and send message
    await assertSucceeds(
      getDocs(query(collection(user2Db, 'counselors'), where('isListed', '==', true)))
    );
    await assertSucceeds(
      setDoc(doc(user2Db, 'chats', 'counselor1_user2'), {
        participants: ['user2', 'counselor1'],
        participantNames: { user2: 'User Two', counselor1: 'Counselor One' },
        createdAt: new Date(),
        status: 'pending',
        lastMessage: null,
      })
    );
    await assertSucceeds(
      setDoc(doc(user2Db, 'counselors', 'counselor1', 'clients', 'user2'), {
        clientId: 'user2',
        startedAt: new Date(),
      })
    );
    await assertSucceeds(
      addDoc(collection(user2Db, 'chats', 'counselor1_user2', 'messages'), {
        text: 'Need assistance please',
        senderId: 'user2',
        timestamp: new Date(),
      })
    );
  });
});
