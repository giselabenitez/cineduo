import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

export type Person = "A" | "B";

export type Preferences = {
    liked: number[];
    vetoed: number[];
    yearMin: number;
    yearMax: number;
    score: number;
    providers: number[];
    scoreMax: number;
};

export async function createSession(): Promise<string> {
    const ref = doc(collection(db, "sessions"));
    await setDoc(ref, { createdAt: serverTimestamp() });
    return ref.id;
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
        (error) => console.error("Error escuchando la sesión:", error)
    );
}

export function resetSession(sessionId: string) {
    return Promise.all(
        (["A", "B"] as Person[]).map((p) =>
            deleteDoc(doc(db, "sessions", sessionId, "preferences", p))
        )
    );
}