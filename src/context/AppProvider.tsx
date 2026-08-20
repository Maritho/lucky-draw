import React, { createContext, useContext, useState, useEffect } from 'react';
import { Participant, Prize } from '../types';
import { db, auth } from '../lib/firebase';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  writeBatch
} from 'firebase/firestore';
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';

interface AppContextType {
  participants: Participant[];
  prizes: Prize[];
  isAdminAuthed: boolean;
  isAuthLoading: boolean;
  firestoreError: string | null;
  currentUser: User | null;
  login: (emailOrPass: string, password?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  addParticipant: (p: Omit<Participant, 'id' | 'hasWon'>) => Promise<void>;
  updateParticipant: (id: string, p: Partial<Participant>) => Promise<void>;
  deleteParticipant: (id: string) => Promise<void>;
  importParticipants: (ps: Omit<Participant, 'id' | 'hasWon'>[]) => Promise<void>;
  addPrize: (p: Omit<Prize, 'id' | 'isDrawn' | 'winnerId' | 'winnerName' | 'drawnAt'>) => Promise<void>;
  updatePrize: (id: string, p: Partial<Prize>) => Promise<void>;
  deletePrize: (id: string) => Promise<void>;
  recordWinner: (prizeId: string, participantId: string) => Promise<void>;
  resetDraw: (prizeId: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [isAdminAuthed, setIsAdminAuthed] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  // Sync with Firebase Auth
  useEffect(() => {
    if (!auth) {
      setIsAuthLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAdminAuthed(!!user);
      setIsAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Sync with Firestore Realtime Listeners
  useEffect(() => {
    if (!db) return;

    const unsubParticipants = onSnapshot(
      collection(db, 'participants'),
      (snapshot) => {
        const list: Participant[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() } as Participant);
        });
        setParticipants(list);
        setFirestoreError(null);
      },
      (error) => {
        console.error('Firestore participants listener error:', error);
        if (error.code === 'permission-denied') {
          setFirestoreError('Firestore Rules Permission Denied: Allow read/write access in Firebase Console.');
        }
      }
    );

    const unsubPrizes = onSnapshot(
      collection(db, 'prizes'),
      (snapshot) => {
        const list: Prize[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() } as Prize);
        });
        setPrizes(list);
        setFirestoreError(null);
      },
      (error) => {
        console.error('Firestore prizes listener error:', error);
        if (error.code === 'permission-denied') {
          setFirestoreError('Firestore Rules Permission Denied: Allow read/write access in Firebase Console.');
        }
      }
    );

    return () => {
      unsubParticipants();
      unsubPrizes();
    };
  }, []);

  const login = async (emailOrPass: string, password?: string): Promise<boolean> => {
    if (!auth) throw new Error('Firebase Auth is not initialized.');
    const email = password ? emailOrPass : emailOrPass.includes('@') ? emailOrPass : 'admin@luckydraw.com';
    const pwd = password || emailOrPass;

    console.log(email, pwd)
    await signInWithEmailAndPassword(auth, email, pwd);
    return true;
  };

  const logout = async (): Promise<void> => {
    if (auth) {
      await signOut(auth);
    }
    setIsAdminAuthed(false);
  };

  const addParticipant = async (p: Omit<Participant, 'id' | 'hasWon'>): Promise<void> => {
    if (!db) return;
    const id = crypto.randomUUID();
    const newParticipant: Participant = { ...p, id, hasWon: false };
    await setDoc(doc(db, 'participants', id), newParticipant);
  };

  const updateParticipant = async (id: string, updates: Partial<Participant>): Promise<void> => {
    if (!db) return;
    await updateDoc(doc(db, 'participants', id), updates);
  };

  const deleteParticipant = async (id: string): Promise<void> => {
    if (!db) return;
    await deleteDoc(doc(db, 'participants', id));
  };

  const importParticipants = async (ps: Omit<Participant, 'id' | 'hasWon'>[]): Promise<void> => {
    if (!db) return;
    const batch = writeBatch(db);
    ps.forEach((p) => {
      const id = crypto.randomUUID();
      const ref = doc(db, 'participants', id);
      batch.set(ref, { ...p, id, hasWon: false });
    });
    await batch.commit();
  };

  const addPrize = async (
    p: Omit<Prize, 'id' | 'isDrawn' | 'winnerId' | 'winnerName' | 'drawnAt'>
  ): Promise<void> => {
    if (!db) return;
    const id = crypto.randomUUID();
    const newPrize: Prize = {
      ...p,
      id,
      isDrawn: false,
      winnerId: null,
      winnerName: null,
      drawnAt: null,
      winners: []
    };
    await setDoc(doc(db, 'prizes', id), newPrize);
  };

  const updatePrize = async (id: string, updates: Partial<Prize>): Promise<void> => {
    if (!db) return;
    await updateDoc(doc(db, 'prizes', id), updates);
  };

  const deletePrize = async (id: string): Promise<void> => {
    if (!db) return;
    await deleteDoc(doc(db, 'prizes', id));
  };

  const recordWinner = async (prizeId: string, participantId: string): Promise<void> => {
    if (!db) return;
    const winner = participants.find((p) => p.id === participantId);
    const prize = prizes.find((p) => p.id === prizeId);
    if (!winner || !prize) return;

    const newWinner = { id: winner.id, name: winner.name, drawnAt: Date.now() };
    const winners = [...(prize.winners || []), newWinner];

    const batch = writeBatch(db);
    batch.update(doc(db, 'prizes', prizeId), {
      isDrawn: true,
      winnerId: winner.id,
      winnerName: winner.name,
      drawnAt: Date.now(),
      winners
    });
    batch.update(doc(db, 'participants', participantId), { hasWon: true });
    await batch.commit();
  };

  const resetDraw = async (prizeId: string): Promise<void> => {
    if (!db) return;
    const prize = prizes.find((p) => p.id === prizeId);
    if (!prize) return;

    const winnersToReset = prize.winners || [];
    if (winnersToReset.length === 0 && prize.winnerId) {
      winnersToReset.push({ id: prize.winnerId, name: prize.winnerName!, drawnAt: prize.drawnAt! });
    }

    const batch = writeBatch(db);
    winnersToReset.forEach((w) => {
      batch.update(doc(db, 'participants', w.id), { hasWon: false });
    });
    batch.update(doc(db, 'prizes', prizeId), {
      isDrawn: false,
      winnerId: null,
      winnerName: null,
      drawnAt: null,
      winners: []
    });
    await batch.commit();
  };

  return (
    <AppContext.Provider
      value={{
        participants,
        prizes,
        isAdminAuthed,
        isAuthLoading,
        firestoreError,
        currentUser,
        login,
        logout,
        addParticipant,
        updateParticipant,
        deleteParticipant,
        importParticipants,
        addPrize,
        updatePrize,
        deletePrize,
        recordWinner,
        resetDraw
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
