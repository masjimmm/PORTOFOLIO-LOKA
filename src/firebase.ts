import { getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import appletFirebaseConfig from '../firebase-applet-config.json';

const DEFAULT_PORTOFOLIO_LOKA_CONFIG: FirebaseOptions = {
  apiKey: 'AIzaSyApuE8hFZDO9NyO-2mrW9suuItzsGcdXOM',
  authDomain: 'portofolio-loka.firebaseapp.com',
  projectId: 'portofolio-loka',
  storageBucket: 'portofolio-loka.firebasestorage.app',
  messagingSenderId: '945931048518',
  appId: '1:945931048518:web:920c6f367ba18e21721c47',
  measurementId: 'G-8YKL3R3WGN',
};

function readEnv(key: string): string {
  const value = (import.meta.env as Record<string, string | undefined>)[key];
  return typeof value === 'string' ? value.trim() : '';
}

function resolveRuntimeFirebaseSetup(): {
  config: FirebaseOptions;
  databaseId: string;
} {
  const hasExplicitEnv = Boolean(
    readEnv('VITE_FIREBASE_API_KEY') || readEnv('VITE_FIREBASE_PROJECT_ID')
  );

  // Explicit VITE_FIREBASE_* env vars always take top priority
  if (hasExplicitEnv) {
    return {
      config: {
        apiKey: readEnv('VITE_FIREBASE_API_KEY') || DEFAULT_PORTOFOLIO_LOKA_CONFIG.apiKey,
        authDomain:
          readEnv('VITE_FIREBASE_AUTH_DOMAIN') ||
          DEFAULT_PORTOFOLIO_LOKA_CONFIG.authDomain,
        projectId:
          readEnv('VITE_FIREBASE_PROJECT_ID') || DEFAULT_PORTOFOLIO_LOKA_CONFIG.projectId,
        storageBucket:
          readEnv('VITE_FIREBASE_STORAGE_BUCKET') ||
          DEFAULT_PORTOFOLIO_LOKA_CONFIG.storageBucket,
        messagingSenderId:
          readEnv('VITE_FIREBASE_MESSAGING_SENDER_ID') ||
          DEFAULT_PORTOFOLIO_LOKA_CONFIG.messagingSenderId,
        appId: readEnv('VITE_FIREBASE_APP_ID') || DEFAULT_PORTOFOLIO_LOKA_CONFIG.appId,
        measurementId:
          readEnv('VITE_FIREBASE_MEASUREMENT_ID') ||
          DEFAULT_PORTOFOLIO_LOKA_CONFIG.measurementId,
      },
      databaseId: readEnv('VITE_FIREBASE_DATABASE_ID'),
    };
  }

  // On AI Studio preview hosts (*.run.app), use the provisioned applet Firebase project
  // whose authorized domains & Firestore database are active for this preview environment.
  const hostname =
    typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
  const isAiStudioPreviewHost =
    hostname.endsWith('.run.app') &&
    Boolean(appletFirebaseConfig?.projectId) &&
    appletFirebaseConfig.projectId !== 'remixed-project-id';

  if (isAiStudioPreviewHost) {
    return {
      config: {
        apiKey: appletFirebaseConfig.apiKey,
        authDomain: appletFirebaseConfig.authDomain,
        projectId: appletFirebaseConfig.projectId,
        storageBucket: appletFirebaseConfig.storageBucket,
        messagingSenderId: appletFirebaseConfig.messagingSenderId,
        appId: appletFirebaseConfig.appId,
        measurementId: appletFirebaseConfig.measurementId || undefined,
      },
      databaseId: appletFirebaseConfig.firestoreDatabaseId || '',
    };
  }

  // On Vercel (lokachandra.vercel.app), custom domains, and local dev: use portofolio-loka
  return {
    config: DEFAULT_PORTOFOLIO_LOKA_CONFIG,
    databaseId: readEnv('VITE_FIREBASE_DATABASE_ID'),
  };
}

const resolvedSetup = resolveRuntimeFirebaseSetup();
export const firebaseConfig: FirebaseOptions = resolvedSetup.config;

export const firebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  const dbId = resolvedSetup.databaseId;
  try {
    return dbId
      ? initializeFirestore(
          firebaseApp,
          { experimentalAutoDetectLongPolling: true },
          dbId
        )
      : initializeFirestore(firebaseApp, {
          experimentalAutoDetectLongPolling: true,
        });
  } catch {
    return dbId ? getFirestore(firebaseApp, dbId) : getFirestore(firebaseApp);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(firebaseApp);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn(
        `Firestore (${firebaseConfig.projectId}) is currently unreachable or not enabled yet.`
      );
      return false;
    }
    return true;
  }
}

void testFirestoreConnection();
