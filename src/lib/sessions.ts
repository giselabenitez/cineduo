import { collection, deleteDoc, doc, getDoc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

export type Person = "A" | "B";

export type Preferences = {
    liked: number[];
    vetoed: number[];
    yearMin: number;
    yearMax: number;
    score: number;
    scoreMax: number;
    providers: number[];
};

const PEOPLE: Person[] = ["A", "B"];

export async function createSession(): Promise<string> {
    const ref = doc(collection(db, "sessions"));
    await setDoc(ref, { createdAt: serverTimestamp() });
    return ref.id;
}

export async function sessionExists(sessionId: string): Promise<boolean> {
    // Los ids automáticos de Firestore tienen 20 caracteres alfanuméricos
    if (!/^[A-Za-z0-9]{20}$/.test(sessionId)) return false;
    const snap = await getDoc(doc(db, "sessions", sessionId));
    return snap.exists();
}

export function savePreferences(sessionId: string, person: Person, prefs: Preferences) {
    return setDoc(doc(db, "sessions", sessionId, "preferences", person), prefs);
}

export function listenToPreferences(
    sessionId: string,
    onChange: (data: Partial<Record<Person, Preferences>>) => void
) {
    return onSnapshot(
        collection(db, "sessions", sessionId, "preferences"),
        (snap) => {
            const result: Partial<Record<Person, Preferences>> = {};
            snap.forEach((d) => {
                const data = d.data() as Partial<Preferences>;
                result[d.id as Person] = { ...(data as Preferences), scoreMax: data.scoreMax ?? 10 };
            });
            onChange(result);
        },
        (error) => console.error("Error escuchando las preferencias:", error)
    );
}

export function saveVotes(sessionId: string, person: Person, movieIds: number[]) {
    return setDoc(doc(db, "sessions", sessionId, "votes", person), { movieIds });
}

export function listenToVotes(
    sessionId: string,
    onChange: (data: Partial<Record<Person, number[]>>) => void
) {
    return onSnapshot(
        collection(db, "sessions", sessionId, "votes"),
        (snap) => {
            const result: Partial<Record<Person, number[]>> = {};
            snap.forEach((d) => {
                result[d.id as Person] = (d.data().movieIds ?? []) as number[];
            });
            onChange(result);
        },
        (error) => console.error("Error escuchando los votos:", error)
    );
}

export function resetVotes(sessionId: string) {
    return Promise.all(
        PEOPLE.map((p) => deleteDoc(doc(db, "sessions", sessionId, "votes", p)))
    );
}

export async function resetSession(sessionId: string) {
    await Promise.all([
        ...PEOPLE.map((p) => deleteDoc(doc(db, "sessions", sessionId, "preferences", p))),
        resetVotes(sessionId),
    ]);
}