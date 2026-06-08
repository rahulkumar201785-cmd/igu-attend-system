import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

export type Role = "student" | "admin" | null;

export interface Profile {
  uid: string;
  name?: string;
  email?: string;
  rollNumber?: string;
  course?: string;
  role?: string;
}

interface AuthCtx {
  user: User | null;
  role: Role;
  profile: Profile | null;
  loading: boolean;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>({
  user: null,
  role: null,
  profile: null,
  loading: true,
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const unsub = onAuthStateChanged(auth(), async (u) => {
      setUser(u);
      if (!u) {
        setRole(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      try {
        const adminSnap = await getDoc(doc(db(), "admins", u.uid));
        if (adminSnap.exists()) {
          setRole("admin");
          setProfile({ ...(adminSnap.data() as Profile), uid: u.uid });
        } else {
          const stuSnap = await getDoc(doc(db(), "students", u.uid));
          if (stuSnap.exists()) {
            setRole("student");
            setProfile({ ...(stuSnap.data() as Profile), uid: u.uid });
          } else {
            setRole(null);
            setProfile({ uid: u.uid, email: u.email ?? "" });
          }
        }
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return (
    <Ctx.Provider
      value={{
        user,
        role,
        profile,
        loading,
        logout: async () => {
          await signOut(auth());
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);