import { collection, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

export type Person = "A" | "B";

export type Preferences = {
    liked: number[];
    vetoed: number[];
    yearMin: number;
    yearMax: number;
    score: number;
    providers: number[];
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
                result[d.id as Person] = d.data() as Preferences;
            });
            onChange(result);
        },
        (error) => console.error("Error escuchando la sesión:", error)
    );
}