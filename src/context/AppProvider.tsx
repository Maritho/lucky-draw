import React, { createContext, useContext, useState, useEffect } from 'react';
import { Participant, Prize } from '../types';
import { db, auth, isFirebaseConfigured } from '../lib/firebase';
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
  isFirebaseActive: boolean;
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

const loadFromStorage = <T,>(key: string, defaultValue: T): T => {
  const saved = localStorage.getItem(key);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      return defaultValue;
    }
  }
  return defaultValue;
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [participants, setParticipants] = useState<Participant[]>(() =>
    isFirebaseConfigured ? [] : loadFromStorage('lucky_participants', [])
  );
  const [prizes, setPrizes] = useState<Prize[]>(() =>
    isFirebaseConfigured ? [] : loadFromStorage('lucky_prizes', [])
  );
  const [isAdminAuthed, setIsAdminAuthed] = useState(() =>
    sessionStorage.getItem('admin_auth') === 'true'
  );
  const [isAuthLoading, setIsAuthLoading] = useState(() => isFirebaseConfigured);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Sync with Firebase Auth
  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        setCurrentUser(user);
        setIsAdminAuthed(!!user);
        if (user) {
          sessionStorage.setItem('admin_auth', 'true');
        } else {
          sessionStorage.removeItem('admin_auth');
        }
        setIsAuthLoading(false);
      });
      return () => unsubscribe();
    } else {
      setIsAuthLoading(false);
    }
  }, []);

  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  // Sync with Firestore Realtime Listeners
  useEffect(() => {
    if (isFirebaseConfigured && db) {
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
    }
  }, []);

  // Save to LocalStorage if Firebase is NOT active
  useEffect(() => {
    if (!isFirebaseConfigured) {
      localStorage.setItem('lucky_participants', JSON.stringify(participants));
    }
  }, [participants]);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      localStorage.setItem('lucky_prizes', JSON.stringify(prizes));
    }
  }, [prizes]);

  const login = async (emailOrPass: string, password?: string): Promise<boolean> => {
    if (isFirebaseConfigured && auth) {
      try {
        const email = password ? emailOrPass : emailOrPass.includes('@') ? emailOrPass : 'admin@luckydraw.com';
        const pwd = password || emailOrPass;
        await signInWithEmailAndPassword(auth, email, pwd);
        return true;
      } catch (err) {
        console.error('Firebase auth error:', err);
        return false;
      }
    } else {
      // Local storage fallback
      if (emailOrPass === 'admin123' || password === 'admin123') {
        sessionStorage.setItem('admin_auth', 'true');
        setIsAdminAuthed(true);
        return true;
      }
      return false;
    }
  };

  const logout = async (): Promise<void> => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    sessionStorage.removeItem('admin_auth');
    setIsAdminAuthed(false);
  };

  const addParticipant = async (p: Omit<Participant, 'id' | 'hasWon'>): Promise<void> => {
    const id = crypto.randomUUID();
    const newParticipant: Participant = { ...p, id, hasWon: false };

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'participants', id), newParticipant);
    } else {
      setParticipants((prev) => [...prev, newParticipant]);
    }
  };

  const updateParticipant = async (id: string, updates: Partial<Participant>): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'participants', id), updates);
    } else {
      setParticipants((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    }
  };

  const deleteParticipant = async (id: string): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'participants', id));
    } else {
      setParticipants((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const importParticipants = async (ps: Omit<Participant, 'id' | 'hasWon'>[]): Promise<void> => {
    if (isFirebaseConfigured && db) {
      const batch = writeBatch(db);
      ps.forEach((p) => {
        const id = crypto.randomUUID();
        const ref = doc(db, 'participants', id);
        batch.set(ref, { ...p, id, hasWon: false });
      });
      await batch.commit();
    } else {
      const newParticipants = ps.map((p) => ({ ...p, id: crypto.randomUUID(), hasWon: false }));
      setParticipants((prev) => [...prev, ...newParticipants]);
    }
  };

  const addPrize = async (
    p: Omit<Prize, 'id' | 'isDrawn' | 'winnerId' | 'winnerName' | 'drawnAt'>
  ): Promise<void> => {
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

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'prizes', id), newPrize);
    } else {
      setPrizes((prev) => [...prev, newPrize]);
    }
  };

  const updatePrize = async (id: string, updates: Partial<Prize>): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'prizes', id), updates);
    } else {
      setPrizes((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    }
  };

  const deletePrize = async (id: string): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'prizes', id));
    } else {
      setPrizes((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const recordWinner = async (prizeId: string, participantId: string): Promise<void> => {
    const winner = participants.find((p) => p.id === participantId);
    const prize = prizes.find((p) => p.id === prizeId);
    if (!winner || !prize) return;

    const newWinner = { id: winner.id, name: winner.name, drawnAt: Date.now() };
    const winners = [...(prize.winners || []), newWinner];

    if (isFirebaseConfigured && db) {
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
    } else {
      updatePrize(prizeId, {
        isDrawn: true,
        winnerId: winner.id,
        winnerName: winner.name,
        drawnAt: Date.now(),
        winners
      });
      updateParticipant(participantId, { hasWon: true });
    }
  };

  const resetDraw = async (prizeId: string): Promise<void> => {
    const prize = prizes.find((p) => p.id === prizeId);
    if (!prize) return;

    const winnersToReset = prize.winners || [];
    if (winnersToReset.length === 0 && prize.winnerId) {
      winnersToReset.push({ id: prize.winnerId, name: prize.winnerName!, drawnAt: prize.drawnAt! });
    }

    if (isFirebaseConfigured && db) {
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
    } else {
      setParticipants((prev) => {
        const resetIds = new Set(winnersToReset.map((w) => w.id));
        return prev.map((p) => (resetIds.has(p.id) ? { ...p, hasWon: false } : p));
      });
      updatePrize(prizeId, {
        isDrawn: false,
        winnerId: null,
        winnerName: null,
        drawnAt: null,
        winners: []
      });
    }
  };

  return (
    <AppContext.Provider
      value={{
        participants,
        prizes,
        isAdminAuthed,
        isAuthLoading,
        isFirebaseActive: isFirebaseConfigured,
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
